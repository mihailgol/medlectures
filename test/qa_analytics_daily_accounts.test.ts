import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { isScannerOrNonAppPath, parseRobokassaCsv } from '../server/analytics_helpers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function getMskYmd(offsetDays = 0): string {
  const mskMs = Date.now() + offsetDays * 86400 * 1000 + 3 * 3600 * 1000;
  return new Date(mskMs).toISOString().slice(0, 10);
}

function getMskIsoAtHour(offsetDays = 0, hourUtc = 10): string {
  const ymd = getMskYmd(offsetDays);
  const hh = String(hourUtc).padStart(2, '0');
  return `${ymd}T${hh}:00:00.000Z`;
}

function seedDeterministicAnalyticsFixture(dataDir: string) {
  const srcDbPath = path.join(rootDir, 'server', 'data', 'database.json');
  if (fs.existsSync(srcDbPath)) {
    fs.copyFileSync(srcDbPath, path.join(dataDir, 'database.json'));
  } else {
    fs.writeFileSync(path.join(dataDir, 'database.json'), '[]', 'utf8');
  }

  const srcSettingsPath = path.join(rootDir, 'server', 'data', 'settings.json');
  if (fs.existsSync(srcSettingsPath)) {
    fs.copyFileSync(srcSettingsPath, path.join(dataDir, 'settings.json'));
  } else {
    fs.writeFileSync(
      path.join(dataDir, 'settings.json'),
      JSON.stringify({ allowDownloads: false, watermarkEnabled: true }, null, 2),
      'utf8'
    );
  }

  const todayStr = getMskYmd(0);
  const anomalyDateStr = getMskYmd(-5);
  const customFromStr = getMskYmd(-2);
  const customToStr = getMskYmd(-9);

  const monthRu = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const dows = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

  // 50 daily snapshots ending yesterday (-50 .. -1) so:
  // - 30days returns 29 snapshots + dynamic today = 30 rows (with 4 estimated rows -29..-26)
  // - 90days returns 50 snapshots + dynamic today = 51 rows (> 30)
  const snapshots: any[] = [];
  for (let offset = -50; offset <= -1; offset++) {
    const dateStr = getMskYmd(offset);
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const isEstimated = offset <= -26;
    const isAnomaly = dateStr === anomalyDateStr;
    const uniqueVisitors = isAnomaly ? 185 : 42 + ((Math.abs(offset) * 7) % 45);
    const botVisitors = isAnomaly ? 25 : 6 + (Math.abs(offset) % 8);
    const requests = isAnomaly ? 1850 : uniqueVisitors * 5;
    const botRequests = botVisitors * 4;
    const mobile = Math.round(uniqueVisitors * 0.65);
    const desktop = uniqueVisitors - mobile;

    snapshots.push({
      date: dateStr,
      dayLabel: `${d} ${monthRu[m - 1] || 'ноя'}`,
      dayOfWeek: dows[dt.getUTCDay()],
      is_estimated: isEstimated,
      uniqueVisitors,
      botVisitors,
      totalVisitors: uniqueVisitors + botVisitors,
      requests,
      botRequests,
      totalRequests: requests + botRequests,
      peakOnline: isAnomaly ? 38 : Math.min(uniqueVisitors, Math.max(2, Math.round(uniqueVisitors * 0.25))),
      isAnomaly,
      anomalyReason: isAnomaly ? 'Аномальный всплеск перед коллоквиумом' : '',
      hourlyDistribution: isAnomaly
        ? Array.from({ length: 24 }, (_, h) => ({
            hour: `${String(h).padStart(2, '0')}:00`,
            visitors: h >= 9 && h <= 22 ? 12 : 2,
            requests: h >= 9 && h <= 22 ? 110 : 12
          }))
        : [],
      devices: {
        mobile,
        desktop,
        mobilePercent: 65,
        desktopPercent: 35
      },
      sources: [
        { source: 'Telegram-канал', visits: Math.round(uniqueVisitors * 0.5) },
        { source: 'Прямые заходы', visits: Math.round(uniqueVisitors * 0.3) },
        { source: 'Поисковые системы', visits: Math.max(1, uniqueVisitors - Math.round(uniqueVisitors * 0.8)) }
      ],
      topPages: isAnomaly ? [{ path: '/discipline/anatomy', views: 420 }, { path: '/', views: 310 }] : [],
      topIps: isAnomaly ? [{ ipHash: 'synth_ip_01', requests: 45 }] : []
    });
  }

  // Seed today's pings so today's 1 registration satisfies newRegistrations <= uniqueVisitors
  const dailyPings: Record<string, any> = {
    [todayStr]: {
      visitorIds: ['vis_today_1', 'vis_today_2', 'vis_today_3'],
      mobileIds: ['vis_today_1', 'vis_today_2'],
      desktopIds: ['vis_today_3'],
      totalPings: 14
    }
  };

  // Synthetic student accounts (8 non-internal + 2 internal; zero real PII, non-@student.med.ru student emails)
  const users = [
    {
      id: 'usr_tg_synth_01',
      name: 'Студент Телеграм Первый',
      email: '',
      telegramId: '900001001',
      telegramUsername: 'med_stud_tg1',
      authProvider: 'telegram',
      utmSource: 'Telegram-канал',
      university: 'СЗГМУ им. И.И. Мечникова',
      faculty: 'Лечебное дело',
      course: 2,
      group: '201',
      subscriptionTier: 'premium',
      subscriptionPlan: 'year',
      subscriptionExpiresAt: new Date(Date.now() + 300 * 86400 * 1000).toISOString(),
      createdAt: getMskIsoAtHour(-12, 10),
      lastLogin: getMskIsoAtHour(-1, 14),
      unlockedLectures: ['anatomy-l-01', 'chem-l1'],
      viewedNotes: ['anatomy-l-01', 'chem-l1'],
      completedQuizzes: {
        'quiz-chem-l1': { passed: true, score: 7, maxScore: 7, percentage: 100, completedAt: getMskIsoAtHour(-11, 12) }
      },
      // Payment history item intentionally without explicit status field to test legacy Robokassa detection
      paymentHistory: [
        {
          id: 'rec_robo_400780811',
          orderId: 'robo_400780811',
          planId: 'year',
          planTitle: 'Учебный год',
          amount: 1790,
          paidAt: getMskIsoAtHour(-12, 11)
        }
      ]
    },
    {
      id: 'usr_tg_synth_02',
      name: 'Студент Телеграм Второй',
      email: 'tg_stud2@med.edu.ru',
      telegramId: '900001002',
      telegramUsername: 'med_stud_tg2',
      authProvider: 'telegram',
      utmSource: 'Telegram-канал',
      university: 'СЗГМУ им. И.И. Мечникова',
      faculty: 'Лечебное дело',
      course: 3,
      group: '305',
      subscriptionTier: 'premium',
      subscriptionPlan: 'semester',
      subscriptionExpiresAt: new Date(Date.now() + 90 * 86400 * 1000).toISOString(),
      createdAt: getMskIsoAtHour(-10, 9),
      lastLogin: getMskIsoAtHour(-2, 15),
      unlockedLectures: ['anatomy-l-01'],
      viewedNotes: ['anatomy-l-01'],
      completedQuizzes: {}
    },
    {
      id: 'usr_tg_synth_03',
      name: 'Студент Телеграм Третий',
      email: 'tg_stud3@med.edu.ru',
      telegramId: '900001003',
      telegramUsername: 'med_stud_tg3',
      authProvider: 'telegram',
      utmSource: 'Telegram-канал',
      university: 'ПСПбГМУ им. И.П. Павлова',
      faculty: 'Лечебное дело',
      course: 3,
      group: '312',
      subscriptionTier: 'free',
      createdAt: getMskIsoAtHour(-3, 11),
      lastLogin: getMskIsoAtHour(-3, 12),
      unlockedLectures: ['chem-l1'],
      viewedNotes: ['chem-l1'],
      completedQuizzes: {}
    },
    {
      id: 'usr_email_synth_01',
      name: 'Алексей Орлов',
      email: 'orlov_synth@med.edu.ru',
      utmSource: 'yandex',
      university: 'СЗГМУ им. И.И. Мечникова',
      faculty: 'Лечебное дело',
      course: 1,
      group: '104',
      subscriptionTier: 'premium',
      subscriptionPlan: 'lifetime',
      subscriptionExpiresAt: '2099-01-01T00:00:00.000Z',
      createdAt: getMskIsoAtHour(-18, 10),
      lastLogin: getMskIsoAtHour(-1, 16),
      unlockedLectures: ['anatomy-l-01', 'histo-l1794750849909'],
      viewedNotes: ['anatomy-l-01', 'histo-l1794750849909'],
      completedQuizzes: {
        'quiz-anatomy-l-01': { passed: true, score: 5, maxScore: 5, percentage: 100, completedAt: getMskIsoAtHour(-17, 13) }
      }
    },
    {
      id: 'usr_email_synth_02',
      name: 'Мария Соколова',
      email: 'sokolova_synth@med.edu.ru',
      utmSource: 'direct',
      university: 'СЗГМУ им. И.И. Мечникова',
      faculty: 'Педиатрия',
      course: 2,
      group: '214',
      subscriptionTier: 'free',
      createdAt: getMskIsoAtHour(-20, 12),
      lastLogin: getMskIsoAtHour(-19, 12), // >14 days inactive & notBought
      unlockedLectures: ['chem-l1'],
      viewedNotes: [],
      completedQuizzes: {}
    },
    {
      id: 'usr_email_synth_03',
      name: 'Дарья Смирнова',
      email: 'smirnova_synth@med.edu.ru',
      utmSource: 'direct',
      university: 'РНИМУ им. Н.И. Пирогова',
      faculty: 'Лечебное дело',
      course: 3,
      group: '308',
      subscriptionTier: 'free',
      createdAt: getMskIsoAtHour(0, 6), // Registered today -> todayRegsFromSources = 1
      lastLogin: getMskIsoAtHour(0, 6),
      unlockedLectures: ['anatomy-l-01'],
      viewedNotes: ['anatomy-l-01'],
      completedQuizzes: {}
    },
    {
      id: 'usr_vk_synth_01',
      name: 'Никита Волков',
      email: 'vk_stud1@med.edu.ru',
      vkId: '99887766',
      authProvider: 'vk',
      utmSource: 'vk',
      university: 'СЗГМУ им. И.И. Мечникова',
      faculty: 'Лечебное дело',
      course: 4,
      group: '402',
      subscriptionTier: 'premium',
      subscriptionPlan: 'semester',
      subscriptionExpiresAt: new Date(Date.now() + 100 * 86400 * 1000).toISOString(),
      createdAt: getMskIsoAtHour(-8, 13),
      lastLogin: getMskIsoAtHour(-1, 18),
      unlockedLectures: ['chem-l1'],
      viewedNotes: ['chem-l1'],
      completedQuizzes: {}
    },
    {
      id: 'usr_vk_synth_02',
      name: 'Елена Новикова',
      email: 'vk_stud2@med.edu.ru',
      vkId: '99887767',
      authProvider: 'vk',
      utmSource: 'vk',
      university: 'СЗГМУ им. И.И. Мечникова',
      faculty: 'Медико-профилактическое дело',
      course: 2,
      group: '220',
      subscriptionTier: 'free',
      createdAt: getMskIsoAtHour(-22, 10),
      lastLogin: getMskIsoAtHour(-21, 10), // >14 days inactive & notBought
      unlockedLectures: [],
      viewedNotes: [],
      completedQuizzes: {}
    },
    {
      id: 'usr_internal_synth_01',
      name: 'Сотрудник Команды',
      email: 'staff_synth@medlectures.ru',
      isInternal: true,
      internalSubtype: 'employee',
      subscriptionTier: 'premium',
      subscriptionPlan: 'lifetime',
      createdAt: getMskIsoAtHour(-35, 10),
      lastLogin: getMskIsoAtHour(-1, 10)
    },
    {
      id: 'usr_internal_synth_02',
      name: 'Тестовый Инженер',
      email: 'qa_internal_synth@medlectures.ru',
      isInternal: true,
      internalSubtype: 'test',
      subscriptionTier: 'free',
      createdAt: getMskIsoAtHour(-30, 10),
      lastLogin: getMskIsoAtHour(-20, 10)
    }
  ];

  // Finance operations (5 confirmed + 1 refunded)
  const finance = {
    operations: [
      {
        id: 'op_400780811',
        invId: '400780811',
        orderId: 'robo_400780811',
        planId: 'year',
        planTitle: 'Учебный год',
        email: 'tg_receipt1@med.edu.ru',
        userId: 'usr_tg_synth_01',
        userName: 'Студент Телеграм Первый',
        amount: 1790,
        commission: 73.39,
        netAmount: 1716.61,
        paymentMethod: 'SBP',
        status: 'confirmed',
        hasReceipt: true,
        receiptNumber: 'robo_400780811',
        date: getMskIsoAtHour(-12, 11)
      },
      {
        id: 'op_40086601',
        invId: '40086601',
        orderId: 'robo_40086601',
        planId: 'semester',
        planTitle: 'Семестр',
        email: 'tg_stud2@med.edu.ru',
        userId: 'usr_tg_synth_02',
        userName: 'Студент Телеграм Второй',
        amount: 890,
        commission: 34.71,
        netAmount: 855.29,
        paymentMethod: 'SberPay',
        status: 'confirmed',
        hasReceipt: true,
        receiptNumber: 'robo_40086601',
        // Legacy offer/privacy consent timestamp before SELF_PREP_CONSENT_ERA_MS (2026-11-18T20:00:00Z)
        date: '2026-11-18T10:00:00.000Z'
      },
      {
        id: 'op_40086602',
        invId: '40086602',
        orderId: 'robo_40086602',
        planId: 'year',
        planTitle: 'Учебный год',
        email: 'vk_stud1@med.edu.ru',
        userId: 'usr_vk_synth_01',
        userName: 'Никита Волков',
        amount: 1790,
        commission: 0,
        netAmount: 0,
        paymentMethod: 'BankCard',
        status: 'refunded',
        refund: {
          amount: 1790,
          date: '2026-11-18T14:00:00.000Z',
          reason: 'Возврат по заявлению'
        },
        hasReceipt: false,
        date: '2026-11-18T12:00:00.000Z'
      },
      {
        id: 'op_40086603',
        invId: '40086603',
        orderId: 'robo_40086603',
        planId: 'semester',
        planTitle: 'Семестр',
        email: 'vk_stud1@med.edu.ru',
        userId: 'usr_vk_synth_01',
        userName: 'Никита Волков',
        amount: 890,
        commission: 34.71,
        netAmount: 855.29,
        paymentMethod: 'SBP',
        status: 'confirmed',
        hasReceipt: true,
        receiptNumber: 'robo_40086603',
        date: getMskIsoAtHour(-8, 14)
      },
      {
        id: 'op_40086604',
        invId: '40086604',
        orderId: 'robo_40086604',
        planId: 'lifetime',
        planTitle: 'Бессрочный доступ',
        email: 'orlov_synth@med.edu.ru',
        userId: 'usr_email_synth_01',
        userName: 'Алексей Орлов',
        amount: 2990,
        commission: 122.59,
        netAmount: 2867.41,
        paymentMethod: 'T-Pay',
        status: 'confirmed',
        hasReceipt: true,
        receiptNumber: 'robo_40086604',
        date: getMskIsoAtHour(-18, 11)
      },
      {
        id: 'op_400844940',
        invId: '400844940',
        orderId: 'robo_400844940',
        planId: 'semester',
        planTitle: 'Семестр',
        email: '',
        userId: null,
        accountMatchStatus: 'unlinked',
        userName: 'Гость',
        source: 'Прямые заходы',
        amount: 890,
        commission: 34.71,
        netAmount: 855.29,
        paymentMethod: 'SBP',
        status: 'confirmed',
        hasReceipt: false,
        date: getMskIsoAtHour(-7, 15)
      }
    ],
    expenses: [],
    balance: {
      current: 6850,
      payouts: []
    },
    taxSettings: { taxRate: 0.04, taxBaseMode: 'gross', taxBonusActive: false },
    myTaxInputAmount: null
  };

  // Consents:
  // - 40086601, 40086602: legacy offer/privacy consents before 2026-11-18T20:00Z (not errors, not abandoned)
  // - 400780811, 40086603, 40086604: completed orders
  // - 400844940: consent email matched to email-less guest payment in missingEmailList (not abandoned)
  // - 400999001: genuine abandoned checkout (only 1 abandoned item in last 30 days)
  const consents = [
    {
      id: 'cons_legacy_1',
      invId: '40086601',
      orderId: 'robo_40086601',
      email: 'tg_stud2@med.edu.ru',
      userId: 'usr_tg_synth_02',
      planId: 'semester',
      agreedOffer: true,
      agreedPrivacy: true,
      agreedSelfPreparation: false,
      createdAt: '2026-11-18T09:59:00.000Z'
    },
    {
      id: 'cons_legacy_2',
      invId: '40086602',
      orderId: 'robo_40086602',
      email: 'vk_stud1@med.edu.ru',
      userId: 'usr_vk_synth_01',
      planId: 'year',
      agreedOffer: true,
      agreedPrivacy: true,
      agreedSelfPreparation: false,
      createdAt: '2026-11-18T11:59:00.000Z'
    },
    {
      id: 'cons_paid_3',
      invId: '400780811',
      orderId: 'robo_400780811',
      email: 'tg_receipt1@med.edu.ru',
      userId: 'usr_tg_synth_01',
      planId: 'year',
      agreedOffer: true,
      agreedPrivacy: true,
      agreedSelfPreparation: true,
      createdAt: getMskIsoAtHour(-12, 10)
    },
    {
      id: 'cons_paid_4',
      invId: '40086603',
      orderId: 'robo_40086603',
      email: 'vk_stud1@med.edu.ru',
      userId: 'usr_vk_synth_01',
      planId: 'semester',
      agreedOffer: true,
      agreedPrivacy: true,
      agreedSelfPreparation: true,
      createdAt: getMskIsoAtHour(-8, 13)
    },
    {
      id: 'cons_paid_5',
      invId: '40086604',
      orderId: 'robo_40086604',
      email: 'orlov_synth@med.edu.ru',
      userId: 'usr_email_synth_01',
      planId: 'lifetime',
      agreedOffer: true,
      agreedPrivacy: true,
      agreedSelfPreparation: true,
      createdAt: getMskIsoAtHour(-18, 10)
    },
    {
      id: 'cons_missing_email_match',
      invId: '400844940',
      orderId: 'robo_400844940',
      email: 'consent_match@med.edu.ru',
      planId: 'semester',
      agreedOffer: true,
      agreedPrivacy: true,
      agreedSelfPreparation: true,
      createdAt: getMskIsoAtHour(-7, 14)
    },
    {
      id: 'cons_abandoned_1',
      invId: '400999001',
      orderId: 'robo_400999001',
      email: 'abandoned_student@med.edu.ru',
      planId: 'year',
      agreedOffer: true,
      agreedPrivacy: true,
      agreedSelfPreparation: true,
      createdAt: getMskIsoAtHour(-4, 12)
    }
  ];

  fs.writeFileSync(path.join(dataDir, 'analytics_snapshots.json'), JSON.stringify(snapshots, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir, 'daily_pings.json'), JSON.stringify(dailyPings, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir, 'users.json'), JSON.stringify(users, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir, 'finance.json'), JSON.stringify(finance, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir, 'consents.json'), JSON.stringify(consents, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir, 'annotations.json'), '[]', 'utf8');
  fs.writeFileSync(path.join(dataDir, 'audit_log.json'), '[]', 'utf8');
  fs.writeFileSync(path.join(dataDir, 'robokassa_callbacks.json'), '[]', 'utf8');

  return { todayStr, anomalyDateStr, customFromStr, customToStr };
}

test('QA Test Suite: Analytics Daily Activity & Registered Accounts Registry', async (t) => {
  const prevDataDir = process.env.MEDLECTURES_DATA_DIR;
  const prevBackupsDir = process.env.MEDLECTURES_BACKUPS_DIR;
  const prevAdminPwd = process.env.ADMIN_PASSWORD;
  const prevRoboLogin = process.env.ROBOKASSA_MERCHANT_LOGIN;
  const prevRoboP1 = process.env.ROBOKASSA_PASSWORD_1;
  const prevRoboP2 = process.env.ROBOKASSA_PASSWORD_2;
  const prevRoboP3 = process.env.ROBOKASSA_PASSWORD_3;

  const fixtureRootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medlectures-analytics-daily-'));
  const fixtureDataDir = path.join(fixtureRootDir, 'data');
  const fixtureBackupsDir = path.join(fixtureRootDir, 'backups');
  fs.mkdirSync(fixtureDataDir, { recursive: true });
  fs.mkdirSync(fixtureBackupsDir, { recursive: true });

  const { anomalyDateStr, customFromStr, customToStr } = seedDeterministicAnalyticsFixture(fixtureDataDir);

  process.env.MEDLECTURES_DATA_DIR = fixtureDataDir;
  process.env.MEDLECTURES_BACKUPS_DIR = fixtureBackupsDir;
  if (!process.env.ADMIN_PASSWORD) {
    process.env.ADMIN_PASSWORD = 'medlectures_isolated_test_admin_2026';
  }
  if (!process.env.ROBOKASSA_MERCHANT_LOGIN) process.env.ROBOKASSA_MERCHANT_LOGIN = 'medlectures';
  if (!process.env.ROBOKASSA_PASSWORD_1) process.env.ROBOKASSA_PASSWORD_1 = 'test-robokassa-pass1';
  if (!process.env.ROBOKASSA_PASSWORD_2) process.env.ROBOKASSA_PASSWORD_2 = 'test-robokassa-pass2';
  if (!process.env.ROBOKASSA_PASSWORD_3) process.env.ROBOKASSA_PASSWORD_3 = 'test-robokassa-pass3';

  const { app, getAnalyticsData, readFinance, writeFinance } = await import('../server/server.ts');
  const adminPassword = (process.env.ADMIN_PASSWORD || '').trim();
  assert.ok(adminPassword, 'ADMIN_PASSWORD must be configured for admin login tests');

  const server = http.createServer(app);

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  t.after(async () => {
    if (typeof (server as any).closeAllConnections === 'function') {
      (server as any).closeAllConnections();
    }
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
      setTimeout(resolve, 300).unref();
    });
    if (prevDataDir === undefined) delete process.env.MEDLECTURES_DATA_DIR;
    else process.env.MEDLECTURES_DATA_DIR = prevDataDir;
    if (prevBackupsDir === undefined) delete process.env.MEDLECTURES_BACKUPS_DIR;
    else process.env.MEDLECTURES_BACKUPS_DIR = prevBackupsDir;
    if (prevAdminPwd === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = prevAdminPwd;
    if (prevRoboLogin === undefined) delete process.env.ROBOKASSA_MERCHANT_LOGIN;
    else process.env.ROBOKASSA_MERCHANT_LOGIN = prevRoboLogin;
    if (prevRoboP1 === undefined) delete process.env.ROBOKASSA_PASSWORD_1;
    else process.env.ROBOKASSA_PASSWORD_1 = prevRoboP1;
    if (prevRoboP2 === undefined) delete process.env.ROBOKASSA_PASSWORD_2;
    else process.env.ROBOKASSA_PASSWORD_2 = prevRoboP2;
    if (prevRoboP3 === undefined) delete process.env.ROBOKASSA_PASSWORD_3;
    else process.env.ROBOKASSA_PASSWORD_3 = prevRoboP3;
    fs.rmSync(fixtureRootDir, { recursive: true, force: true });
  });

  const address = server.address() as any;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    // Log in as admin to obtain legitimate session token
    const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: adminPassword })
    });
    assert.equal(loginRes.status, 200);
    const loginJson = await loginRes.json();
    const token = loginJson.token;
    assert.ok(token, 'Must receive admin token');

    const adminHeaders = {
      Authorization: `Bearer ${token}`
    };

    await t.test('1. GET /api/admin/analytics returns full 30-day and 90-day history with dual metrics', async () => {
      const res30 = await fetch(`${baseUrl}/api/admin/analytics?period=30days`, { headers: adminHeaders });
      assert.equal(res30.status, 200);
      const data30 = await res30.json();
      assert.equal(data30.success, true);
      assert.ok(Array.isArray(data30.dailyHistory));
      assert.ok(data30.dailyHistory.length >= 25 && data30.dailyHistory.length <= 30, `Expected 25-30 days in 30days history, got ${data30.dailyHistory.length}`);
      assert.ok(data30.comparison);
      assert.ok(typeof data30.comparison.periodVisitors === 'number');
      assert.ok(typeof data30.comparison.periodRequests === 'number');

      const sampleDay = data30.dailyHistory[0];
      assert.ok(sampleDay.date);
      assert.ok(sampleDay.dayOfWeek);
      assert.ok(typeof sampleDay.uniqueVisitors === 'number');
      assert.ok(typeof sampleDay.requests === 'number');
      assert.ok(typeof sampleDay.requestsPerVisitor === 'number');
      assert.ok(typeof sampleDay.peakOnline === 'number');
      assert.ok(typeof sampleDay.isAnomaly === 'boolean');

      const res90 = await fetch(`${baseUrl}/api/admin/analytics?period=90days`, { headers: adminHeaders });
      const data90 = await res90.json();
      assert.ok(data90.dailyHistory.length > data30.dailyHistory.length && data90.dailyHistory.length <= 90, `Expected >30d and <=90 days in 90days history, got ${data90.dailyHistory.length}`);
    });

    await t.test('2. Bot filtering toggle changes metric totals as expected', async () => {
      const resHuman = await fetch(`${baseUrl}/api/admin/analytics?period=30days&includeBots=false`, { headers: adminHeaders });
      const dataHuman = await resHuman.json();

      const resWithBots = await fetch(`${baseUrl}/api/admin/analytics?period=30days&includeBots=true`, { headers: adminHeaders });
      const dataWithBots = await resWithBots.json();

      const visitorsHuman = dataHuman.comparison.periodVisitors;
      const visitorsWithBots = dataWithBots.comparison.periodVisitors;
      assert.ok(visitorsWithBots > visitorsHuman, 'Total with bots should be strictly > human only when bots exist');
    });

    await t.test('3. GET /api/admin/analytics/day-details returns anomalous day breakdown', async () => {
      const res = await fetch(`${baseUrl}/api/admin/analytics/day-details?date=${anomalyDateStr}`, { headers: adminHeaders });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.ok(json.day);
      assert.equal(json.day.date, anomalyDateStr);
      assert.equal(json.day.isAnomaly, true);
      assert.ok(Array.isArray(json.day.hourlyDistribution));
      assert.equal(json.day.hourlyDistribution.length, 24);
      assert.ok(json.day.devices);
      assert.ok(Array.isArray(json.day.sources));
      assert.ok(Array.isArray(json.day.topPages));
      assert.ok(Array.isArray(json.day.topIps));
    });

    await t.test('4. GET /api/admin/analytics/export-daily-csv exports valid CSV with UTF-8 BOM', async () => {
      const res = await fetch(`${baseUrl}/api/admin/analytics/export-daily-csv?period=30days`, { headers: adminHeaders });
      assert.equal(res.status, 200);
      assert.ok(res.headers.get('content-type')?.includes('text/csv'));
      const arrayBuffer = await res.arrayBuffer();
      const buf = Buffer.from(arrayBuffer);
      assert.equal(buf[0], 0xEF);
      assert.equal(buf[1], 0xBB);
      assert.equal(buf[2], 0xBF);
      const text = buf.toString('utf8');
      assert.ok(text.includes('Дата;День недели;Посетители (люди);Боты;Всего посетителей'));
      assert.ok(text.includes(anomalyDateStr));
    });

    await t.test('5. GET /api/admin/accounts returns KPI summary, growth curve, funnel, and paginated list', async () => {
      const res = await fetch(`${baseUrl}/api/admin/accounts?page=1&limit=25`, { headers: adminHeaders });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);

      assert.ok(data.kpis);
      assert.equal(data.kpis.totalAccounts, 8);
      assert.equal(data.kpis.withActiveSub, 4);
      assert.equal(data.kpis.withoutSub, 4);
      assert.ok(data.kpis.active7d >= 5);

      assert.ok(Array.isArray(data.growthCurve));
      assert.ok(data.growthCurve.length > 0);
      assert.ok(data.growthCurve[0].cumulativeUsers >= 1);

      assert.ok(data.funnel);
      assert.equal(data.funnel.registered, 8);
      assert.ok(typeof data.funnel.pctPaid === 'number');

      assert.ok(Array.isArray(data.accounts));
      assert.equal(data.accounts.length, 8);
      const acc = data.accounts[0];
      assert.ok(acc.id);
      assert.ok(acc.name);
      assert.ok(acc.email !== undefined);
      assert.ok(acc.authProvider);
      assert.ok(acc.university);
      assert.ok(acc.course);
    });

    await t.test('6. Quick filters: notBought, onlyInternal, inactive14 work properly', async () => {
      const resInternal = await fetch(`${baseUrl}/api/admin/accounts?quickFilter=onlyInternal&limit=100`, { headers: adminHeaders });
      const dataInternal = await resInternal.json();
      assert.equal(dataInternal.accounts.length, 2);
      assert.ok(dataInternal.accounts.every((a: any) => a.isInternal));

      const resNotBought = await fetch(`${baseUrl}/api/admin/accounts?quickFilter=notBought&limit=100`, { headers: adminHeaders });
      const dataNotBought = await resNotBought.json();
      assert.ok(dataNotBought.accounts.length >= 4);
      assert.ok(dataNotBought.accounts.every((a: any) => a.paymentsCount === 0));

      const resInactive14 = await fetch(`${baseUrl}/api/admin/accounts?quickFilter=inactive14&limit=100`, { headers: adminHeaders });
      const dataInactive14 = await resInactive14.json();
      assert.equal(dataInactive14.accounts.length, 2);
    });

    await t.test('7. GET /api/admin/accounts/:userId returns full card and logs audit action', async () => {
      const listRes = await fetch(`${baseUrl}/api/admin/accounts?limit=10`, { headers: adminHeaders });
      const listData = await listRes.json();
      const userId = listData.accounts[0].id;

      const res = await fetch(`${baseUrl}/api/admin/accounts/${userId}`, { headers: adminHeaders });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.user.id, userId);
      assert.ok(Array.isArray(data.user.paymentHistory));
      assert.ok(typeof data.user.personalNotesCount === 'number');

      const auditPath = path.resolve(fixtureDataDir, 'audit_log.json');
      const logs = JSON.parse(fs.readFileSync(auditPath, 'utf8'));
      assert.equal(logs[0].action, 'VIEW_ACCOUNT_DETAILS');
    });

    await t.test('8. POST /api/admin/audit-log/unmask-email records unmasking in audit log', async () => {
      const res = await fetch(`${baseUrl}/api/admin/audit-log/unmask-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...adminHeaders
        },
        body: JSON.stringify({ userId: 'usr_email_synth_01', email: 'masked_test@med.edu.ru' })
      });
      assert.equal(res.status, 200);

      const auditPath = path.resolve(fixtureDataDir, 'audit_log.json');
      const logs = JSON.parse(fs.readFileSync(auditPath, 'utf8'));
      assert.equal(logs[0].action, 'UNMASK_EMAIL');
      assert.ok(logs[0].details.includes('masked_test@med.edu.ru'));
    });

    await t.test('9. GET /api/admin/accounts-export/csv exports CSV with active filters and audit trail', async () => {
      const res = await fetch(`${baseUrl}/api/admin/accounts-export/csv?tier=all`, { headers: adminHeaders });
      assert.equal(res.status, 200);
      const arrayBuffer = await res.arrayBuffer();
      const buf = Buffer.from(arrayBuffer);
      assert.equal(buf[0], 0xEF);
      assert.equal(buf[1], 0xBB);
      assert.equal(buf[2], 0xBF);
      const text = buf.toString('utf8');
      assert.ok(text.includes('Имя;Email;Способ входа;Вуз;Курс'));

      const auditPath = path.resolve(fixtureDataDir, 'audit_log.json');
      const logs = JSON.parse(fs.readFileSync(auditPath, 'utf8'));
      assert.equal(logs[0].action, 'EXPORT_ACCOUNTS_CSV');
    });

    await t.test('10. Accounts API recognizes premium Pro tier, Robokassa payments without explicit status, tier=pro/free & notBought', async () => {
      const resAll = await fetch(`${baseUrl}/api/admin/accounts?limit=100`, { headers: adminHeaders });
      assert.equal(resAll.status, 200);
      const dataAll = await resAll.json();
      assert.ok(dataAll.kpis.withActiveSub > 0, 'Must count active premium Pro users');
      assert.equal(dataAll.kpis.withActiveSub + dataAll.kpis.withoutSub, dataAll.kpis.totalAccounts);
      assert.ok(dataAll.funnel.paid > 0, 'Must count Robokassa payers without status=confirmed');

      const resPro = await fetch(`${baseUrl}/api/admin/accounts?tier=pro&limit=100`, { headers: adminHeaders });
      const dataPro = await resPro.json();
      assert.equal(dataPro.accounts.length, 4);
      assert.ok(dataPro.accounts.every((a: any) => a.isPro === true && a.subscriptionTier === 'premium'));

      const resFree = await fetch(`${baseUrl}/api/admin/accounts?tier=free&limit=100`, { headers: adminHeaders });
      const dataFree = await resFree.json();
      assert.equal(dataFree.accounts.length, 4);
      assert.ok(dataFree.accounts.every((a: any) => a.isPro === false && a.subscriptionTier === 'free'));
      assert.equal(dataPro.totalCount + dataFree.totalCount, dataAll.kpis.totalAccounts);
    });

    await t.test('11. Accounts CSV export honors tier=free filter and does not label free users Бессрочно', async () => {
      const res = await fetch(`${baseUrl}/api/admin/accounts-export/csv?tier=free`, { headers: adminHeaders });
      assert.equal(res.status, 200);
      const text = await res.text();
      const lines = text.trim().split(/\r?\n/).slice(1);
      assert.equal(lines.length, 4);
      for (const line of lines) {
        assert.ok(line.includes(';"free";"—";'), `Free CSV row should show "free";"—" expiry, got: ${line}`);
        assert.equal(line.includes('Бессрочно'), false, `Free CSV row must never label free user Бессрочно: ${line}`);
      }
    });

    await t.test('12. Granting access via accounts & internal-accounts grants premium Pro + unlocks lectures + guards empty email', async () => {
      const usersPath = path.resolve(fixtureDataDir, 'users.json');
      const origUsersRaw = fs.readFileSync(usersPath, 'utf8');

      try {
        const emptyMarkRes = await fetch(`${baseUrl}/api/admin/internal-accounts/mark`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...adminHeaders },
          body: JSON.stringify({ emails: [''], isInternal: true, reason: 'Empty guard test' })
        });
        assert.equal(emptyMarkRes.status, 400);

        const freeRes = await fetch(`${baseUrl}/api/admin/accounts?tier=free&limit=10`, { headers: adminHeaders });
        const freeData = await freeRes.json();
        const target = freeData.accounts[0];
        assert.ok(target?.id);

        const grantRes = await fetch(`${baseUrl}/api/admin/accounts/${target.id}/grant-access`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...adminHeaders },
          body: JSON.stringify({ plan: 'semester', reason: 'QA regression grant test' })
        });
        assert.equal(grantRes.status, 200);
        const grantJson = await grantRes.json();
        assert.equal(grantJson.user.subscriptionTier, 'premium');

        const detailRes = await fetch(`${baseUrl}/api/admin/accounts/${target.id}`, { headers: adminHeaders });
        const detailJson = await detailRes.json();
        assert.equal(detailJson.user.isPro, true);
        assert.equal(detailJson.user.subscriptionTier, 'premium');
        assert.ok((detailJson.user.unlockedLectures || []).length > 10);
      } finally {
        fs.writeFileSync(usersPath, origUsersRaw, 'utf8');
      }
    });

    await t.test('13. Analytics respects course/plan/discipline filters, avoids empty snapshot disk writes, and validates legacy consents & 400780811', async () => {
      const snapPath = path.resolve(fixtureDataDir, 'analytics_snapshots.json');
      const snapBefore = fs.readFileSync(snapPath, 'utf8');

      const resAll = await fetch(`${baseUrl}/api/admin/analytics?period=all`, { headers: adminHeaders });
      const allData = await resAll.json();
      const snapAfter = fs.readFileSync(snapPath, 'utf8');
      assert.equal(snapAfter, snapBefore, 'Reading analytics without Nginx logs must not mutate analytics_snapshots.json');

      // Legacy offer/privacy consents for 40086601 and 40086602 before p.2.4 self-prep cutoff must not error
      for (const inv of ['40086601', '40086602']) {
        const tx = allData.recentTransactions.find((t: any) => String(t.invId) === inv);
        assert.ok(tx, `Expected transaction ${inv}`);
        assert.equal(tx.consentMissingError, false, `Legacy consent for ${inv} should be valid`);
      }

      // op_400780811 must point to usr_tg_synth_01
      const txTg = allData.recentTransactions.find((t: any) => String(t.invId) === '400780811');
      assert.equal(txTg?.userId, 'usr_tg_synth_01');

      // Plan filter must narrow finance & users
      const resYear = await fetch(`${baseUrl}/api/admin/analytics?period=all&plan=year`, { headers: adminHeaders });
      const yearData = await resYear.json();
      assert.ok(yearData.finance.paymentsCount < allData.finance.paymentsCount);
      assert.ok(yearData.recentTransactions.every((t: any) => t.planId === 'year'));

      // Course filter must change cohort metrics
      const resCourse3 = await fetch(`${baseUrl}/api/admin/analytics?period=all&course=3`, { headers: adminHeaders });
      const course3Data = await resCourse3.json();
      assert.equal(course3Data.kpis.totalUsers, 3);
      assert.ok(course3Data.kpis.totalUsers < allData.kpis.totalUsers);

      // Discipline filter must filter content analytics
      const resDisc = await fetch(`${baseUrl}/api/admin/analytics?period=all&discipline=anatomy`, { headers: adminHeaders });
      const discData = await resDisc.json();
      assert.ok(discData.content.popularContent.disciplines.length > 0);
      assert.ok(
        discData.content.popularContent.disciplines.every((d: any) => d.id === 'anatomy'),
        'Discipline filter must narrow top disciplines to anatomy'
      );

      // Reversed custom dateFrom > dateTo should auto-normalize rather than returning 0 days
      const resRev = await fetch(
        `${baseUrl}/api/admin/analytics?period=custom&dateFrom=${customFromStr}&dateTo=${customToStr}`,
        { headers: adminHeaders }
      );
      const revData = await resRev.json();
      assert.ok(revData.dailyHistory.length >= 8, 'Reversed custom dates must normalize and return days in range');

      // Export daily CSV with includeEstimated=false excludes estimated rows
      const data30ForCsv = await (await fetch(`${baseUrl}/api/admin/analytics?period=30days`, { headers: adminHeaders })).json();
      const expectedNonEst = data30ForCsv.dailyHistory.filter((d: any) => !d.isEstimated).length;
      assert.ok(expectedNonEst < data30ForCsv.dailyHistory.length, '30days fixture must include estimated rows to exercise filtering');
      const csvNoEstRes = await fetch(`${baseUrl}/api/admin/analytics/export-daily-csv?period=30days&includeEstimated=false`, { headers: adminHeaders });
      const csvNoEstText = await csvNoEstRes.text();
      const rowCountNoEst = csvNoEstText.trim().split(/\r?\n/).length - 1;
      assert.equal(rowCountNoEst, expectedNonEst);
    });

    await t.test('14. POST /api/settings toggles allowDownloads with Bearer admin token & restores settings', async () => {
      const settingsPath = path.resolve(fixtureDataDir, 'settings.json');
      const origSettings = fs.existsSync(settingsPath) ? fs.readFileSync(settingsPath, 'utf8') : null;

      try {
        const beforeRes = await fetch(`${baseUrl}/api/settings`);
        assert.equal(beforeRes.status, 200);
        const beforeSettings = await beforeRes.json();
        const toggledVal = !Boolean(beforeSettings.allowDownloads);

        const postRes = await fetch(`${baseUrl}/api/settings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...adminHeaders },
          body: JSON.stringify({ allowDownloads: toggledVal })
        });
        assert.equal(postRes.status, 200);
        const postJson = await postRes.json();
        assert.equal(postJson.settings.allowDownloads, toggledVal);
      } finally {
        if (origSettings !== null) {
          fs.writeFileSync(settingsPath, origSettings, 'utf8');
        }
      }
    });

    await t.test('15. Data accuracy regression: clean visitors <=250, source filter, abandoned consents, guest Robokassa ledger & CSV commission', async () => {
      // 15a. Scanner path filter catches CMS/exploit probes while allowing app paths
      assert.equal(isScannerOrNonAppPath('/wp-admin/install.php'), true);
      assert.equal(isScannerOrNonAppPath('/boaform/adminformLogout//boaform/admin/login.asp'), true);
      assert.equal(isScannerOrNonAppPath('/bitrix/tools/composite_data.php'), true);
      assert.equal(isScannerOrNonAppPath('/.env'), true);
      assert.equal(isScannerOrNonAppPath('/feed'), true);
      assert.equal(isScannerOrNonAppPath('/'), false);
      assert.equal(isScannerOrNonAppPath('/discipline/anatomy'), false);
      assert.equal(isScannerOrNonAppPath('/materials'), false);

      // 15b. Real non-estimated daily peak stays <= 250 with 0 invariant errors
      const d30 = getAnalyticsData({ period: '30days' });
      assert.equal(d30.invariants.length, 0, `Must have 0 invariant errors, got: ${JSON.stringify(d30.invariants)}`);
      assert.ok(d30.comparison.maxDailyVisitors <= 250, `Expected maxDailyVisitors <= 250, got ${d30.comparison.maxDailyVisitors}`);
      assert.ok(d30.comparison.periodVisitors < 2000, `Expected clean periodVisitors without bot/est inflation, got ${d30.comparison.periodVisitors}`);

      // 15c. Legacy/refunded consents match completed/refunded orders (not phantom abandoned checkouts)
      assert.equal(d30.funnel.checkoutFunnel.abandonedCount, 1);
      assert.equal(d30.funnel.checkoutFunnel.abandonedList[0].email, 'abandoned_student@med.edu.ru');
      const missingWithConsent = d30.finance.reconciliation.missingEmailList.find((x: any) => String(x.invId) === '400844940');
      assert.equal(missingWithConsent?.consentEmail, 'consent_match@med.edu.ru');

      // 15d. Source filter actually scopes users & revenue
      const resTg = await fetch(`${baseUrl}/api/admin/analytics?period=all&source=${encodeURIComponent('Telegram-канал')}`, { headers: adminHeaders });
      assert.equal(resTg.status, 200);
      const tgData = await resTg.json();
      assert.equal(tgData.kpis.totalUsers, 3);
      assert.equal(tgData.finance.grossRevenue, 2680);

      // 15e. Period-scoped traffic.sources registrations
      const resToday = await fetch(`${baseUrl}/api/admin/analytics?period=today`, { headers: adminHeaders });
      const todayData = await resToday.json();
      const todayRegsFromSources = (todayData.traffic?.sources || []).reduce((a: number, s: any) => a + (s.registrations || 0), 0);
      assert.ok(todayRegsFromSources <= todayData.kpis.totalUsers && todayRegsFromSources < 10);

      // 15f. CSV commission extraction preserves kopecks
      const parsedCsv = parseRobokassaCsv(
        'InvId;Дата;Сумма;Комиссия;К зачислению;Статус;Способ оплаты;Email\n585092805;25.11.2026;890;34.71;855.29;выполнен;SberPay;csv_student@med.edu.ru'
      );
      assert.equal(parsedCsv.length, 1);
      assert.equal(parsedCsv[0].commission, 34.71);
      assert.equal(parsedCsv[0].netAmount, 855.29);

      // 15g. Robokassa ResultURL records unlinked guest payment in finance.json even without shp_email/shp_plan
      const origFin = JSON.stringify(readFinance());
      try {
        const testInvId = '987654321';
        const outSum = '890.00';
        const pw2 = process.env.ROBOKASSA_PASSWORD_2 || 'test-robokassa-pass2';
        assert.ok(pw2, 'ROBOKASSA_PASSWORD_2 must be configured');
        const sig = crypto.createHash('md5').update(`${outSum}:${testInvId}:${pw2}`).digest('hex');
        const cbRes = await fetch(`${baseUrl}/api/payments/robokassa/result`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ OutSum: outSum, InvId: testInvId, SignatureValue: sig, PaymentMethod: 'SBP' }).toString()
        });
        assert.equal(cbRes.status, 200);
        assert.equal(await cbRes.text(), `OK${testInvId}`);
        const finAfter = readFinance();
        const op = finAfter.operations.find((o: any) => String(o.invId) === testInvId);
        assert.ok(op, 'Guest Robokassa payment without shp_email/shp_plan must never be dropped from finance.json');
        assert.equal(op.status, 'confirmed');
        assert.equal(op.amount, 890);
        assert.equal(op.planId, 'semester');
      } finally {
        writeFinance(JSON.parse(origFin));
      }

      // 15h. Even with includeEstimated=true over all time, no day exceeds <=250 human visitors
      const resAllEst = await fetch(`${baseUrl}/api/admin/analytics?period=all&includeEstimated=true`, { headers: adminHeaders });
      assert.equal(resAllEst.status, 200);
      const allEst = await resAllEst.json();
      const maxAnyDay = Math.max(...(allEst.dailyHistory || []).map((d: any) => d.uniqueVisitors || 0), 0);
      assert.ok(maxAnyDay <= 250, `Expected max daily visitors <= 250 even with estimated days, got ${maxAnyDay}`);

      // 15i. missingEmailCount respects period and source scoping
      assert.equal(todayData.finance.reconciliation.missingEmailCount, 0);
      const resVk = await fetch(`${baseUrl}/api/admin/analytics?period=all&source=${encodeURIComponent('ВКонтакте')}`, { headers: adminHeaders });
      const vkData = await resVk.json();
      assert.equal(vkData.finance.reconciliation.missingEmailCount, 0);

      // 15j. Exploit probes return 404 instead of 200 SPA index.html
      const probeRes = await fetch(`${baseUrl}/wp-admin/install.php`);
      assert.equal(probeRes.status, 404);
    });
  } finally {
    if (typeof (server as any).closeAllConnections === 'function') {
      (server as any).closeAllConnections();
    }
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
      setTimeout(resolve, 300).unref();
    });
  }
});

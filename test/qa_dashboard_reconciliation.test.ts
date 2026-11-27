import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  norm,
  allocatePercentages,
  computeCatalogStats,
  parseRobokassaCsv,
  mapRobokassaMethod
} from '../server/analytics_helpers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

let fixtureRootDir = '';
let fixtureDataDir = '';
let fixtureBackupsDir = '';
let prevDataDir: string | undefined;
let prevBackupsDir: string | undefined;
let prevAdminPassword: string | undefined;

let server: http.Server;
let baseUrl = '';
let adminToken = '';
let serverMod: any;

function seedDeterministicReconciliationFixture(dataDir: string) {
  const realDbPath = path.join(rootDir, 'server', 'data', 'database.json');
  if (fs.existsSync(realDbPath)) {
    fs.copyFileSync(realDbPath, path.join(dataDir, 'database.json'));
  } else {
    fs.writeFileSync(path.join(dataDir, 'database.json'), '[]', 'utf8');
  }

  const users = [
    {
      id: 'usr_rec_1',
      email: 'student1@med.edu.ru',
      name: 'Студент Первый',
      utmSource: 'Telegram-канал',
      subscriptionTier: 'premium',
      subscriptionPlan: 'semester',
      subscriptionExpiresAt: new Date(Date.now() + 60 * 86400 * 1000).toISOString(),
      createdAt: '2026-11-10T10:00:00.000Z',
      lastLogin: '2026-11-24T12:00:00.000Z',
      unlockedLectures: ['chem-l1', 'chem-l2'],
      viewedNotes: ['chem-l1'],
      completedQuizzes: { 'quiz-chem-l1': { passed: true, score: 7, maxScore: 7 } }
    },
    {
      id: 'usr_rec_2',
      email: 'student2@med.edu.ru',
      name: 'Студент Второй',
      utmSource: 'Прямой переход',
      subscriptionTier: 'premium',
      subscriptionPlan: 'year',
      subscriptionExpiresAt: new Date(Date.now() + 200 * 86400 * 1000).toISOString(),
      createdAt: '2026-11-12T10:00:00.000Z',
      lastLogin: '2026-11-24T14:00:00.000Z',
      unlockedLectures: ['chem-l1'],
      viewedNotes: ['chem-l1']
    },
    {
      id: 'usr_rec_3',
      email: 'student3@med.edu.ru',
      name: 'Студент Третий',
      utmSource: 'Telegram-канал',
      subscriptionTier: 'premium',
      subscriptionPlan: 'semester',
      subscriptionExpiresAt: new Date(Date.now() + 90 * 86400 * 1000).toISOString(),
      createdAt: '2026-11-15T10:00:00.000Z',
      lastLogin: '2026-11-25T10:00:00.000Z',
      unlockedLectures: ['chem-l1']
    },
    {
      id: 'usr_rec_4',
      email: 'student4@med.edu.ru',
      name: 'Студент Четвёртый',
      utmSource: 'ВКонтакте',
      subscriptionTier: 'free',
      createdAt: '2026-11-18T10:00:00.000Z',
      lastLogin: '2026-11-25T11:00:00.000Z',
      unlockedLectures: ['chem-l1']
    },
    {
      id: 'usr_rec_internal',
      email: 'staff@medlectures.ru',
      name: 'Админ Тестовый',
      isInternal: true,
      internalSubtype: 'employee',
      subscriptionTier: 'premium',
      subscriptionPlan: 'lifetime',
      createdAt: '2026-11-01T10:00:00.000Z'
    }
  ];

  // 4 confirmed payments (890 + 1790 + 2990 + 890 = 6560; comm = 265.40; net = 6294.60; tax 4% = 262.40; netAfterTax = 6032.20)
  // + 1 refunded payment (1790) + 1 unlinked payment 793572316
  const finance = {
    operations: [
      {
        id: 'op_rec_1',
        invId: '100001',
        orderId: 'robo_100001',
        planId: 'semester',
        planTitle: 'Семестр',
        email: 'student1@med.edu.ru',
        userId: 'usr_rec_1',
        userName: 'Студент Первый',
        amount: 890,
        commission: 34.71,
        netAmount: 855.29,
        paymentMethod: 'SBP',
        status: 'confirmed',
        date: '2026-11-15T12:00:00.000Z',
        hasReceipt: false
      },
      {
        id: 'op_rec_2',
        invId: '100002',
        orderId: 'robo_100002',
        planId: 'year',
        planTitle: 'Учебный год',
        email: 'student2@med.edu.ru',
        userId: 'usr_rec_2',
        userName: 'Студент Второй',
        amount: 1790,
        commission: 73.39,
        netAmount: 1716.61,
        paymentMethod: 'SberPay',
        status: 'confirmed',
        date: '2026-11-16T12:00:00.000Z',
        hasReceipt: true,
        receiptNumber: 'чек_100002'
      },
      {
        id: 'op_rec_unlinked',
        invId: '793572316',
        orderId: 'robo_793572316',
        planId: 'lifetime',
        planTitle: 'Бессрочный доступ',
        email: '',
        userId: null,
        userName: 'Гость',
        amount: 2990,
        commission: 122.59,
        netAmount: 2867.41,
        paymentMethod: 'T-Pay',
        status: 'confirmed',
        date: '2026-11-17T12:00:00.000Z',
        hasReceipt: false
      },
      {
        id: 'op_rec_4',
        invId: '100004',
        orderId: 'robo_100004',
        planId: 'semester',
        planTitle: 'Семестр',
        email: 'student3@med.edu.ru',
        userId: 'usr_rec_3',
        userName: 'Студент Третий',
        amount: 890,
        commission: 34.71,
        netAmount: 855.29,
        paymentMethod: 'BankCard',
        status: 'confirmed',
        date: '2026-11-18T12:00:00.000Z',
        hasReceipt: false
      },
      {
        id: 'op_rec_ref',
        invId: '100005',
        orderId: 'robo_100005',
        planId: 'year',
        planTitle: 'Учебный год',
        email: 'student1@med.edu.ru',
        userId: 'usr_rec_1',
        userName: 'Студент Первый',
        amount: 1790,
        commission: 0,
        netAmount: 0,
        paymentMethod: 'BankCard',
        status: 'refunded',
        refund: { amount: 1790, date: '2026-11-19T12:00:00.000Z', reason: 'Тестовый возврат' },
        date: '2026-11-18T15:00:00.000Z',
        hasReceipt: false
      }
    ],
    expenses: [],
    payouts: [],
    taxSettings: { taxRate: 0.04, taxBaseMode: 'gross', taxBonusActive: false },
    myTaxInputAmount: null
  };

  const snapshots = [
    {
      date: '2026-11-24',
      dayLabel: '24 ноя',
      dayOfWeek: 'Вт',
      is_estimated: false,
      uniqueVisitors: 45,
      botVisitors: 5,
      totalVisitors: 50,
      requests: 220,
      botRequests: 15,
      totalRequests: 235,
      peakOnline: 4,
      isAnomaly: false,
      anomalyReason: '',
      hourlyDistribution: Array(24).fill(9),
      devices: { mobile: 30, desktop: 15, mobilePercent: 67, desktopPercent: 33 },
      sources: [{ name: 'Прямой переход', visitors: 45 }],
      topPages: [{ path: '/', views: 100 }],
      topIps: []
    },
    {
      date: '2026-11-25',
      dayLabel: '25 ноя',
      dayOfWeek: 'Ср',
      is_estimated: false,
      uniqueVisitors: 52,
      botVisitors: 8,
      totalVisitors: 60,
      requests: 260,
      botRequests: 20,
      totalRequests: 280,
      peakOnline: 5,
      isAnomaly: false,
      anomalyReason: '',
      hourlyDistribution: Array(24).fill(10),
      devices: { mobile: 35, desktop: 17, mobilePercent: 67, desktopPercent: 33 },
      sources: [{ name: 'Telegram-канал', visitors: 52 }],
      topPages: [{ path: '/', views: 120 }],
      topIps: []
    }
  ];

  fs.writeFileSync(path.join(dataDir, 'users.json'), JSON.stringify(users, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir, 'finance.json'), JSON.stringify(finance, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir, 'consents.json'), '[]', 'utf8');
  fs.writeFileSync(path.join(dataDir, 'analytics_snapshots.json'), JSON.stringify(snapshots, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir, 'settings.json'), JSON.stringify({ allowDownloads: false, watermarkEnabled: true }), 'utf8');
  fs.writeFileSync(path.join(dataDir, 'audit_log.json'), '[]', 'utf8');
  fs.writeFileSync(path.join(dataDir, 'robokassa_callbacks.json'), '[]', 'utf8');
  fs.writeFileSync(path.join(dataDir, 'annotations.json'), '[]', 'utf8');
  fs.writeFileSync(path.join(dataDir, 'daily_pings.json'), '{}', 'utf8');
}

test.before(async () => {
  prevDataDir = process.env.MEDLECTURES_DATA_DIR;
  prevBackupsDir = process.env.MEDLECTURES_BACKUPS_DIR;
  prevAdminPassword = process.env.ADMIN_PASSWORD;

  fixtureRootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medlectures-recon-fixture-'));
  fixtureDataDir = path.join(fixtureRootDir, 'data');
  fixtureBackupsDir = path.join(fixtureRootDir, 'backups');
  fs.mkdirSync(fixtureDataDir, { recursive: true });
  fs.mkdirSync(fixtureBackupsDir, { recursive: true });

  seedDeterministicReconciliationFixture(fixtureDataDir);

  process.env.MEDLECTURES_DATA_DIR = fixtureDataDir;
  process.env.MEDLECTURES_BACKUPS_DIR = fixtureBackupsDir;
  if (!process.env.ADMIN_PASSWORD) {
    process.env.ADMIN_PASSWORD = 'medlectures_recon_test_admin_2026';
  }

  // Bust ESM module query cache if another test ran in same worker; node:test isolates files per process
  serverMod = await import('../server/server.ts');

  await new Promise<void>(resolve => {
    server = http.createServer(serverMod.app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as any;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });

  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: (process.env.ADMIN_PASSWORD || '').trim() })
  });
  const loginJson = await loginRes.json();
  adminToken = loginJson.token;
  assert.ok(adminToken, 'Admin login must succeed');
});

test.after(async () => {
  if (server) {
    if (typeof (server as any).closeAllConnections === 'function') (server as any).closeAllConnections();
    await new Promise<void>(resolve => {
      server.close(() => resolve());
      setTimeout(resolve, 300).unref();
    });
  }
  if (prevDataDir === undefined) delete process.env.MEDLECTURES_DATA_DIR;
  else process.env.MEDLECTURES_DATA_DIR = prevDataDir;
  if (prevBackupsDir === undefined) delete process.env.MEDLECTURES_BACKUPS_DIR;
  else process.env.MEDLECTURES_BACKUPS_DIR = prevBackupsDir;
  if (prevAdminPassword === undefined) delete process.env.ADMIN_PASSWORD;
  else process.env.ADMIN_PASSWORD = prevAdminPassword;
  if (fixtureRootDir) {
    fs.rmSync(fixtureRootDir, { recursive: true, force: true });
  }
});

test('1. Dashboard All-Time Finance matches deterministic Robokassa ground truth', () => {
  const data = serverMod.getAnalyticsData({ period: 'all' });
  assert.equal(data.finance.paymentsCount, 4);
  assert.equal(data.finance.grossRevenue, 6560);
  assert.equal(data.finance.refundsCount, 1);
  assert.equal(data.finance.refundsSum, 1790);
  assert.equal(data.finance.commissionRobokassa, 265.4);
  assert.equal(data.finance.netBalance, 6294.6);
  assert.equal(data.finance.taxSettings.taxRate, 0.04);
  assert.equal(data.finance.taxAmount, 262.4);
  assert.equal(data.finance.netAfterTax, 6032.2);

  // MyTax empty state must NOT show 0 discrepancy
  assert.equal(data.finance.reconciliation.myTaxInputAmount, null);
  assert.equal(data.finance.reconciliation.discrepancyAmount, null);

  // Unlinked payment 793572316 must be present and flagged for manual account linking
  assert.ok(data.recentTransactions.some((t: any) => String(t.invId) === '793572316'));
  assert.ok(data.finance.reconciliation.unlinkedPaidList.some((u: any) => String(u.invId) === '793572316'));
});

test('2. Methods & Tariffs percentages sum to 100%, funnel steps <= 100%, retention sizes match totalUsers', () => {
  const data = serverMod.getAnalyticsData({ period: 'all' });

  const methodSumAmt = data.finance.methodsBreakdown.reduce((s: number, m: any) => s + m.percentageByAmount, 0);
  const methodSumCnt = data.finance.methodsBreakdown.reduce((s: number, m: any) => s + m.percentageByCount, 0);
  assert.equal(methodSumAmt, 100);
  assert.equal(methodSumCnt, 100);

  const methodCounts = Object.fromEntries(data.finance.methodsBreakdown.map((m: any) => [m.method, m.count]));
  assert.equal(methodCounts['СБП'], 1);
  assert.equal(methodCounts['SberPay'], 1);
  assert.equal(methodCounts['T-Pay'], 1);
  assert.equal(methodCounts['Банковская карта'], 1);

  const tariffSumCnt = data.finance.tariffBreakdown.reduce((s: number, t: any) => s + t.percentageByCount, 0);
  const tariffSumAmt = data.finance.tariffBreakdown.reduce((s: number, t: any) => s + t.percentageByAmount, 0);
  assert.equal(tariffSumCnt, 100);
  assert.equal(tariffSumAmt, 100);

  for (const step of data.funnel.userFunnelSteps) {
    assert.ok(step.conversionFromPrev <= 100, `Funnel step ${step.name} must not exceed 100%`);
    assert.ok(step.conversionFromStart <= 100);
  }

  const cohortTotal = data.students.retentionCohorts.reduce((s: number, c: any) => s + c.size, 0);
  assert.equal(cohortTotal, data.kpis.totalUsers);

  assert.equal(data.invariants.length, 0, `Unexpected invariant violations: ${JSON.stringify(data.invariants)}`);

  // First-touch traffic attribution must sum exactly to total payments and total registrations
  const srcConversions = data.traffic.sources.reduce((s: number, x: any) => s + x.conversions, 0);
  const srcRevenue = data.traffic.sources.reduce((s: number, x: any) => s + x.revenue, 0);
  const srcRegs = data.traffic.sources.reduce((s: number, x: any) => s + x.registrations, 0);
  assert.equal(srcConversions, data.finance.paymentsCount);
  assert.equal(srcRevenue, data.finance.grossRevenue);
  assert.equal(srcRegs, data.kpis.totalUsers);
});

test('3. Internal account isolation: internal user with payment/visit does not skew KPIs', () => {
  const before = serverMod.getAnalyticsData({ period: 'all' });

  const users = serverMod.readUsers();
  const fin = serverMod.readFinance();
  const origUsers = JSON.stringify(users);
  const origFin = JSON.stringify(fin);

  try {
    users.push({
      id: 'usr_internal_test_isolation',
      email: 'qa_internal_iso@medlectures.ru',
      name: 'QA Internal',
      isInternal: true,
      internalSubtype: 'test',
      subscriptionTier: 'premium',
      subscriptionPlan: 'lifetime',
      createdAt: new Date().toISOString()
    });
    fin.operations.push({
      id: 'op_internal_iso_999',
      invId: '999999001',
      planId: 'lifetime',
      planTitle: 'Бессрочный доступ',
      email: 'qa_internal_iso@medlectures.ru',
      userId: 'usr_internal_test_isolation',
      amount: 2990,
      commission: 122.33,
      netAmount: 2867.67,
      status: 'confirmed',
      date: new Date().toISOString(),
      isInternal: true
    });
    serverMod.writeUsers(users);
    serverMod.writeFinance(fin);

    const after = serverMod.getAnalyticsData({ period: 'all', includeBots: true });
    assert.equal(after.finance.grossRevenue, before.finance.grossRevenue);
    assert.equal(after.finance.paymentsCount, before.finance.paymentsCount);
    assert.equal(after.kpis.totalUsers, before.kpis.totalUsers);
    assert.equal(after.kpis.proSubscribers, before.kpis.proSubscribers);
  } finally {
    serverMod.writeUsers(JSON.parse(origUsers));
    serverMod.writeFinance(JSON.parse(origFin));
  }
});

test('4. Public catalog counters match DB recalculation without stubs or duplicate question inflation', async () => {
  const res = await fetch(`${baseUrl}/api/catalog/stats`);
  assert.equal(res.status, 200);
  const stats = await res.json();
  const direct = computeCatalogStats(serverMod.readDatabase());

  assert.equal(stats.totalLectures, direct.totalLectures);
  assert.equal(stats.activeDisciplines, direct.activeDisciplines);
  assert.equal(stats.comingSoonDisciplines, direct.comingSoonDisciplines);
  assert.equal(stats.totalTestBlocks, direct.totalTestBlocks);
  assert.equal(stats.uniqueQuestions, direct.uniqueQuestions);
  assert.ok(stats.uniqueQuestions < stats.rawQuestionsWithDuplicates, 'Unique questions must exclude duplicates');
});

test('5. Safe norm() handles null, undefined, and emoji values without throwing', () => {
  assert.equal(norm(undefined), '');
  assert.equal(norm(null), '');
  assert.equal(norm('‧˚꒰ 🐇 ୭ ˚. ᵎᵎ Студент'), '‧˚꒰ 🐇 ୭ ˚. ᵎᵎ студент');
  assert.deepEqual(allocatePercentages([15, 7, 5, 5]), [47, 22, 16, 15]);
  assert.equal(mapRobokassaMethod('SberPay'), 'SberPay');
  assert.equal(mapRobokassaMethod('SBP'), 'СБП');
});

test('6. Automated backup run & restore verification + Robokassa CSV reconciliation', async () => {
  const runRes = await fetch(`${baseUrl}/api/admin/backups/run`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(runRes.status, 200);
  const runJson = await runRes.json();
  assert.equal(runJson.success, true);
  assert.equal(runJson.verification.ok, true);

  const statusRes = await fetch(`${baseUrl}/api/admin/backups/status`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(statusRes.status, 200);
  const statusJson = await statusRes.json();
  assert.equal(statusJson.staleAlert, false);
  assert.ok(statusJson.files.length >= 1);

  // Test CSV reconciliation against current finance ledger (0 discrepancies)
  const data = serverMod.getAnalyticsData({ period: 'all' });
  const csvRows = [
    'InvId;Дата;Сумма;Статус;Способ оплаты;Email',
    ...data.recentTransactions.map((t: any) =>
      `${t.invId};${t.dateMsk};${t.amount};${t.status === 'refunded' ? 'деньги возвращены' : 'выполнен'};${t.paymentMethod};${t.userEmail}`
    )
  ].join('\n');

  const parsed = parseRobokassaCsv(csvRows);
  assert.equal(parsed.length, data.recentTransactions.length);

  const recRes = await fetch(`${baseUrl}/api/admin/finance/robokassa/reconcile`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({ csvContent: csvRows })
  });
  assert.equal(recRes.status, 200);
  const recJson = await recRes.json();
  assert.equal(recJson.discrepancies.length, 0);
});

test('7. Direct unauthenticated PDF link is blocked with 403', async () => {
  const res = await fetch(`${baseUrl}/uploads/1794769900545-523285924-ekz_obshchiy.pdf`);
  assert.equal(res.status, 403);
});

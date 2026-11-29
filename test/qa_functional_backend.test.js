import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

let server;
let baseUrl = '';
let serverMod;
let ownTempDir = '';
let prevDataDir;
let prevAdminPwd;
let prevTgSecret;
let prevRoboLogin;
let prevRoboP1;
let prevRoboP2;
let prevRoboP3;
let origSettingsRaw = null;
let origUsersRaw = null;

let ADMIN_PASS = '';
let TG_WEBHOOK_SECRET = '';
let ROBO_PASS2 = '';

let reqCounter = 1;
async function api(reqPath, options = {}) {
  const url = `${baseUrl}${reqPath}`;
  const headers = {
    'X-Forwarded-For': `10.42.0.${(reqCounter++ % 200) + 1}`,
    ...(options.headers || {})
  };
  let body = options.body;
  if (body && typeof body === 'object' && !(body instanceof FormData) && !(body instanceof Buffer)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const res = await fetch(url, { ...options, headers, body });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, headers: res.headers, text, json };
}

let studentToken = '';
let studentUserId = '';
const studentEmail = `qa_func_${Date.now()}@student.med.ru`;
const studentPassword = 'SecurePassword2026!';
let adminToken = '';

test.before(async () => {
  prevDataDir = process.env.MEDLECTURES_DATA_DIR;
  prevAdminPwd = process.env.ADMIN_PASSWORD;
  prevTgSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  prevRoboLogin = process.env.ROBOKASSA_MERCHANT_LOGIN;
  prevRoboP1 = process.env.ROBOKASSA_PASSWORD_1;
  prevRoboP2 = process.env.ROBOKASSA_PASSWORD_2;
  prevRoboP3 = process.env.ROBOKASSA_PASSWORD_3;

  if (!prevDataDir) {
    ownTempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medlectures-func-backend-'));
    const srcDataDir = path.join(rootDir, 'server', 'data');
    if (fs.existsSync(srcDataDir)) {
      for (const entry of fs.readdirSync(srcDataDir)) {
        if (entry.endsWith('.json')) {
          fs.copyFileSync(path.join(srcDataDir, entry), path.join(ownTempDir, entry));
        }
      }
    }
    process.env.MEDLECTURES_DATA_DIR = ownTempDir;
  }

  if (!process.env.ADMIN_PASSWORD) {
    process.env.ADMIN_PASSWORD = 'medlectures_func_test_admin_2026';
  }
  if (!process.env.TELEGRAM_WEBHOOK_SECRET) {
    process.env.TELEGRAM_WEBHOOK_SECRET = 'medlectures_func_test_tg_secret_2026';
  }
  if (!process.env.ROBOKASSA_MERCHANT_LOGIN) {
    process.env.ROBOKASSA_MERCHANT_LOGIN = 'medlectures';
  }
  if (!process.env.ROBOKASSA_PASSWORD_1) {
    process.env.ROBOKASSA_PASSWORD_1 = 'test-robokassa-pass1';
  }
  if (!process.env.ROBOKASSA_PASSWORD_2) {
    process.env.ROBOKASSA_PASSWORD_2 = 'test-robokassa-pass2';
  }
  if (!process.env.ROBOKASSA_PASSWORD_3) {
    process.env.ROBOKASSA_PASSWORD_3 = 'test-robokassa-pass3';
  }

  serverMod = await import('../server/server.ts');

  ADMIN_PASS = (process.env.ADMIN_PASSWORD || '').trim();
  TG_WEBHOOK_SECRET = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
  ROBO_PASS2 = (process.env.ROBOKASSA_PASSWORD_2 || '').trim();

  const dataDir = serverMod.DATA_DIR;
  const settingsPath = path.join(dataDir, 'settings.json');
  const usersPath = path.join(dataDir, 'users.json');
  if (fs.existsSync(settingsPath)) origSettingsRaw = fs.readFileSync(settingsPath, 'utf8');
  if (fs.existsSync(usersPath)) origUsersRaw = fs.readFileSync(usersPath, 'utf8');

  await new Promise((resolve) => {
    server = http.createServer(serverMod.app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (serverMod) {
    const dataDir = serverMod.DATA_DIR;
    if (origSettingsRaw !== null) fs.writeFileSync(path.join(dataDir, 'settings.json'), origSettingsRaw, 'utf8');
    if (origUsersRaw !== null) fs.writeFileSync(path.join(dataDir, 'users.json'), origUsersRaw, 'utf8');
  }
  if (server) {
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
    await new Promise((resolve) => {
      server.close(() => resolve());
      setTimeout(resolve, 300).unref();
    });
  }
  if (prevAdminPwd === undefined) delete process.env.ADMIN_PASSWORD;
  else process.env.ADMIN_PASSWORD = prevAdminPwd;
  if (prevTgSecret === undefined) delete process.env.TELEGRAM_WEBHOOK_SECRET;
  else process.env.TELEGRAM_WEBHOOK_SECRET = prevTgSecret;
  if (prevRoboLogin === undefined) delete process.env.ROBOKASSA_MERCHANT_LOGIN;
  else process.env.ROBOKASSA_MERCHANT_LOGIN = prevRoboLogin;
  if (prevRoboP1 === undefined) delete process.env.ROBOKASSA_PASSWORD_1;
  else process.env.ROBOKASSA_PASSWORD_1 = prevRoboP1;
  if (prevRoboP2 === undefined) delete process.env.ROBOKASSA_PASSWORD_2;
  else process.env.ROBOKASSA_PASSWORD_2 = prevRoboP2;
  if (prevRoboP3 === undefined) delete process.env.ROBOKASSA_PASSWORD_3;
  else process.env.ROBOKASSA_PASSWORD_3 = prevRoboP3;
  if (ownTempDir) {
    if (prevDataDir === undefined) delete process.env.MEDLECTURES_DATA_DIR;
    else process.env.MEDLECTURES_DATA_DIR = prevDataDir;
    fs.rmSync(ownTempDir, { recursive: true, force: true });
  }
});

// ==========================================
// 1. РЕГИСТРАЦИЯ И АВТОРИЗАЦИЯ
// ==========================================

test('1.1 Регистрация нового студента (Happy Path)', async () => {
  const res = await api('/api/auth/register', {
    method: 'POST',
    body: {
      email: studentEmail,
      password: studentPassword,
      name: 'Иван Иванов',
      university: 'СЗГМУ им. И.И. Мечникова',
      faculty: 'Лечебное дело',
      course: 2,
      group: 'Группа 201'
    }
  });

  assert.equal(res.status, 200);
  assert.equal(res.json?.success, true);
  assert.ok(res.json?.token);
  assert.ok(res.json?.user?.id);
  assert.equal(res.json?.user?.email, studentEmail.toLowerCase());
  assert.equal(res.json?.user?.passwordHash, undefined);
  assert.equal(res.json?.user?.subscriptionTier, 'free');

  studentToken = res.json.token;
  studentUserId = res.json.user.id;
});

test('1.2 Повторная регистрация с тем же email отклоняется с 409', async () => {
  const res = await api('/api/auth/register', {
    method: 'POST',
    body: {
      email: studentEmail,
      password: studentPassword,
      name: 'Клон'
    }
  });

  assert.equal(res.status, 409);
  assert.ok(res.json?.error?.includes('уже зарегистрирован'));
});

test('1.3 Регистрация без обязательных полей (400 Bad Request)', async () => {
  const res = await api('/api/auth/register', {
    method: 'POST',
    body: { email: '', password: '', name: '' }
  });
  assert.equal(res.status, 400);
});

test('1.4 Валидация пароля при регистрации: отказ при длине < 6 символов', async () => {
  const res = await api('/api/auth/register', {
    method: 'POST',
    body: {
      email: `short_${Date.now()}@student.med.ru`,
      password: '123',
      name: 'Короткий Пароль'
    }
  });
  assert.equal(res.status, 400);
  assert.ok(res.json?.error?.includes('не менее 6 символов'));
});

test('1.5 Вход зарегистрированного студента (Login Happy Path)', async () => {
  const res = await api('/api/auth/login', {
    method: 'POST',
    body: {
      email: studentEmail,
      password: studentPassword
    }
  });

  assert.equal(res.status, 200);
  assert.equal(res.json?.success, true);
  assert.ok(res.json?.token);
  assert.equal(res.json?.user?.email, studentEmail.toLowerCase());
});

test('1.6 Вход с неверным паролем отклоняется (401 Unauthorized)', async () => {
  const res = await api('/api/auth/login', {
    method: 'POST',
    body: {
      email: studentEmail,
      password: 'WrongPassword999!'
    }
  });

  assert.equal(res.status, 401);
  assert.ok(res.json?.error?.includes('Неверный пароль'));
});

test('1.7 Вход с несуществующим пользователем (401 Unauthorized)', async () => {
  const res = await api('/api/auth/login', {
    method: 'POST',
    body: {
      email: 'non_existent_fake_ghost@student.med.ru',
      password: 'somepassword'
    }
  });

  assert.equal(res.status, 401);
  assert.ok(res.json?.error?.includes('не найден'));
});

// ==========================================
// 2. ВОССТАНОВЛЕНИЕ ПАРОЛЯ
// ==========================================

test('2.1 Запрос кода сброса пароля (/api/auth/forgot-password)', async () => {
  const res = await api('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: studentEmail }
  });

  assert.equal(res.status, 200);
  assert.equal(res.json?.success, true);
  assert.ok(res.json?.telegramUrl?.includes('t.me'));
});

test('2.2 Защита от перечисления пользователей (User Enumeration Defense)', async () => {
  const res = await api('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: 'fake_non_existent_98765@med.ru' }
  });

  assert.equal(res.status, 200);
  assert.equal(res.json?.success, true);
  assert.ok(res.json?.telegramUrl);
});

test('2.3 Ввод неверного проверочного кода отклоняется (400 Bad Request)', async () => {
  const res = await api('/api/auth/reset-password', {
    method: 'POST',
    body: {
      email: studentEmail,
      code: '000000',
      newPassword: 'BrandNewPassword2026!'
    }
  });

  assert.equal(res.status, 400);
  assert.ok(res.json?.error?.includes('Неверный проверочный код') || res.json?.error?.includes('Код подтверждения'));
});

test('2.4 Telegram Bot Webhook требует секрет (401 без секрета) и обрабатывает /start c_123456 с секретом', async () => {
  const payload = {
    update_id: 20002,
    message: {
      message_id: 888,
      chat: { id: 987654321 },
      text: '/start c_987123'
    }
  };

  const unauthRes = await api('/api/telegram/webhook', {
    method: 'POST',
    body: payload
  });
  assert.equal(unauthRes.status, 401);

  const res = await api('/api/telegram/webhook', {
    method: 'POST',
    headers: { 'X-Telegram-Bot-Api-Secret-Token': TG_WEBHOOK_SECRET },
    body: payload
  });

  assert.equal(res.status, 200);
  assert.equal(res.json?.method, 'sendMessage');
  assert.ok(res.json?.text?.includes('987123'));
});

// ==========================================
// 3. ЛИЧНЫЙ КАБИНЕТ И СИНХРОНИЗАЦИЯ ПРОГРЕССА
// ==========================================

test('3.1 GET /api/auth/me возвращает текущий профиль студента', async () => {
  const res = await api('/api/auth/me', {
    headers: { Authorization: `Bearer ${studentToken}` }
  });

  assert.equal(res.status, 200);
  assert.equal(res.json?.user?.email, studentEmail.toLowerCase());
  assert.equal(res.json?.user?.passwordHash, undefined);
});

test('3.2 GET /api/auth/me без авторизации возвращает 401', async () => {
  const res = await api('/api/auth/me');
  assert.equal(res.status, 401);
});

test('3.3 POST /api/auth/sync сохраняет viewedNotes/notifications и игнорирует подделку completedQuizzes', async () => {
  const res = await api('/api/auth/sync', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: {
      viewedNotes: ['chem-l1', 'chem-l2'],
      completedQuizzes: {
        'forged-quiz': { passed: true, score: 5, maxScore: 5 }
      },
      unlockedLectures: ['chem-l1', 'chem-l2', 'chem-l3'],
      notifications: [{ id: 'notif-1', title: 'Тест пройден' }]
    }
  });

  assert.equal(res.status, 200);
  assert.deepEqual(res.json?.user?.viewedNotes, ['chem-l1', 'chem-l2']);
  assert.equal(res.json?.user?.completedQuizzes?.['forged-quiz'], undefined);
});

test('3.4 POST /api/auth/sync ограничивает количество разблокированных лекций для free-tier', async () => {
  const fakeLectures = Array.from({ length: 100 }, (_, i) => `fake-lec-${i}`);
  const res = await api('/api/auth/sync', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: { unlockedLectures: fakeLectures }
  });

  assert.equal(res.status, 200);
  assert.ok(res.json?.user?.unlockedLectures?.length <= 30);
});

test('3.5 Пересдача теста через /api/quiz/evaluate сохраняет наилучший балл', async () => {
  const db = serverMod.readDatabase();
  const chem = db.find((d) => d.id === 'chem');
  const quiz = chem?.lectures?.[0]?.quiz;
  assert.ok(quiz?.questions?.length >= 2);

  // Attempt 1: partial score
  const allCorrect = {};
  const partialCorrect = {};
  quiz.questions.forEach((q, idx) => {
    allCorrect[q.id] = q.correctOptionIds;
    if (idx < quiz.questions.length - 1) partialCorrect[q.id] = q.correctOptionIds;
  });

  const eval1 = await api('/api/quiz/evaluate', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: { disciplineId: 'chem', quizId: quiz.id, answers: partialCorrect }
  });
  assert.equal(eval1.status, 200);

  const eval2 = await api('/api/quiz/evaluate', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: { disciplineId: 'chem', quizId: quiz.id, answers: allCorrect }
  });
  assert.equal(eval2.status, 200);
  assert.equal(eval2.json?.score, quiz.questions.length);

  const me = await api('/api/auth/me', { headers: { Authorization: `Bearer ${studentToken}` } });
  assert.equal(me.json?.user?.completedQuizzes?.[quiz.id]?.score, quiz.questions.length);
});

test('3.6 Одновременная синхронизация нескольких вкладок объединяет viewedNotes без затирания', async () => {
  await api('/api/auth/sync', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: { viewedNotes: ['tab1-note'] }
  });

  const res = await api('/api/auth/sync', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: { viewedNotes: ['tab2-note'] }
  });

  const notes = res.json?.user?.viewedNotes || [];
  assert.ok(notes.includes('tab1-note'));
  assert.ok(notes.includes('tab2-note'));
});

// ==========================================
// 4. ТАРИФЫ И ИНТЕГРАЦИЯ ROBOKASSA
// ==========================================

test('4.1 Создание платёжной ссылки Robokassa (/api/payments/create)', async () => {
  const res = await api('/api/payments/create', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
    body: {
      planId: 'year',
      paymentMethod: 'sbp',
      email: studentEmail,
      userId: studentUserId,
      agreedSelfPreparation: true,
      agreedOffer: true,
      agreedPrivacy: true
    }
  });

  assert.equal(res.status, 200);
  assert.equal(res.json?.success, true);
  assert.equal(res.json?.gateway, 'robokassa');
  assert.ok(res.json?.confirmationUrl?.includes('SignatureValue='));
  assert.ok(res.json?.confirmationUrl?.includes('Receipt='));
});

test('4.2 Отклонение /api/payments/create без явного согласия с офертой и обработкой ПД (400)', async () => {
  const res = await api('/api/payments/create', {
    method: 'POST',
    body: {
      planId: 'year',
      email: studentEmail
    }
  });

  assert.equal(res.status, 400);
});

test('4.3 Уникальность Invoice ID Robokassa при параллельных запросах', async () => {
  const p1 = api('/api/payments/create', {
    method: 'POST',
    body: { planId: 'year', email: studentEmail, agreedSelfPreparation: true, agreedOffer: true, agreedPrivacy: true }
  });
  const p2 = api('/api/payments/create', {
    method: 'POST',
    body: { planId: 'year', email: studentEmail, agreedSelfPreparation: true, agreedOffer: true, agreedPrivacy: true }
  });

  const [r1, r2] = await Promise.all([p1, p2]);
  assert.equal(r1.status, 200);
  assert.equal(r2.status, 200);
  assert.notEqual(r1.json?.invId, r2.json?.invId);
});

test('4.4 Robokassa ResultURL Webhook с валидной подписью активирует PRO', async () => {
  const invId = Math.floor(Math.random() * 800000000) + 100000;
  const outSum = '1790.00';
  const pass2 = ROBO_PASS2 || 'test-robokassa-pass2';

  const shpParams = {
    shp_email: studentEmail,
    shp_plan: 'year',
    shp_user: studentUserId
  };

  const sortedShp = Object.keys(shpParams).sort().map(k => `${k}=${shpParams[k]}`).join(':');
  const rawSig = `${outSum}:${invId}:${pass2}:${sortedShp}`;
  const sig = crypto.createHash('md5').update(rawSig, 'utf8').digest('hex').toLowerCase();

  const webhookRes = await api('/api/payments/robokassa/result', {
    method: 'POST',
    body: {
      OutSum: outSum,
      InvId: String(invId),
      SignatureValue: sig,
      ...shpParams
    }
  });

  assert.equal(webhookRes.status, 200);
  assert.equal(webhookRes.text, `OK${invId}`);

  const me = await api('/api/auth/me', {
    headers: { Authorization: `Bearer ${studentToken}` }
  });
  assert.equal(me.json?.user?.subscriptionTier, 'premium');
  assert.ok(me.json?.user?.subscriptionExpiresAt);
  assert.ok(me.json?.user?.paymentHistory?.length > 0);
});

test('4.5 Robokassa ResultURL Webhook с поддельной подписью отклоняется (400 bad sign)', async () => {
  const res = await api('/api/payments/robokassa/result', {
    method: 'POST',
    body: {
      OutSum: '1790.00',
      InvId: '123456',
      SignatureValue: 'bad_signature_value',
      shp_email: studentEmail
    }
  });

  assert.equal(res.status, 400);
  assert.equal(res.text, 'bad sign');
});

// ==========================================
// 5. РАБОТА ТЕСТОВ И ОЦЕНИВАНИЕ
// ==========================================

test('5.1 Оценивание теста лекции 1 по Химии', async () => {
  const res = await api('/api/quiz/evaluate', {
    method: 'POST',
    body: {
      disciplineId: 'chem',
      quizId: 'quiz-chem-l1',
      answers: {}
    }
  });

  assert.equal(res.status, 200);
  assert.equal(res.json?.success, true);
  assert.equal(typeof res.json?.score, 'number');
  assert.equal(res.json?.passed, false);
});

test('5.2 Несданный тест free-пользователя не утекает эталонные ответы', async () => {
  const res = await api('/api/quiz/evaluate', {
    method: 'POST',
    body: {
      disciplineId: 'chem',
      quizId: 'quiz-chem-l1',
      answers: { 'chem-l1-q1': ['wrong-opt'] }
    }
  });

  assert.equal(res.status, 200);
  assert.equal(res.json?.passed, false);
  for (const q of res.json?.questions || []) {
    assert.deepEqual(q.correctOptionIds, []);
    assert.equal(q.explanation, '');
  }
});

test('5.3 Эксплойт дублирования ответов (Duplicate Option Exploit) отклоняется', async () => {
  const db = serverMod.readDatabase();
  let targetQ = null;
  let targetDiscId = null;
  let targetQuizId = null;

  for (const d of db) {
    for (const l of d.lectures || []) {
      for (const q of l.quiz?.questions || []) {
        if (Array.isArray(q.correctOptionIds) && q.correctOptionIds.length >= 2) {
          targetQ = q;
          targetDiscId = d.id;
          targetQuizId = l.quiz.id;
          break;
        }
      }
      if (targetQ) break;
    }
    if (targetQ) break;
  }

  assert.ok(targetQ, 'Multi-choice question must exist in DB');
  const singleOpt = targetQ.correctOptionIds[0];
  const dupArray = Array(targetQ.correctOptionIds.length).fill(singleOpt);

  const res = await api('/api/quiz/evaluate', {
    method: 'POST',
    body: {
      disciplineId: targetDiscId,
      quizId: targetQuizId,
      answers: { [targetQ.id]: dupArray }
    }
  });

  const evaluatedQ = res.json?.questions?.find((q) => q.id === targetQ.id);
  assert.equal(evaluatedQ?.isCorrect, false);
});

test('5.4 Оценка экзаменационного теста без PRO отклоняется (403)', async () => {
  const db = serverMod.readDatabase();
  const discWithExam = db.find((d) => d.finalExamQuiz?.id);
  assert.ok(discWithExam);

  const res = await api('/api/quiz/evaluate', {
    method: 'POST',
    body: {
      disciplineId: discWithExam.id,
      quizId: discWithExam.finalExamQuiz.id,
      answers: {}
    }
  });
  assert.equal(res.status, 403);
  assert.equal(res.json?.code, 'PRO_SUBSCRIPTION_REQUIRED');
});

// ==========================================
// 6. ЗАЩИТА МАТЕРИАЛОВ И PDF РИДЕР
// ==========================================

test('6.1 Прямое неавторизованное скачивание PDF блокируется (403 Forbidden)', async () => {
  const res = await api('/materials/physio_lec01.pdf', {
    headers: { 'User-Agent': 'Wget/1.21' }
  });

  assert.equal(res.status, 403);
  assert.equal(res.json?.code, 'DIRECT_DOWNLOAD_FORBIDDEN');
});

test('6.2 Спуфинг Referer блокируется (403), а авторизованный PRO получает PDF (200 OK)', async () => {
  const spoofRes = await api('/materials/physio_lec01.pdf', {
    headers: { Referer: 'https://medlectures.ru/' }
  });
  assert.equal(spoofRes.status, 403);

  const proRes = await api('/materials/physio_lec01.pdf', {
    headers: { Authorization: `Bearer ${studentToken}` }
  });
  assert.equal(proRes.status, 200);
  assert.equal(proRes.headers.get('content-type'), 'application/pdf');
  assert.equal(proRes.headers.get('accept-ranges'), 'bytes');
});

test('6.3 Публичная оферта доступна без ограничений', async () => {
  const res = await api('/materials/public_offer_medlectures.pdf');
  assert.equal(res.status, 200);
});

// ==========================================
// 7. АДМИНИСТРАТИВНЫЕ API И НАСТРОЙКИ
// ==========================================

test('7.1 Вход администратора с верным мастер-паролем', async () => {
  const res = await api('/api/admin/login', {
    method: 'POST',
    body: { password: ADMIN_PASS }
  });

  assert.equal(res.status, 200);
  assert.equal(res.json?.success, true);
  assert.ok(res.json?.token);
  adminToken = res.json.token;
});

test('7.2 Вход администратора с неверным паролем (401 Unauthorized)', async () => {
  const res = await api('/api/admin/login', {
    method: 'POST',
    body: { password: 'wrong_password_xyz' }
  });

  assert.equal(res.status, 401);
  assert.equal(res.json?.success, false);
});

test('7.3 Проверка токена администратора (/api/admin/verify)', async () => {
  const res = await api('/api/admin/verify', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });

  assert.equal(res.status, 200);
  assert.equal(res.json?.valid, true);
});

test('7.4 Сохранение настроек платформы (/api/settings)', async () => {
  const postRes = await api('/api/settings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { allowDownloads: false, watermarkEnabled: true }
  });

  assert.equal(postRes.status, 200);
  assert.equal(postRes.json?.success, true);
  assert.equal(postRes.json?.settings?.watermarkEnabled, true);
});

test('7.5 Загрузка файла с фальшивым расширением блокируется magic bytes check', async () => {
  const fakePdf = Buffer.from('PLAIN TEXT NOT A PDF AT ALL');
  const boundary = '----WebKitFormBoundaryXYZ12345';
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="test.pdf"\r\nContent-Type: application/pdf\r\n\r\n`),
    fakePdf,
    Buffer.from(`\r\n--${boundary}--\r\n`)
  ]);

  const res = await fetch(`${baseUrl}/api/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': `multipart/form-data; boundary=${boundary}`
    },
    body
  });

  assert.equal(res.status, 400);
  const json = await res.json().catch(() => ({}));
  assert.ok(json.error?.includes('magic bytes'));
});

test('7.6 Аналитика администратора (/api/admin/analytics)', async () => {
  const res = await api('/api/admin/analytics', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });

  assert.equal(res.status, 200);
  assert.equal(res.json?.success, true);
  assert.equal(typeof res.json?.kpis?.totalStudents, 'number');
  assert.equal(typeof res.json?.kpis?.totalRevenue, 'number');
});

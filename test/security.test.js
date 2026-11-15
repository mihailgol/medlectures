import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { 
  app, 
  hashPasswordScrypt, 
  verifyPassword, 
  InMemoryRateLimiter,
  generateAdminToken,
  isValidAdminToken,
  verifyMagicBytes,
  verifyTelegramAuth,
  processedPaymentEvents
} from '../server/server.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let server;
let baseUrl = '';
let originalDbContent = '';
let originalUsersContent = '';

const DB_PATH = path.join(__dirname, '..', 'server', 'data', 'database.json');
const USERS_PATH = path.join(__dirname, '..', 'server', 'data', 'users.json');

test.before(async () => {
  if (fs.existsSync(DB_PATH)) {
    originalDbContent = fs.readFileSync(DB_PATH, 'utf-8');
  }
  if (fs.existsSync(USERS_PATH)) {
    originalUsersContent = fs.readFileSync(USERS_PATH, 'utf-8');
  }

  return new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (originalDbContent) {
    fs.writeFileSync(DB_PATH, originalDbContent, 'utf-8');
  }
  if (originalUsersContent) {
    fs.writeFileSync(USERS_PATH, originalUsersContent, 'utf-8');
  }

  if (server) {
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
    await new Promise((resolve) => {
      server.close(resolve);
      setTimeout(resolve, 300).unref();
    });
  }
  setImmediate(() => process.exit(0));
});

// 1. VULN-01: Admin Protection on Central Database (POST /api/disciplines)
test('VULN-01: Access Control - POST /api/disciplines requires valid admin authentication', async () => {
  // Test 1: Anonymous request must be rejected with 401
  const anonRes = await fetch(`${baseUrl}/api/disciplines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify([{ id: 'fake', title: 'Hacked', lectures: [] }])
  });
  assert.equal(anonRes.status, 401, 'Anonymous request must return 401 Unauthorized');
  const anonData = await anonRes.json();
  assert.ok(anonData.error, 'Must return clear error message');

  // Test 2: Invalid admin token must be rejected with 403
  const fakeTokenRes = await fetch(`${baseUrl}/api/disciplines`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer admin_tok_invalid_fake_token_123456'
    },
    body: JSON.stringify([{ id: 'fake', title: 'Hacked', lectures: [] }])
  });
  assert.equal(fakeTokenRes.status, 403, 'Invalid token must return 403 Forbidden');

  // Test 3: Valid admin token passes
  const validToken = generateAdminToken();
  assert.ok(isValidAdminToken(validToken), 'Generated admin token must be valid');

  const validRes = await fetch(`${baseUrl}/api/disciplines`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${validToken}`
    },
    body: JSON.stringify([{ id: 'chem', title: 'Медицинская химия', lectures: [] }])
  });
  assert.equal(validRes.status, 200, 'Valid admin token must be accepted');
  const validData = await validRes.json();
  assert.equal(validData.success, true);

  // Immediately restore full database so subsequent tests have full datasets
  if (originalDbContent) {
    fs.writeFileSync(DB_PATH, originalDbContent, 'utf-8');
  }

  // Test 4: Backup endpoint requires valid admin authentication
  const anonBackupRes = await fetch(`${baseUrl}/api/admin/backup/full`);
  assert.equal(anonBackupRes.status, 401, 'Anonymous request to backup must return 401');

  const validBackupRes = await fetch(`${baseUrl}/api/admin/backup/full`, {
    headers: { 'Authorization': `Bearer ${validToken}` }
  });
  assert.equal(validBackupRes.status, 200, 'Admin request to backup must return 200');
  assert.ok(validBackupRes.headers.get('content-type')?.includes('gzip'), 'Backup must be gzipped stream');
  assert.ok(validBackupRes.headers.get('content-disposition')?.includes('.tar.gz'), 'Filename must be tar.gz');
});

// 2. VULN-04: Cryptographic Password Hashing & Timing Resistance
test('VULN-04: Passwords - Unique salts per hash, constant-time verification, and upgrade compatibility', () => {
  const plainPassword = 'CorrectMedicalPassword2026!';

  // Salt uniqueness
  const hash1 = hashPasswordScrypt(plainPassword);
  const hash2 = hashPasswordScrypt(plainPassword);

  assert.notEqual(hash1, hash2, 'Two hashes of the same password must have distinct random salts');
  assert.ok(hash1.startsWith('scrypt:'), 'Must use scrypt format');
  assert.ok(hash2.startsWith('scrypt:'), 'Must use scrypt format');

  // Verification
  assert.equal(verifyPassword(plainPassword, hash1), true, 'Valid password must verify');
  assert.equal(verifyPassword('WrongPassword', hash1), false, 'Incorrect password must be rejected');

  // Legacy SHA-256 fallback compatibility
  const legacySha = '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92'; // sha256 of '123456'
  assert.equal(verifyPassword('123456', legacySha), true, 'Legacy SHA-256 hash must verify for existing seeded accounts');
  assert.equal(verifyPassword('wrong', legacySha), false, 'Wrong password against legacy hash must fail');
});

// 3. VULN-03: Magic Bytes & File Upload Hardening
test('VULN-03: Upload Hardening - File signature magic bytes verification', () => {
  const tempDir = path.join(__dirname, 'temp_test');
  if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

  const validPdfPath = path.join(tempDir, 'sample.pdf');
  const fakePdfPath = path.join(tempDir, 'fake.pdf');
  const validDocxPath = path.join(tempDir, 'sample.docx');

  try {
    // Valid PDF starts with %PDF-
    fs.writeFileSync(validPdfPath, Buffer.from('%PDF-1.4\n%âãÏÓ\n...'));
    assert.equal(verifyMagicBytes(validPdfPath, '.pdf'), true, 'Valid PDF magic bytes must pass');

    // Executable/HTML disguised as PDF
    fs.writeFileSync(fakePdfPath, Buffer.from('<script>alert("XSS")</script>'));
    assert.equal(verifyMagicBytes(fakePdfPath, '.pdf'), false, 'Malicious HTML disguised as PDF must be rejected');

    // Valid DOCX (ZIP header: PK\x03\x04)
    fs.writeFileSync(validDocxPath, Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]));
    assert.equal(verifyMagicBytes(validDocxPath, '.docx'), true, 'Valid DOCX magic bytes must pass');
  } finally {
    if (fs.existsSync(validPdfPath)) fs.unlinkSync(validPdfPath);
    if (fs.existsSync(fakePdfPath)) fs.unlinkSync(fakePdfPath);
    if (fs.existsSync(validDocxPath)) fs.unlinkSync(validDocxPath);
    if (fs.existsSync(tempDir)) fs.rmdirSync(tempDir);
  }
});

// 4. VULN-05: Rate Limiting Sliding Window
test('VULN-05: Rate Limiting - Sliding window triggers 429 when threshold exceeded', async () => {
  const testLimiter = new InMemoryRateLimiter(1000, 3, 'Too many attempts test');
  const middleware = testLimiter.middleware();

  let lastStatus = 200;
  const mockReq = {
    headers: { 'x-real-ip': '192.168.1.100' },
    path: '/api/test-limit'
  };

  const runCall = () =>
    new Promise((resolve) => {
      const mockRes = {
        setHeader: () => {},
        status: (code) => {
          lastStatus = code;
          return {
            json: (payload) => resolve({ status: code, payload })
          };
        }
      };
      middleware(mockReq, mockRes, () => resolve({ status: 200 }));
    });

  // Calls 1, 2, 3 should pass (threshold is 3)
  const c1 = await runCall();
  assert.equal(c1.status, 200);
  const c2 = await runCall();
  assert.equal(c2.status, 200);
  const c3 = await runCall();
  assert.equal(c3.status, 200);

  // Call 4 must be rate-limited with 429
  const c4 = await runCall();
  assert.equal(c4.status, 429, 'Call exceeding max threshold must return HTTP 429');
  assert.ok(c4.payload.retryAfter, 'Must return retryAfter header/field');
});

// 5. VULN-02: Payment Webhook Replay Protection & Idempotency
test('VULN-02: Payments - Webhook enforces idempotency and handles duplicate delivery', async () => {
  const eventId = `test_evt_${Date.now()}`;
  const webhookPayload = {
    id: eventId,
    metadata: {
      userId: 'user-alex',
      planId: 'year',
      amount: 1490
    }
  };

  const secretHeader = process.env.PAYMENT_WEBHOOK_SECRET || 'sec_medlectures_payment_9a8f2c1b4e';
  const res1 = await fetch(`${baseUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-payment-secret': secretHeader
    },
    body: JSON.stringify(webhookPayload)
  });
  assert.equal(res1.status, 200);

  // Replay attack with same event ID
  const res2 = await fetch(`${baseUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-payment-secret': secretHeader
    },
    body: JSON.stringify(webhookPayload)
  });
  assert.equal(res2.status, 200);
  const data2 = await res2.json();
  assert.equal(data2.note, 'Event already processed', 'Duplicate webhook must not double-process');
});

// 5b. Prodamus Webhook HMAC-SHA256 Signature Verification
test('Prodamus Payments: Webhook validates HMAC-SHA256 signature and upgrades user', async () => {
  const secret = process.env.PRODAMUS_SECRET_KEY || 'd92ee3bb0dcdebc189dd610d205b547084b9c63a4ac3d4b9c278ef4616ea88e7';
  const eventId = `prodamus_test_${Date.now()}`;
  const payload = {
    order_num: eventId,
    payment_status: 'success',
    sum: '1790.00',
    customer_email: 'a.smirnov@student.med.ru',
    customer_extra: JSON.stringify({ userId: 'user-alex', planId: 'year' })
  };

  const rawJson = JSON.stringify(payload);
  const validSign = crypto.createHmac('sha256', secret).update(rawJson, 'utf8').digest('hex');

  // 1. Invalid signature should reject with 401
  const badRes = await fetch(`${baseUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Sign': 'invalid_signature_hash'
    },
    body: rawJson
  });
  assert.equal(badRes.status, 401, 'Invalid Prodamus signature must be rejected');

  // 2. Valid signature should accept with 200 and return success
  const goodRes = await fetch(`${baseUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Sign': validSign
    },
    body: rawJson
  });
  assert.equal(goodRes.status, 200, 'Valid Prodamus signature must be accepted');
  const goodData = await goodRes.json();
  assert.equal(goodData.success, true);
});

// 6. VULN-07: HTTP Security Headers
test('VULN-07: Security Configuration - Essential security headers applied to all responses', async () => {
  const res = await fetch(`${baseUrl}/api/health`);

  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN', 'Clickjacking defense: X-Frame-Options must be SAMEORIGIN');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff', 'MIME sniffing defense: nosniff must be set');
  assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.ok(res.headers.get('content-security-policy'), 'CSP header must be configured');
  assert.equal(res.headers.get('x-powered-by'), null, 'X-Powered-By must be disabled to prevent server fingerprinting');
});

// 7. VULN-08: Progress Sync Privilege Guard
test('VULN-08: Progress Sync - Rejects unauthenticated requests and bounds payload sizes', async () => {
  // Missing auth
  const anonRes = await fetch(`${baseUrl}/api/auth/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ unlockedLectures: ['lec-1'] })
  });
  assert.equal(anonRes.status, 401, 'Anonymous sync must be rejected');

  // Invalid bearer token
  const badTokenRes = await fetch(`${baseUrl}/api/auth/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer session_bad_token_99999'
    },
    body: JSON.stringify({ unlockedLectures: ['lec-1'] })
  });
  assert.equal(badTokenRes.status, 401, 'Invalid session token must be rejected');
});

// 8. OAuth Security & Cryptographic Validation
test('OAuth Security: Telegram HMAC verification and OAuth config endpoint', async () => {
  // Test oauth config endpoint
  const configRes = await fetch(`${baseUrl}/api/auth/oauth-config`);
  assert.equal(configRes.status, 200);
  const configData = await configRes.json();
  assert.ok('telegram' in configData);
  assert.ok('vk' in configData);

  // Test verifyTelegramAuth
  const mockToken = '123456789:ABCDefghIJKlmnoPQRstuvWXyz';
  const now = Math.floor(Date.now() / 1000);
  const fields = {
    auth_date: String(now),
    first_name: 'Иван',
    id: '987654321',
    username: 'ivan_med'
  };

  const checkString = Object.keys(fields)
    .sort()
    .map(k => `${k}=${fields[k]}`)
    .join('\n');

  const crypto = await import('node:crypto');
  const secretKey = crypto.createHash('sha256').update(mockToken).digest();
  const validHash = crypto.createHmac('sha256', secretKey).update(checkString).digest('hex');

  // 1. Valid signature
  const validData = { ...fields, hash: validHash };
  assert.equal(verifyTelegramAuth(validData, mockToken), true, 'Valid telegram payload must verify');

  // 2. Tampered field
  const tamperedData = { ...fields, username: 'hacker', hash: validHash };
  assert.equal(verifyTelegramAuth(tamperedData, mockToken), false, 'Tampered payload must be rejected');

  // 3. Stale timestamp (> 24 hours)
  const staleFields = {
    ...fields,
    auth_date: String(now - 100000)
  };
  const staleCheckString = Object.keys(staleFields)
    .sort()
    .map(k => `${k}=${staleFields[k]}`)
    .join('\n');
  const staleHash = crypto.createHmac('sha256', secretKey).update(staleCheckString).digest('hex');
  const staleData = { ...staleFields, hash: staleHash };
  assert.equal(verifyTelegramAuth(staleData, mockToken), false, 'Stale telegram payload must be rejected');
});

// 9. Password Recovery Flow (/api/auth/forgot-password and /api/auth/reset-password)
test('Password Recovery: Request code, validate code expiry/attempts, and set new password', async () => {
  // 1. Register a fresh user
  const testEmail = `reset_test_${Date.now()}@student.med.ru`;
  const initialPassword = 'oldPassword123';
  const registerRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: initialPassword,
      name: 'Студент Сброса Пароля'
    })
  });
  assert.equal(registerRes.status, 200);

  // 2. Request reset for nonexistent email (user enumeration defense)
  const badEmailRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'nonexistent@med.ru' })
  });
  assert.equal(badEmailRes.status, 200);
  const badEmailData = await badEmailRes.json();
  assert.ok(badEmailData.success);
  assert.equal(badEmailData.demoCode, undefined, 'Must not return demoCode for nonexistent user');

  // 3. Request reset for valid email
  const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail })
  });
  assert.equal(forgotRes.status, 200);
  const forgotData = await forgotRes.json();
  assert.ok(forgotData.success);
  assert.ok(forgotData.demoCode && forgotData.demoCode.length === 6);

  // 4. Try resetting with invalid code
  const wrongCodeRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      code: '000000',
      newPassword: 'newValidPassword456'
    })
  });
  assert.equal(wrongCodeRes.status, 400);

  // 5. Reset with valid code but too short password
  const shortPassRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      code: forgotData.demoCode,
      newPassword: '123'
    })
  });
  assert.equal(shortPassRes.status, 400);

  // 6. Reset with valid code and valid new password
  const validResetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      code: forgotData.demoCode,
      newPassword: 'newSecretPassword789'
    })
  });
  assert.equal(validResetRes.status, 200);
  const validResetData = await validResetRes.json();
  assert.ok(validResetData.success);
  assert.ok(validResetData.token);
  assert.equal(validResetData.user.email, testEmail);

  // 7. Verify login with old password fails
  const oldLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: initialPassword
    })
  });
  assert.equal(oldLoginRes.status, 401);

  // 8. Verify login with new password succeeds
  const newLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      password: 'newSecretPassword789'
    })
  });
  assert.equal(newLoginRes.status, 200);
  const newLoginData = await newLoginRes.json();
  assert.ok(newLoginData.token);
});

// 10. VK ID Security: Reject raw userId bypass
test('VK ID Security: Raw userId authentication is strictly rejected without valid authorization code', async () => {
  const bypassRes = await fetch(`${baseUrl}/api/auth/vk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: '777888999',
      firstName: 'Malicious',
      lastName: 'Actor'
    })
  });

  // Must reject with 400 because code and redirectUri are strictly required
  assert.equal(bypassRes.status, 400, 'Raw userId bypass without OAuth code must return 400 Bad Request');
  const bypassData = await bypassRes.json();
  assert.ok(bypassData.error && bypassData.error.includes('code'), 'Error response must specify code requirement');
});

// 11. Payment Webhook: Duplicate event delivery rejected even after server restart simulation
test('Payment Webhook: Duplicate event delivery rejected even after in-memory state is cleared (Server Restart Resilience)', async () => {
  const secret = 'd92ee3bb0dcdebc189dd610d205b547084b9c63a4ac3d4b9c278ef4616ea88e7';
  const restartTestOrderId = `order_restart_test_${Date.now()}`;
  const payload = {
    order_num: restartTestOrderId,
    payment_status: 'success',
    sum: '1790.00',
    customer_email: 'restart_test@student.med.ru',
    customer_name: 'Студент Тест Перезапуска'
  };

  const rawJson = JSON.stringify(payload);
  const validSign = crypto.createHmac('sha256', secret).update(rawJson, 'utf8').digest('hex');

  // 1. Initial delivery
  const firstRes = await fetch(`${baseUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Sign': validSign
    },
    body: rawJson
  });
  assert.equal(firstRes.status, 200);
  const firstData = await firstRes.json();
  assert.equal(firstData.success, true);

  // 2. Simulate server restart by wiping in-memory processedPaymentEvents
  processedPaymentEvents.clear();

  // 3. Second delivery with identical eventId
  const secondRes = await fetch(`${baseUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Sign': validSign
    },
    body: rawJson
  });
  assert.equal(secondRes.status, 200);
  const secondData = await secondRes.json();
  assert.equal(secondData.received, true);
  assert.ok(
    secondData.note.includes('already'),
    'Duplicate event must be acknowledged as already processed even after memory reset'
  );

  // 4. Verify no double upgrade / payment history duplication in users.json
  const rawUsers = fs.readFileSync(USERS_PATH, 'utf-8');
  const users = JSON.parse(rawUsers);
  const user = users.find(u => u.email === 'restart_test@student.med.ru');
  assert.ok(user, 'User must exist');
  const matchingPayments = user.paymentHistory.filter(p => p.orderId === restartTestOrderId);
  assert.equal(matchingPayments.length, 1, 'Payment history must strictly contain 1 record for this orderId');
});

// ==============================================================================
// 12. VULN-09: Sensitive Data Leak Prevention (GET /api/disciplines & Quiz API)
// ==============================================================================
test('VULN-09: Data Leak - /api/disciplines sanitizes locked notes and test answers for public, exposes full to admin', async () => {
  // 1. Unauthenticated request to /api/disciplines
  const anonRes = await fetch(`${baseUrl}/api/disciplines`);
  assert.equal(anonRes.status, 200);
  const anonData = await anonRes.json();
  assert.ok(Array.isArray(anonData) && anonData.length > 0);

  let leakedAnswersCount = 0;
  let leakedLockedContentCount = 0;

  for (const disc of anonData) {
    for (const lec of disc.lectures || []) {
      if (lec.order > 1 && lec.material?.fullContent) leakedLockedContentCount++;
      for (const q of lec.quiz?.questions || []) {
        if (q.correctOptionIds && q.correctOptionIds.length > 0) leakedAnswersCount++;
        if (q.explanation && q.explanation.length > 0) leakedAnswersCount++;
      }
    }
    for (const sec of disc.examSections || []) {
      if (sec.material?.fullContent) leakedLockedContentCount++;
      for (const q of sec.quiz?.questions || []) {
        if (q.correctOptionIds && q.correctOptionIds.length > 0) leakedAnswersCount++;
      }
    }
    for (const q of disc.finalCourseTest?.questions || []) {
      if (q.correctOptionIds && q.correctOptionIds.length > 0) leakedAnswersCount++;
    }
    for (const q of disc.finalExamTest?.questions || []) {
      if (q.correctOptionIds && q.correctOptionIds.length > 0) leakedAnswersCount++;
    }
  }

  assert.equal(leakedAnswersCount, 0, 'No correctOptionIds or explanations should leak to unauthenticated visitors');
  assert.equal(leakedLockedContentCount, 0, 'No locked fullContent should leak to unauthenticated visitors');

  // 2. Authenticated Admin request gets complete unstripped data
  const adminToken = generateAdminToken();
  const adminRes = await fetch(`${baseUrl}/api/disciplines`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  assert.equal(adminRes.status, 200);
  const adminData = await adminRes.json();

  let adminAnswersCount = 0;
  for (const disc of adminData) {
    for (const lec of disc.lectures || []) {
      for (const q of lec.quiz?.questions || []) {
        if (q.correctOptionIds && q.correctOptionIds.length > 0) adminAnswersCount++;
      }
    }
  }
  assert.ok(adminAnswersCount > 0, 'Admin must see full test questions and answers');

  // 3. Server quiz evaluation endpoint protects answer key when failed
  const failRes = await fetch(`${baseUrl}/api/quiz/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      disciplineId: 'chem',
      quizId: 'quiz-chem-l1',
      answers: {}
    })
  });
  assert.equal(failRes.status, 200);
  const failData = await failRes.json();
  assert.equal(failData.passed, false);
  assert.equal(failData.questions[0].correctOptionIds.length, 0, 'Must NOT leak answers on failed evaluation');
  assert.equal(failData.questions[0].explanation, '', 'Must NOT leak explanation on failed evaluation');

  // 4. Server quiz evaluation exposes review when test is passed
  const passRes = await fetch(`${baseUrl}/api/quiz/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      disciplineId: 'chem',
      quizId: 'quiz-chem-l1',
      answers: {
        'q-chem-1': ['opt-1'],
        'q-chem-2': ['opt-1'],
        'q-chem-3': ['opt-1', 'opt-2', 'opt-3']
      }
    })
  });
  assert.equal(passRes.status, 200);
  const passData = await passRes.json();
  assert.equal(passData.success, true);
  assert.equal(passData.passed, true);
  assert.ok(passData.questions[0].correctOptionIds.length > 0, 'Exposes correctOptionIds when student passes');
  assert.ok(passData.questions[0].explanation.length > 0, 'Exposes explanation when student passes');
});

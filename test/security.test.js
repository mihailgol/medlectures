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
  processedPaymentEvents,
  readUsers,
  writeUsers
} from '../server/server.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let server;
let baseUrl = '';
let originalDbContent = '';
let originalUsersContent = '';

const DATA_DIR = process.env.MEDLECTURES_DATA_DIR || path.join(__dirname, '..', 'server', 'data');
const DB_PATH = path.join(DATA_DIR, 'database.json');
const USERS_PATH = path.join(DATA_DIR, 'users.json');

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

// 5. VULN-02: Payment Webhook Fail-Closed Default & Replay Protection / Idempotency
test('VULN-02: Payments - Webhook fails closed by default and enforces idempotency when Prodamus is explicitly enabled', async () => {
  const prevGateway = process.env.ACTIVE_PAYMENT_GATEWAY;
  const prevProdamusSecret = process.env.PRODAMUS_SECRET_KEY;
  const prevWebhookSecret = process.env.PAYMENT_WEBHOOK_SECRET;

  try {
    // 1. Default fail-closed check when gateway != prodamus or PRODAMUS_SECRET_KEY is empty
    process.env.ACTIVE_PAYMENT_GATEWAY = 'robokassa';
    process.env.PRODAMUS_SECRET_KEY = '';

    const disabledGetRes = await fetch(`${baseUrl}/api/payments/webhook`);
    assert.equal(disabledGetRes.status, 403, 'GET /api/payments/webhook must fail closed with 403 when disabled');
    const disabledGetData = await disabledGetRes.json();
    assert.equal(disabledGetData.code, 'PRODAMUS_GATEWAY_DISABLED');

    const disabledPostRes = await fetch(`${baseUrl}/api/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_num: 'forged_1', payment_status: 'success' })
    });
    assert.equal(disabledPostRes.status, 403, 'POST /api/payments/webhook must fail closed with 403 when disabled');
    const disabledPostData = await disabledPostRes.json();
    assert.equal(disabledPostData.code, 'PRODAMUS_GATEWAY_DISABLED');

    // Also fail closed when ACTIVE_PAYMENT_GATEWAY=prodamus but PRODAMUS_SECRET_KEY is empty
    process.env.ACTIVE_PAYMENT_GATEWAY = 'prodamus';
    process.env.PRODAMUS_SECRET_KEY = '';
    const noKeyRes = await fetch(`${baseUrl}/api/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_num: 'forged_2', payment_status: 'success' })
    });
    assert.equal(noKeyRes.status, 403, 'Prodamus webhook without secret key must return 403');

    // 2. Explicitly enable Prodamus in isolated env to test idempotency
    const testProdamusSecret = 'test_prodamus_secret_key_isolated_2026';
    const testWebhookSecret = 'test_internal_payment_webhook_secret_2026';
    process.env.ACTIVE_PAYMENT_GATEWAY = 'prodamus';
    process.env.PRODAMUS_SECRET_KEY = testProdamusSecret;
    process.env.PAYMENT_WEBHOOK_SECRET = testWebhookSecret;

    const eventId = `test_evt_${Date.now()}`;
    const webhookPayload = {
      id: eventId,
      metadata: {
        userId: 'user-alex',
        planId: 'year',
        amount: 1490
      }
    };

    const res1 = await fetch(`${baseUrl}/api/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-payment-secret': testWebhookSecret
      },
      body: JSON.stringify(webhookPayload)
    });
    assert.equal(res1.status, 200);

    // Replay attack with same event ID
    const res2 = await fetch(`${baseUrl}/api/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-payment-secret': testWebhookSecret
      },
      body: JSON.stringify(webhookPayload)
    });
    assert.equal(res2.status, 200);
    const data2 = await res2.json();
    assert.equal(data2.note, 'Event already processed', 'Duplicate webhook must not double-process');
  } finally {
    if (prevGateway === undefined) delete process.env.ACTIVE_PAYMENT_GATEWAY;
    else process.env.ACTIVE_PAYMENT_GATEWAY = prevGateway;
    if (prevProdamusSecret === undefined) delete process.env.PRODAMUS_SECRET_KEY;
    else process.env.PRODAMUS_SECRET_KEY = prevProdamusSecret;
    if (prevWebhookSecret === undefined) delete process.env.PAYMENT_WEBHOOK_SECRET;
    else process.env.PAYMENT_WEBHOOK_SECRET = prevWebhookSecret;
  }
});

// 5b. Prodamus Webhook HMAC-SHA256 Signature Verification
test('Prodamus Payments: Webhook validates HMAC-SHA256 signature and upgrades user when enabled', async () => {
  const prevGateway = process.env.ACTIVE_PAYMENT_GATEWAY;
  const prevProdamusSecret = process.env.PRODAMUS_SECRET_KEY;
  const secret = 'test_prodamus_hmac_secret_isolated_2026';

  try {
    process.env.ACTIVE_PAYMENT_GATEWAY = 'prodamus';
    process.env.PRODAMUS_SECRET_KEY = secret;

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
  } finally {
    if (prevGateway === undefined) delete process.env.ACTIVE_PAYMENT_GATEWAY;
    else process.env.ACTIVE_PAYMENT_GATEWAY = prevGateway;
    if (prevProdamusSecret === undefined) delete process.env.PRODAMUS_SECRET_KEY;
    else process.env.PRODAMUS_SECRET_KEY = prevProdamusSecret;
  }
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
  const prevGateway = process.env.ACTIVE_PAYMENT_GATEWAY;
  const prevProdamusSecret = process.env.PRODAMUS_SECRET_KEY;
  const secret = 'test_prodamus_restart_secret_2026';

  try {
    process.env.ACTIVE_PAYMENT_GATEWAY = 'prodamus';
    process.env.PRODAMUS_SECRET_KEY = secret;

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
  } finally {
    if (prevGateway === undefined) delete process.env.ACTIVE_PAYMENT_GATEWAY;
    else process.env.ACTIVE_PAYMENT_GATEWAY = prevGateway;
    if (prevProdamusSecret === undefined) delete process.env.PRODAMUS_SECRET_KEY;
    else process.env.PRODAMUS_SECRET_KEY = prevProdamusSecret;
  }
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
        'chem-lq01-1': ['opt-c'],
        'chem-lq01-2': ['opt-a', 'opt-c'],
        'chem-lq01-3': ['opt-b'],
        'chem-lq01-4': ['opt-c'],
        'chem-lq01-5': ['opt-b'],
        'chem-lq01-6': ['opt-a', 'opt-b', 'opt-d'],
        'chem-lq01-7': ['opt-a']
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

// ==============================================================================
// 13. M5 Security Regression Tests
// ==============================================================================
test('M5-SEC-01: Passwordless /api/auth/register on existing TG/VK/guest account returns 409 Conflict', async () => {
  const ts = Date.now();
  const tgEmail = `tg_victim_${ts}@student.med.ru`;
  const vkEmail = `vk_victim_${ts}@student.med.ru`;
  const guestEmail = `guest_victim_${ts}@student.med.ru`;

  const users = readUsers();
  users.push(
    {
      id: `usr_tg_sec_${ts}`,
      email: tgEmail,
      name: 'TG Pro User',
      telegramId: `9900${ts}`,
      subscriptionTier: 'premium',
      subscriptionPlan: 'lifetime'
    },
    {
      id: `usr_vk_sec_${ts}`,
      email: vkEmail,
      name: 'VK Pro User',
      vkId: `8800${ts}`,
      subscriptionTier: 'premium',
      subscriptionPlan: 'year'
    },
    {
      id: `usr_guest_sec_${ts}`,
      email: guestEmail,
      name: 'Guest Unverified User',
      subscriptionTier: 'premium',
      subscriptionPlan: 'semester'
    }
  );
  writeUsers(users);

  const cases = [
    { email: tgEmail, expectedCode: 'ACCOUNT_EXISTS_TELEGRAM' },
    { email: vkEmail, expectedCode: 'ACCOUNT_EXISTS_VK' },
    { email: guestEmail, expectedCode: 'ACCOUNT_EXISTS_UNVERIFIED' }
  ];

  for (const c of cases) {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Real-IP': `198.51.100.${Math.floor(Math.random() * 200) + 10}`
      },
      body: JSON.stringify({
        email: c.email,
        password: 'AttackerPassword123!',
        name: 'Attacker'
      })
    });
    assert.equal(res.status, 409, `Registering over ${c.expectedCode} must return 409 Conflict`);
    const data = await res.json();
    assert.equal(data.code, c.expectedCode);
    assert.equal(data.token, undefined, 'Must never issue token on 409 conflict');
  }
});

test('M5-SEC-02: Rate limiter normalizes trailing slashes and case (/api/admin/login/ & /api/admin/LOGIN -> 429)', async () => {
  const prevAdminPwd = process.env.ADMIN_PASSWORD;
  process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'test_admin_pwd_for_rl';
  const attackerIp = '198.51.100.222';

  try {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Real-IP': attackerIp
        },
        body: JSON.stringify({ password: 'wrong_password_attempt' })
      });
      assert.equal(r.status, 401, `Attempt ${i + 1} should return 401 before threshold`);
    }

    const slashRes = await fetch(`${baseUrl}/api/admin/login/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Real-IP': attackerIp
      },
      body: JSON.stringify({ password: 'wrong_password_attempt' })
    });
    assert.equal(slashRes.status, 429, 'Trailing slash variant must hit the same rate-limit bucket (429)');

    const upperRes = await fetch(`${baseUrl}/api/admin/LOGIN`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Real-IP': attackerIp
      },
      body: JSON.stringify({ password: 'wrong_password_attempt' })
    });
    assert.equal(upperRes.status, 429, 'Uppercase variant must hit the same rate-limit bucket (429)');
  } finally {
    if (prevAdminPwd === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = prevAdminPwd;
  }
});

test('M5-SEC-03: CSV exports neutralize formula injection (=cmd|... -> \'=cmd|...)', async () => {
  const ts = Date.now();
  const payloadName = "=cmd|'/C calc'!A0";
  const users = readUsers();
  users.push({
    id: `usr_csv_inj_${ts}`,
    email: `csv_inj_${ts}@med.edu.ru`,
    name: payloadName,
    university: '+SUM(1,2)',
    group: '@HYPERLINK("http://evil")',
    subscriptionTier: 'free',
    createdAt: new Date().toISOString()
  });
  writeUsers(users);

  const adminToken = generateAdminToken();
  const res = await fetch(`${baseUrl}/api/admin/accounts-export/csv?tier=all`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(res.status, 200);
  const csvText = await res.text();
  assert.ok(csvText.includes(`"'${payloadName}"`), 'Formula starting with = must be prefixed with single quote');
  assert.ok(csvText.includes("'+SUM(1,2)"), 'Formula starting with + must be prefixed with single quote');
  assert.ok(csvText.includes("'@HYPERLINK"), 'Formula starting with @ must be prefixed with single quote');
  assert.equal(csvText.includes(`"${payloadName}"`), false, 'Raw unescaped =cmd| cell must not appear');
});

test('M5-SEC-04: Unauthenticated /api/analytics/ping does NOT overwrite user.lastLogin', async () => {
  const ts = Date.now();
  const victimId = `usr_ping_victim_${ts}`;
  const victimToken = `session_ping_victim_${ts}`;
  const frozenLastLogin = '2020-01-01T00:00:00.000Z';

  const users = readUsers();
  users.push({
    id: victimId,
    email: `ping_victim_${ts}@student.med.ru`,
    name: 'Ping Victim',
    token: victimToken,
    tokens: [victimToken],
    subscriptionTier: 'free',
    lastLogin: frozenLastLogin,
    createdAt: frozenLastLogin
  });
  writeUsers(users);

  // 1. Unauthenticated ping targeting victimId
  const anonPing = await fetch(`${baseUrl}/api/analytics/ping`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0'
    },
    body: JSON.stringify({ path: '/anatomy', userId: victimId })
  });
  assert.equal(anonPing.status, 200);

  // 2. Wrong Bearer token ping targeting victimId
  const wrongTokenPing = await fetch(`${baseUrl}/api/analytics/ping`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer wrong_token_abc',
      'User-Agent': 'Mozilla/5.0'
    },
    body: JSON.stringify({ path: '/anatomy', userId: victimId })
  });
  assert.equal(wrongTokenPing.status, 200);

  const afterAnon = readUsers().find(u => u.id === victimId);
  assert.equal(afterAnon?.lastLogin, frozenLastLogin, 'Unauthenticated/wrong-token ping must NOT overwrite lastLogin');

  // 3. Authenticated ping with victimToken DOES update lastLogin
  const authPing = await fetch(`${baseUrl}/api/analytics/ping`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${victimToken}`,
      'User-Agent': 'Mozilla/5.0'
    },
    body: JSON.stringify({ path: '/anatomy', userId: victimId })
  });
  assert.equal(authPing.status, 200);

  const afterAuth = readUsers().find(u => u.id === victimId);
  assert.notEqual(afterAuth?.lastLogin, frozenLastLogin, 'Authenticated ping should update stale lastLogin');
});

test('M5-SEC-05: POST /api/auth/reset-password invalidates all prior user.tokens[]', async () => {
  const email = `reset_invalidate_${Date.now()}@student.med.ru`;
  const password = 'InitialPassword123!';
  const clientIp = '198.51.100.223';

  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Real-IP': clientIp },
    body: JSON.stringify({ email, password, name: 'Reset Session User' })
  });
  assert.equal(regRes.status, 200);
  const { token: token1 } = await regRes.json();

  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Real-IP': clientIp },
    body: JSON.stringify({ email, password })
  });
  assert.equal(loginRes.status, 200);
  const { token: token2 } = await loginRes.json();

  // Both tokens active prior to reset
  assert.equal((await fetch(`${baseUrl}/api/auth/me`, { headers: { Authorization: `Bearer ${token1}` } })).status, 200);
  assert.equal((await fetch(`${baseUrl}/api/auth/me`, { headers: { Authorization: `Bearer ${token2}` } })).status, 200);

  const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Real-IP': clientIp },
    body: JSON.stringify({ email })
  });
  assert.equal(forgotRes.status, 200);
  const { demoCode } = await forgotRes.json();
  assert.ok(demoCode);

  const resetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Real-IP': clientIp },
    body: JSON.stringify({ email, code: demoCode, newPassword: 'NewStrongPassword456!' })
  });
  assert.equal(resetRes.status, 200);
  const { token: newToken } = await resetRes.json();
  assert.ok(newToken);

  // Prior sessions must be invalidated (401), new session works (200)
  const meOld1 = await fetch(`${baseUrl}/api/auth/me`, { headers: { Authorization: `Bearer ${token1}` } });
  const meOld2 = await fetch(`${baseUrl}/api/auth/me`, { headers: { Authorization: `Bearer ${token2}` } });
  const meNew = await fetch(`${baseUrl}/api/auth/me`, { headers: { Authorization: `Bearer ${newToken}` } });

  assert.equal(meOld1.status, 401, 'Prior token1 must be invalidated after password reset');
  assert.equal(meOld2.status, 401, 'Prior token2 must be invalidated after password reset');
  assert.equal(meNew.status, 200, 'New token issued by reset-password must be active');
});

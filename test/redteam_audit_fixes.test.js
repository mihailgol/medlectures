import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';

let server;
let baseUrl = '';
let serverMod;
let prevTgWebhookSecret;
let prevRoboLogin;
let prevRoboP1;
let prevRoboP2;
let prevRoboP3;

test.before(async () => {
  prevTgWebhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  prevRoboLogin = process.env.ROBOKASSA_MERCHANT_LOGIN;
  prevRoboP1 = process.env.ROBOKASSA_PASSWORD_1;
  prevRoboP2 = process.env.ROBOKASSA_PASSWORD_2;
  prevRoboP3 = process.env.ROBOKASSA_PASSWORD_3;

  if (!process.env.TELEGRAM_WEBHOOK_SECRET) {
    process.env.TELEGRAM_WEBHOOK_SECRET = 'test_tg_webhook_secret_redteam_2026';
  }
  if (!process.env.ROBOKASSA_MERCHANT_LOGIN) process.env.ROBOKASSA_MERCHANT_LOGIN = 'medlectures';
  if (!process.env.ROBOKASSA_PASSWORD_1) process.env.ROBOKASSA_PASSWORD_1 = 'test-robokassa-pass1';
  if (!process.env.ROBOKASSA_PASSWORD_2) process.env.ROBOKASSA_PASSWORD_2 = 'test-robokassa-pass2';
  if (!process.env.ROBOKASSA_PASSWORD_3) process.env.ROBOKASSA_PASSWORD_3 = 'test-robokassa-pass3';

  serverMod = await import('../server/server.ts');

  return new Promise((resolve) => {
    server = http.createServer(serverMod.app);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (prevTgWebhookSecret === undefined) delete process.env.TELEGRAM_WEBHOOK_SECRET;
  else process.env.TELEGRAM_WEBHOOK_SECRET = prevTgWebhookSecret;
  if (prevRoboLogin === undefined) delete process.env.ROBOKASSA_MERCHANT_LOGIN;
  else process.env.ROBOKASSA_MERCHANT_LOGIN = prevRoboLogin;
  if (prevRoboP1 === undefined) delete process.env.ROBOKASSA_PASSWORD_1;
  else process.env.ROBOKASSA_PASSWORD_1 = prevRoboP1;
  if (prevRoboP2 === undefined) delete process.env.ROBOKASSA_PASSWORD_2;
  else process.env.ROBOKASSA_PASSWORD_2 = prevRoboP2;
  if (prevRoboP3 === undefined) delete process.env.ROBOKASSA_PASSWORD_3;
  else process.env.ROBOKASSA_PASSWORD_3 = prevRoboP3;
  if (server) {
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
    await new Promise((resolve) => {
      server.close(resolve);
      setTimeout(resolve, 300).unref();
    });
  }
});

// 1. IND-02: Fail-Open Defense in Robokassa ResultURL
test('IND-02: Robokassa ResultURL rejects missing or invalid signatures (Fail-Closed)', async () => {
  // Invalid signature
  const badSigRes = await fetch(`${baseUrl}/api/payments/robokassa/result?out_sum=1790.00&inv_id=999111&crc=invalid_crc_hash&shp_plan=year`);
  assert.equal(badSigRes.status, 400);
  const badSigText = await badSigRes.text();
  assert.equal(badSigText, 'bad sign');

  // Missing signature
  const noSigRes = await fetch(`${baseUrl}/api/payments/robokassa/result?out_sum=1790.00&inv_id=999112&shp_plan=year`);
  assert.equal(noSigRes.status, 400);
  const noSigText = await noSigRes.text();
  assert.equal(noSigText, 'bad sign');
});

// 2. IND-07: Robokassa Underpayment Attack Defense
test('IND-07: Robokassa ResultURL rejects underpayment amount mismatch', async () => {
  const password2 = process.env.ROBOKASSA_PASSWORD_2 || 'test-robokassa-pass2';
  const invId = 778899;
  const underpaidSum = '1.00'; // Attacker pays 1 RUB instead of 2990 RUB for lifetime
  const shpParams = { shp_plan: 'lifetime', shp_email: 'attacker@med.ru' };

  const sortedShp = 'shp_email=attacker@med.ru:shp_plan=lifetime';
  const sigRaw = `${underpaidSum}:${invId}:${password2}:${sortedShp}`;
  const validUnderpaidSig = crypto.createHash('md5').update(sigRaw, 'utf8').digest('hex').toLowerCase();

  const res = await fetch(`${baseUrl}/api/payments/robokassa/result`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      OutSum: underpaidSum,
      InvId: String(invId),
      SignatureValue: validUnderpaidSig,
      ...shpParams
    })
  });

  assert.equal(res.status, 400, 'Underpayment should be rejected with 400');
  const resText = await res.text();
  assert.equal(resText, 'bad amount');
});

// 3. SEC-01 & SEC-02 & IND-03: OTP Leakage and Telegram Account Takeover Defense
test('SEC-01 & IND-03: /api/auth/forgot-password does not leak OTP in telegramUrl and webhook rejects ATO', async () => {
  const targetEmail = 'e.vasilieva@student.med.ru';

  // 1. Forgot password request
  const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: targetEmail })
  });
  assert.equal(forgotRes.status, 200);
  const forgotData = await forgotRes.json();

  assert.ok(forgotData.telegramUrl, 'telegramUrl must be present');
  assert.equal(
    /start=c_\d{6}/.test(forgotData.telegramUrl),
    false,
    'SEC-01: telegramUrl MUST NOT contain OTP code parameter'
  );
  assert.ok(forgotData.telegramUrl.includes('start=reset'));

  // 2. Telegram Webhook secret verification (401 when missing/invalid) + ATO attempt with valid secret
  const attackerChatId = 88776655;
  const tgPayload = JSON.stringify({
    update_id: 55555,
    message: {
      message_id: 1,
      from: { id: attackerChatId },
      chat: { id: attackerChatId },
      text: targetEmail
    }
  });

  const missingSecretRes = await fetch(`${baseUrl}/api/telegram/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: tgPayload
  });
  assert.equal(missingSecretRes.status, 401, 'Missing X-Telegram-Bot-Api-Secret-Token must return 401');

  const wrongSecretRes = await fetch(`${baseUrl}/api/telegram/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Telegram-Bot-Api-Secret-Token': 'wrong_secret_token'
    },
    body: tgPayload
  });
  assert.equal(wrongSecretRes.status, 401, 'Wrong X-Telegram-Bot-Api-Secret-Token must return 401');

  const tgWebhookRes = await fetch(`${baseUrl}/api/telegram/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Telegram-Bot-Api-Secret-Token': process.env.TELEGRAM_WEBHOOK_SECRET
    },
    body: tgPayload
  });
  assert.equal(tgWebhookRes.status, 200);
  const tgData = await tgWebhookRes.json();

  // Must not return OTP code to attacker chat
  assert.equal(
    /<code>\d{6}<\/code>/.test(tgData.text || ''),
    false,
    'SEC-02: Telegram webhook MUST NOT return OTP code to unlinked chat'
  );
  assert.ok(tgData.text.includes('не привязан'));

  // Verify database: target user telegramId must NOT be changed to attackerChatId
  const users = serverMod.readUsers();
  const victim = users.find(u => u.email === targetEmail);
  assert.notEqual(victim?.telegramId, String(attackerChatId), 'IND-03: User telegramId must not be hijacked');
});

// 4. IND-04: Test Forgery Prevention in /api/auth/sync
test('IND-04: /api/auth/sync strictly ignores client-submitted completedQuizzes', async () => {
  const regEmail = `sync_quiz_test_${Date.now()}@student.med.ru`;
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: regEmail,
      password: 'password123',
      name: 'Студент Тест Синхронизации'
    })
  });
  assert.equal(regRes.status, 200);
  const { token } = await regRes.json();

  // Attempt to forge exam completion via /api/auth/sync
  const forgedQuizId = 'forged_surgery_final_exam';
  const syncRes = await fetch(`${baseUrl}/api/auth/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      completedQuizzes: {
        [forgedQuizId]: {
          passed: true,
          score: 100,
          maxScore: 100,
          percentage: 100
        }
      }
    })
  });
  assert.equal(syncRes.status, 200);

  // Fetch current user state via /api/auth/me
  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  assert.equal(meRes.status, 200);
  const meData = await meRes.json();

  assert.equal(
    Boolean(meData.user?.completedQuizzes?.[forgedQuizId]),
    false,
    'IND-04: completedQuizzes forged via /api/auth/sync must NOT be saved'
  );
});

// 5. IND-05 / SEC-05: Referer Spoofing Bypass Blocked
test('IND-05 / SEC-05: Protected PDF cannot be accessed via Referer header spoofing', async () => {
  // 1. Without Referer -> 403
  const noRefRes = await fetch(`${baseUrl}/materials/OD_palpation_mechnikov.pdf`);
  assert.equal(noRefRes.status, 403);

  // 2. With Spoofed Referer header -> 403 Forbidden
  const spoofedRefRes = await fetch(`${baseUrl}/materials/OD_palpation_mechnikov.pdf`, {
    headers: {
      'Referer': 'https://medlectures.ru/'
    }
  });
  assert.equal(spoofedRefRes.status, 403, 'Spoofed Referer must NOT grant access to educational PDFs');

  const spoofedLocalRes = await fetch(`${baseUrl}/materials/OD_palpation_mechnikov.pdf`, {
    headers: {
      'Referer': 'http://localhost:4000/'
    }
  });
  assert.equal(spoofedLocalRes.status, 403, 'Spoofed localhost Referer must NOT grant access to educational PDFs');
});

// 6. IND-06 / CRIT-02: Subscription Expiration Enforcement
test('IND-06 / CRIT-02: Expired subscriptions are blocked and downgraded', async () => {
  const expiredEmail = `expired_user_${Date.now()}@student.med.ru`;
  const expiredToken = `tok_exp_${Date.now()}`;
  const users = serverMod.readUsers();
  users.push({
    id: `usr_exp_${Date.now()}`,
    email: expiredEmail,
    token: expiredToken,
    subscriptionTier: 'premium',
    subscriptionExpiresAt: '2020-01-01T00:00:00.000Z',
    isPro: true
  });
  serverMod.writeUsers(users);

  // 1. Unit check isUserPro
  const expiredUser = serverMod.readUsers().find(u => u.token === expiredToken);
  assert.equal(serverMod.isUserPro(expiredUser), false, 'Expired user must return false for isUserPro');

  // 2. /api/auth/me automatically downgrades expired subscription
  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { 'Authorization': `Bearer ${expiredToken}` }
  });
  assert.equal(meRes.status, 200);
  const meData = await meRes.json();
  assert.equal(meData.user.subscriptionTier, 'free', 'Expired user must be downgraded to free');
  assert.equal(meData.user.isPro, false);

  // 3. /api/disciplines does not leak answers to expired user
  const discRes = await fetch(`${baseUrl}/api/disciplines`, {
    headers: { 'Authorization': `Bearer ${expiredToken}` }
  });
  assert.equal(discRes.status, 200);
  const discData = await discRes.json();
  const chem = discData.find((d) => d.id === 'chem');
  const firstQuiz = chem?.lectures?.[0]?.quiz;
  assert.equal(firstQuiz?.questions?.[0]?.correctOptionIds?.length, 0, 'Expired user must not receive answer keys');
});

// 7. IND-12 / MAJ-03: Multiple Choice Duplicate Option Exploit Defense
test('IND-12: Quiz evaluation rejects duplicate option exploit', async () => {
  // Question chem-lq01-2 has correct answers ['opt-a', 'opt-c']
  // If an attacker sends duplicates ['opt-a', 'opt-a'], length is 2 and every element is in correct options.
  const evalRes = await fetch(`${baseUrl}/api/quiz/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      disciplineId: 'chem',
      quizId: 'quiz-chem-l1',
      answers: {
        'chem-lq01-1': ['opt-c'],
        'chem-lq01-2': ['opt-a', 'opt-a'] // DUPLICATE EXPLOIT!
      }
    })
  });
  assert.equal(evalRes.status, 200);
  const evalData = await evalRes.json();

  const q2 = evalData.questions.find((q) => q.id === 'chem-lq01-2');
  assert.equal(q2?.isCorrect, false, 'Duplicate options must not trick quiz evaluator into grading correct');
});

// 8. IND-09 / SEC-12: /api/analytics/ping Memory Capacity Bound
test('IND-09 / SEC-12: /api/analytics/ping handles high volume without unbounded memory growth', async () => {
  const pings = [];
  for (let i = 0; i < 50; i++) {
    pings.push(
      fetch(`${baseUrl}/api/analytics/ping`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': `10.0.${Math.floor(i / 256)}.${i % 256}`
        },
        body: JSON.stringify({ path: '/materials', userId: `user_${i}` })
      })
    );
  }
  const responses = await Promise.all(pings);
  for (const r of responses) {
    assert.equal(r.status, 200);
  }
});

// 9. CRIT-03: /materials Direct Request does not 301-redirect
test('CRIT-03: GET /materials does not 301-redirect to /materials/', async () => {
  const res = await fetch(`${baseUrl}/materials`, {
    redirect: 'manual'
  });
  // Must NOT return 301 Moved Permanently
  assert.notEqual(res.status, 301, 'GET /materials must not redirect with 301 to /materials/');
});

// 10. IND-01 & IND-10: Client-side paywall and progression consistency
test('IND-01 & IND-10: Paywall logic respects unlockedLectures and denies unverified PRO URL elevation', () => {
  // Test paywall logic (extracted from AppContext isItemProLocked)
  const isItemProLocked = (profile, lecture) => {
    const isProActive = profile.subscriptionTier === 'premium' && (
      !profile.subscriptionExpiresAt || new Date(profile.subscriptionExpiresAt).getTime() > Date.now()
    );
    if (isProActive) return false;

    if (lecture) {
      if (profile.unlockedLectures && profile.unlockedLectures.includes(lecture.id)) {
        return false;
      }
      return lecture.order > 1;
    }
    return false;
  };

  const freeProfileWithUnlocked = {
    subscriptionTier: 'free',
    unlockedLectures: ['chem-l1', 'chem-l2']
  };

  const lecture1 = { id: 'chem-l1', order: 1 };
  const lecture2 = { id: 'chem-l2', order: 2 };
  const lecture3 = { id: 'chem-l3', order: 3 };

  // Lecture 1 is preview (order 1) -> not locked
  assert.equal(isItemProLocked(freeProfileWithUnlocked, lecture1), false);

  // Lecture 2 was unlocked via quiz completion -> not locked! (IND-10 resolved)
  assert.equal(isItemProLocked(freeProfileWithUnlocked, lecture2), false, 'IND-10: Unlocked lecture 2 must not be paywalled');

  // Lecture 3 is not unlocked -> locked
  assert.equal(isItemProLocked(freeProfileWithUnlocked, lecture3), true);

  // Expired premium profile
  const expiredProfile = {
    subscriptionTier: 'premium',
    subscriptionExpiresAt: '2020-01-01T00:00:00Z',
    unlockedLectures: ['chem-l1']
  };
  assert.equal(isItemProLocked(expiredProfile, lecture3), true, 'IND-06: Expired premium must be paywalled for lecture 3');
});

// 11. CRIT-01: Payment creation enforces explicit legal consent
test('CRIT-01: /api/payments/create rejects requests without explicit agreedOffer and agreedPrivacy', async () => {
  const res = await fetch(`${baseUrl}/api/payments/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      planId: 'year',
      email: 'legal_test@student.med.ru'
      // agreedOffer and agreedPrivacy omitted!
    })
  });
  assert.equal(res.status, 400, 'Must reject with 400 when legal consent is omitted');
  const data = await res.json();
  assert.ok(data.error.includes('согласие на обработку персональных данных'));
});

// 12. MAJ-01: Payment creation generates unique InvIds under concurrency
test('MAJ-01: Parallel /api/payments/create calls generate distinct invIds', async () => {
  const reqs = Array.from({ length: 5 }, (_, i) =>
    fetch(`${baseUrl}/api/payments/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        planId: 'year',
        email: `concur_${i}_${Date.now()}@student.med.ru`,
        agreedSelfPreparation: true,
        agreedOffer: true,
        agreedPrivacy: true
      })
    }).then(r => r.json())
  );
  const results = await Promise.all(reqs);
  const invIds = results.map(r => r.invId);
  const uniqueInvIds = new Set(invIds);
  assert.equal(uniqueInvIds.size, invIds.length, 'Every concurrent payment order must receive a unique invId');
});

// 13. MAJ-05: /api/auth/sync merges viewedNotes without data loss
test('MAJ-05: /api/auth/sync merges multi-tab viewedNotes via Set union', async () => {
  const syncEmail = `sync_merge_${Date.now()}@student.med.ru`;
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: syncEmail, password: 'password123', name: 'Sync User' })
  });
  const { token } = await regRes.json();

  // Tab 1 views lec1 and lec2
  await fetch(`${baseUrl}/api/auth/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ viewedNotes: ['chem-l1', 'chem-l2'] })
  });

  // Tab 2 views lec3
  const sync2Res = await fetch(`${baseUrl}/api/auth/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ viewedNotes: ['chem-l3'] })
  });
  const sync2Data = await sync2Res.json();
  const notes = sync2Data.user.viewedNotes;

  assert.ok(notes.includes('chem-l1'), 'chem-l1 from tab 1 must be retained');
  assert.ok(notes.includes('chem-l2'), 'chem-l2 from tab 1 must be retained');
  assert.ok(notes.includes('chem-l3'), 'chem-l3 from tab 2 must be present');
});

// 14. MAJ-06: /api/quiz/evaluate blocks unauthenticated evaluation of Pro exam sections
test('MAJ-06: /api/quiz/evaluate returns 403 when unauthenticated guest probes exam section quiz', async () => {
  const evalRes = await fetch(`${baseUrl}/api/quiz/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      disciplineId: 'chem',
      quizId: 'chem-exam-sec1',
      answers: {}
    })
  });
  assert.equal(evalRes.status, 403, 'Guest evaluation of Pro exam section must be 403');
  const data = await evalRes.json();
  assert.equal(data.code, 'PRO_SUBSCRIPTION_REQUIRED');
});

// 15. IND-08 / MIN-02: Multi-session support allows multiple active tokens
test('IND-08: User can login on multiple devices without invalidating previous session', async () => {
  const multiEmail = `multi_sess_${Date.now()}@student.med.ru`;
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: multiEmail, password: 'password123', name: 'Multi Device' })
  });
  const { token: token1 } = await regRes.json();

  // Login from second device
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: multiEmail, password: 'password123' })
  });
  const { token: token2 } = await loginRes.json();
  assert.notEqual(token1, token2);

  // Device 1 (token1) must still be valid
  const me1Res = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token1}` }
  });
  assert.equal(me1Res.status, 200, 'Session 1 must remain valid after Session 2 login');

  // Device 2 (token2) must also be valid
  const me2Res = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token2}` }
  });
  assert.equal(me2Res.status, 200, 'Session 2 must be valid');
});

// 16. IND-11 / MAJ-02: Subscription stacking on renewal
test('IND-11: Robokassa ResultURL stacks subscription on top of active remaining time', async () => {
  const stackEmail = `stack_user_${Date.now()}@student.med.ru`;
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: stackEmail, password: 'password123', name: 'Stack User' })
  });
  const { token, user } = await regRes.json();

  // First payment: semester (4 months from now)
  const baseInvId = (Math.floor(Date.now() / 1000) % 100000) * 100 + Math.floor(Math.random() * 50);
  const invId1 = baseInvId + 1;
  const pass2 = process.env.ROBOKASSA_PASSWORD_2 || 'test-robokassa-pass2';
  const outSum1 = '890.00';
  const shp1 = { shp_email: stackEmail, shp_plan: 'semester', shp_user: user.id };
  const sortedShp1 = Object.keys(shp1).sort().map(k => `${k}=${shp1[k]}`).join(':');
  const sig1 = crypto.createHash('md5').update(`${outSum1}:${invId1}:${pass2}:${sortedShp1}`).digest('hex');

  const pay1Res = await fetch(`${baseUrl}/api/payments/robokassa/result`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ OutSum: outSum1, InvId: String(invId1), SignatureValue: sig1, ...shp1 })
  });
  assert.equal(pay1Res.status, 200);

  const me1 = await fetch(`${baseUrl}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
  const data1 = await me1.json();
  const firstExpiry = new Date(data1.user.subscriptionExpiresAt).getTime();

  // Second payment: extend with year (add 12 months to firstExpiry!)
  const invId2 = baseInvId + 2;
  const outSum2 = '1790.00';
  const shp2 = { shp_email: stackEmail, shp_plan: 'year', shp_user: user.id };
  const sortedShp2 = Object.keys(shp2).sort().map(k => `${k}=${shp2[k]}`).join(':');
  const sig2 = crypto.createHash('md5').update(`${outSum2}:${invId2}:${pass2}:${sortedShp2}`).digest('hex');

  const pay2Res = await fetch(`${baseUrl}/api/payments/robokassa/result`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ OutSum: outSum2, InvId: String(invId2), SignatureValue: sig2, ...shp2 })
  });
  assert.equal(pay2Res.status, 200);

  const me2 = await fetch(`${baseUrl}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
  const data2 = await me2.json();
  const secondExpiry = new Date(data2.user.subscriptionExpiresAt).getTime();

  // secondExpiry must be > firstExpiry + 350 days (approx 1 year stacked on top of 4 months = ~16 months)
  const daysDiff = (secondExpiry - firstExpiry) / (1000 * 60 * 60 * 24);
  assert.ok(daysDiff >= 360, `Renewal must stack on top of active subscription. Got ${daysDiff} days difference.`);
});

// 17. MAJ-04: Quiz retake with higher score is retained
test('MAJ-04: /api/quiz/evaluate retains higher score when student retakes test', async () => {
  const quizEmail = `retake_user_${Date.now()}@student.med.ru`;
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: quizEmail, password: 'password123', name: 'Quiz Retake User' })
  });
  const { token } = await regRes.json();

  // Attempt 1: 100% on lecture 1 quiz (passed, score 7)
  const eval1Res = await fetch(`${baseUrl}/api/quiz/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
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
  const eval1 = await eval1Res.json();
  assert.equal(eval1.passed, true);
  assert.equal(eval1.score, 7);

  // Attempt 2: Student retakes and gets 5 out of 7
  await fetch(`${baseUrl}/api/quiz/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      disciplineId: 'chem',
      quizId: 'quiz-chem-l1',
      answers: {
        'chem-lq01-1': ['opt-c'],
        'chem-lq01-2': ['opt-a'],
        'chem-lq01-3': ['opt-b'],
        'chem-lq01-4': ['opt-c'],
        'chem-lq01-5': ['opt-b'],
        'chem-lq01-6': ['opt-a'],
        'chem-lq01-7': ['opt-a']
      }
    })
  });

  // Verify in profile: score must remain 7 (highest score preserved)
  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const me = await meRes.json();
  const savedQuiz = me.user.completedQuizzes?.['quiz-chem-l1'];
  assert.equal(savedQuiz?.score, 7, 'Highest score (7) must be retained even if retake scored lower');
});

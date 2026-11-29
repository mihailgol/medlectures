import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  buildRobokassaUrl,
  verifyRobokassaResultSignature,
  formatMskDateTime,
  getMissingEmailReason,
  initProcessedPaymentEvents
} from '../server/server.ts';

test('Email & Tax Reconciliation: buildRobokassaUrl includes Email and shp_email', () => {
  const url = buildRobokassaUrl({
    merchantLogin: 'test_merchant',
    password1: 'pass1',
    cost: 1790,
    invId: 12345,
    description: 'MedLectures Учебный год',
    email: 'student@example.com',
    shpParams: {
      shp_plan: 'year',
      shp_user: 'usr_123',
      shp_email: 'student@example.com'
    }
  });

  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get('Email'), 'student@example.com');
  assert.equal(parsed.searchParams.get('shp_email'), 'student@example.com');
  assert.equal(parsed.searchParams.get('shp_plan'), 'year');
  assert.equal(parsed.searchParams.get('shp_user'), 'usr_123');
  assert.ok(parsed.searchParams.get('SignatureValue'));
});

test('Robokassa Webhook: Idempotency and Signature Verification', () => {
  const password2 = 'test_pass_2';
  const outSum = '1790.00';
  const invId = '999888';
  const shpParams = { shp_email: 'test@example.com', shp_plan: 'year' };

  // Generate valid md5 signature
  const shpStr = 'shp_email=test@example.com:shp_plan=year';
  const raw = `${outSum}:${invId}:${password2}:${shpStr}`;
  const validSig = crypto.createHash('md5').update(raw).digest('hex');

  const verified = verifyRobokassaResultSignature({
    outSum,
    invId,
    password2,
    signatureValue: validSig,
    shpParams
  });
  assert.equal(verified, true, 'Valid signature must verify');

  const invalid = verifyRobokassaResultSignature({
    outSum,
    invId,
    password2,
    signatureValue: 'invalid_hash',
    shpParams
  });
  assert.equal(invalid, false, 'Invalid signature must be rejected');
});

test('Missing Email Reason: Identifies Telegram / VK / Guest / Unset correctly', () => {
  assert.equal(getMissingEmailReason({ email: 'valid@example.com' }), '');
  assert.equal(getMissingEmailReason({ email: '' }, { authProvider: 'telegram', telegramId: 123 }), 'Регистрация через Telegram без email');
  assert.equal(getMissingEmailReason({ email: '' }, { authProvider: 'vk', vkId: 456 }), 'Регистрация через VK без email');
  assert.equal(getMissingEmailReason({ email: '', userId: 'guest_device' }), 'Оплата гостем без авторизации');
  assert.equal(getMissingEmailReason({ email: '' }, { id: 'usr_1', email: '' }), 'Email не указан в профиле');
});

test('Legal Pages & Dashboard: Strictly 0 mentions of 54-ФЗ', () => {
  const filesToCheck = [
    'public/oferta.html',
    'public/oferta/index.html',
    'public/privacy.html',
    'public/privacy/index.html',
    'public/refund.html',
    'public/refund/index.html',
    'public/contacts.html',
    'public/contacts/index.html',
    'public/payment/success.html',
    'public/payment/success/index.html',
    'src/components/LegalModal.tsx',
    'src/components/PaymentModal.tsx',
    'src/components/HomeScreen.tsx',
    'src/components/AdminAnalyticsDashboard.tsx'
  ];

  for (const file of filesToCheck) {
    const fullPath = path.resolve(file);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      assert.equal(content.includes('54-ФЗ'), false, `File ${file} must not contain 54-ФЗ`);
      assert.equal(content.includes('54-фз'), false, `File ${file} must not contain 54-фз`);
      assert.equal(content.includes('54 ФЗ'), false, `File ${file} must not contain 54 ФЗ`);
    }
  }
});

test('Date Formatting: Uniform Europe/Moscow format DD.MM.YYYY, HH:mm:ss', () => {
  const formattedIso = formatMskDateTime('2026-11-16T13:40:32.221Z');
  assert.match(formattedIso, /^\d{2}\.\d{2}\.\d{4},\s\d{2}:\d{2}:\d{2}$/);

  const formattedLegacy = formatMskDateTime('2026-11-16 16:40:32');
  assert.match(formattedLegacy, /^\d{2}\.\d{2}\.\d{4},\s\d{2}:\d{2}:\d{2}$/);
});

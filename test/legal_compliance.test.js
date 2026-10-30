import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app } from '../server/server.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let server;
let baseUrl = '';

test.before(async () => {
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
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Legal Compliance: /oferta serves full semantic SSR/static HTML without JavaScript', async () => {
  const res = await fetch(`${baseUrl}/oferta`);
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.ok(text.includes('Публичная оферта на оказание образовательно-информационных услуг'));
  assert.ok(text.includes('29 октября 2026 года'));
  assert.ok(text.includes('Самозанятый Абасов Магамед Мамедалиевич'));
  assert.ok(text.includes('780535095202'));
  assert.ok(text.includes('support@medlectures.ru'));
  assert.ok(text.includes('+7 (921) 900-24-88'));
  // Ensure bank accounts and BIK are not publicly exposed
  assert.ok(!text.includes('40817810100075660994'));
  assert.ok(!text.includes('044525974'));
});

test('Legal Compliance: /privacy serves full 152-FZ policy with honest hosting localization', async () => {
  const res = await fetch(`${baseUrl}/privacy`);
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.ok(text.includes('152-ФЗ'));
  assert.ok(text.includes('Бегет'));
  assert.ok(text.includes('Санкт-Петербург'));
  assert.ok(text.includes('141.133.201.56'));
});

test('Legal Compliance: /refund serves complete refund rules and uniform payment methods', async () => {
  const res = await fetch(`${baseUrl}/refund`);
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.ok(text.includes('14 (четырнадцати) календарных дней'));
  assert.ok(text.includes('до 3 (трех) рабочих дней'));
  assert.ok(text.includes('от 1 до 5 рабочих дней'));
  assert.ok(text.includes('Система быстрых платежей (СБП)'));
  assert.ok(text.includes('Банковские карты РФ'));
  assert.ok(text.includes('T-Pay / SberPay'));
});

test('Legal Compliance: /contacts serves author, support hours, email and phone', async () => {
  const res = await fetch(`${baseUrl}/contacts`);
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.ok(text.includes('support@medlectures.ru'));
  assert.ok(text.includes('+7 (921) 900-24-88'));
  assert.ok(text.includes('10:00 до 20:00'));
});

test('Legal Compliance: Host redirect 301 from onrender.com to medlectures.ru', async () => {
  const res = await fetch(`${baseUrl}/some-path`, {
    headers: { 'X-Forwarded-Host': 'medlectures.onrender.com' },
    redirect: 'manual'
  });
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), 'https://medlectures.ru/some-path');
});

test('Legal Compliance: /api/payments/create validates consent and logs audit trail', async () => {
  const testEmail = `consent_audit_${Date.now()}@student.med.ru`;
  const res = await fetch(`${baseUrl}/api/payments/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      planId: 'year',
      paymentMethod: 'sbp',
      email: testEmail,
      agreedOffer: true,
      agreedPrivacy: true,
      offerVersion: '29.10.2026'
    })
  });

  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.success);

  // Check audit log file
  const consentsFile = path.join(__dirname, '..', 'server', 'data', 'consents.json');
  assert.ok(fs.existsSync(consentsFile));
  const raw = fs.readFileSync(consentsFile, 'utf-8');
  const consents = JSON.parse(raw);
  const found = consents.find(c => c.email === testEmail);
  assert.ok(found);
  assert.equal(found.agreedOffer, true);
  assert.equal(found.agreedPrivacy, true);
  assert.equal(found.offerVersion, '29.10.2026');
});

test('Legal Compliance: /api/payments/refund and /chargeback return 200 for aggregator pings', async () => {
  const refundRes = await fetch(`${baseUrl}/api/payments/refund`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'ping' })
  });
  assert.equal(refundRes.status, 200);
  const refundData = await refundRes.json();
  assert.equal(refundData.success, true);

  const chargebackRes = await fetch(`${baseUrl}/api/payments/chargeback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'ping' })
  });
  assert.equal(chargebackRes.status, 200);
  const chargebackData = await chargebackRes.json();
  assert.equal(chargebackData.success, true);
});

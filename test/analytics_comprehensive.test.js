import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

let tempRootDir = '';
let prevDataDir;
let prevAdminPwd;
let server;
let baseUrl = '';
let serverMod;

function seedComprehensiveFinanceFixture(dataDir) {
  const ops = [];
  // 11 confirmed semester (890 each = 9,790, comm 34.71 each = 381.81)
  for (let i = 1; i <= 11; i++) {
    ops.push({
      id: i === 1 ? 'op_794836065' : `op_comp_sem_${i}`,
      invId: String(794836060 + i),
      planId: 'semester',
      planTitle: 'Семестр',
      email: i <= 7 ? `sem_${i}@med.edu.ru` : '',
      userId: `usr_comp_${i}`,
      amount: 890,
      commission: 34.71,
      netAmount: 855.29,
      paymentMethod: 'SBP',
      status: 'confirmed',
      hasReceipt: i <= 6,
      date: '2026-11-16T12:00:00.000Z'
    });
  }
  // 1 confirmed year (1,790, comm 73.39) + 1 refunded year (1,790)
  ops.push({
    id: 'op_comp_yr_1',
    invId: '794836091',
    planId: 'year',
    planTitle: 'Учебный год',
    email: 'yr_1@med.edu.ru',
    userId: 'usr_comp_12',
    amount: 1790,
    commission: 73.39,
    netAmount: 1716.61,
    paymentMethod: 'SberPay',
    status: 'confirmed',
    hasReceipt: true,
    date: '2026-11-16T13:00:00.000Z'
  });
  ops.push({
    id: 'op_comp_yr_ref',
    invId: '794836092',
    planId: 'year',
    planTitle: 'Учебный год',
    email: 'yr_ref@med.edu.ru',
    userId: 'usr_comp_13',
    amount: 1790,
    commission: 0,
    netAmount: 0,
    paymentMethod: 'BankCard',
    status: 'refunded',
    refund: { amount: 1790, date: '2026-11-17T10:00:00.000Z', reason: 'Возврат' },
    hasReceipt: false,
    date: '2026-11-16T14:00:00.000Z'
  });
  // 3 confirmed lifetime (2,990 each = 8,970, comm 128.76 + 128.77 + 128.77 = 386.30)
  // Total comm = 381.81 + 73.39 + 386.30 = 841.50; Total gross = 9790 + 1790 + 8970 = 20550; net = 19708.50
  const lifeComms = [128.76, 128.77, 128.77];
  for (let i = 1; i <= 3; i++) {
    ops.push({
      id: `op_comp_life_${i}`,
      invId: String(794836100 + i),
      planId: 'lifetime',
      planTitle: 'Бессрочный доступ',
      email: `life_${i}@med.edu.ru`,
      userId: `usr_comp_${13 + i}`,
      amount: 2990,
      commission: lifeComms[i - 1],
      netAmount: Math.round((2990 - lifeComms[i - 1]) * 100) / 100,
      paymentMethod: 'T-Pay',
      status: 'confirmed',
      hasReceipt: i <= 2,
      date: '2026-11-17T12:00:00.000Z'
    });
  }
  // Marked receipts total = 6 * 890 (5340) + 1790 + 2 * 2990 (5980) = 13110 (missing receipts = 9 total confirmed: wait -> 15 confirmed: 6+1+2 = 9 marked, 6 missing!)

  const finance = {
    operations: ops,
    expenses: [],
    balance: {
      current: 3728.68,
      payouts: [{ id: 'pay_1', amount: 15979.82, date: '2026-11-17T18:00:00.000Z' }]
    },
    taxSettings: { taxRate: 0.04, taxBaseMode: 'gross', taxBonusActive: false },
    myTaxInputAmount: null
  };

  fs.writeFileSync(path.join(dataDir, 'finance.json'), JSON.stringify(finance, null, 2), 'utf8');
  fs.writeFileSync(path.join(dataDir, 'users.json'), '[]', 'utf8');
  fs.writeFileSync(path.join(dataDir, 'consents.json'), '[]', 'utf8');
  fs.writeFileSync(path.join(dataDir, 'database.json'), '[]', 'utf8');
  fs.writeFileSync(path.join(dataDir, 'analytics_snapshots.json'), '[]', 'utf8');
  fs.writeFileSync(path.join(dataDir, 'audit_log.json'), '[]', 'utf8');
  fs.writeFileSync(path.join(dataDir, 'settings.json'), '{"allowDownloads":false,"watermarkEnabled":true}', 'utf8');
}

test.before(async () => {
  prevDataDir = process.env.MEDLECTURES_DATA_DIR;
  prevAdminPwd = process.env.ADMIN_PASSWORD;

  tempRootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medlectures-comp-analytics-'));
  seedComprehensiveFinanceFixture(tempRootDir);
  process.env.MEDLECTURES_DATA_DIR = tempRootDir;
  if (!process.env.ADMIN_PASSWORD) {
    process.env.ADMIN_PASSWORD = 'medlectures_comp_test_admin_2026';
  }

  serverMod = await import('../server/server.ts');

  await new Promise((resolve) => {
    server = http.createServer(serverMod.app);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
    await new Promise((resolve) => {
      server.close(() => resolve());
      setTimeout(resolve, 300).unref();
    });
  }
  if (prevDataDir === undefined) delete process.env.MEDLECTURES_DATA_DIR;
  else process.env.MEDLECTURES_DATA_DIR = prevDataDir;
  if (prevAdminPwd === undefined) delete process.env.ADMIN_PASSWORD;
  else process.env.ADMIN_PASSWORD = prevAdminPwd;
  if (tempRootDir) {
    fs.rmSync(tempRootDir, { recursive: true, force: true });
  }
});

test('Financial Ledger & Robokassa Verification (15-17.11 Control Figures)', async () => {
  const data = serverMod.getAnalyticsData({
    period: 'custom',
    dateFrom: '2026-11-15',
    dateTo: '2026-11-17'
  });

  assert.ok(data, 'Analytics data must exist');
  assert.equal(data.timezone, 'Europe/Moscow', 'Must calculate in Europe/Moscow');

  const { finance } = data;
  assert.ok(finance, 'Finance block must exist');

  // Control Figures
  assert.equal(finance.paymentsCount, 15, 'Confirmed payments count must be exactly 15');
  assert.equal(finance.grossRevenue, 20550, 'Gross revenue must be 20,550 ₽');
  assert.equal(finance.commissionRobokassa, 841.50, 'Robokassa commission must be exactly 841.50 ₽');
  assert.equal(finance.netBalance, 19708.50, 'Net balance must be exactly 19,708.50 ₽');

  // Tariffs Breakdown
  const sem = finance.tariffBreakdown.find((t) => t.id === 'semester');
  const yr = finance.tariffBreakdown.find((t) => t.id === 'year');
  const life = finance.tariffBreakdown.find((t) => t.id === 'lifetime');

  assert.equal(sem?.netCount, 11, 'Semester must have 11 purchases');
  assert.equal(sem?.netRevenue, 9790, 'Semester revenue must be 9,790 ₽');

  assert.equal(yr?.netCount, 1, 'Year must have 1 net purchase (after 1 refund)');
  assert.equal(yr?.refunds, 1, 'Year must record 1 refund');
  assert.equal(yr?.refundsSum, 1790, 'Year refund amount must be 1,790 ₽');
  assert.equal(yr?.netRevenue, 1790, 'Year net revenue must be 1,790 ₽');

  assert.equal(life?.netCount, 3, 'Lifetime must have 3 purchases');
  assert.equal(life?.netRevenue, 8970, 'Lifetime revenue must be 8,970 ₽');

  // Reconciliation Check
  assert.equal(finance.reconciliation.manuallyMarkedTotal, 13110);
  assert.equal(finance.reconciliation.missingReceiptsCount, 6, 'Must show 6 missing receipts');
  assert.equal(finance.reconciliation.myTaxInputAmount, null);
  assert.equal(finance.reconciliation.discrepancyAmount, null);

  // Refund Check
  assert.equal(finance.refundsCount, 1, 'Refunds count must be 1');
  assert.equal(finance.refundsSum, 1790, 'Refund sum must be 1,790 ₽');

  // Robokassa Balance (netBalance 19708.50 - payouts 15979.82 = 3728.68)
  assert.equal(finance.currentRobokassaBalance, 3728.68, 'Current balance must match 3,728.68 ₽');

  // Missing Email Warnings (4 payments)
  assert.equal(finance.reconciliation.missingEmailCount, 4, 'Must flag 4 payments without email');
});

test('Admin API: Update receipt and expense endpoints', async () => {
  const adminPass = (process.env.ADMIN_PASSWORD || '').trim();
  assert.ok(adminPass, 'ADMIN_PASSWORD must be set');
  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: adminPass })
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();

  // Test updating receipt status with valid receiptNumber format
  const receiptRes = await fetch(`${baseUrl}/api/admin/finance/receipt`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      opId: 'op_794836065',
      hasReceipt: true,
      receiptNumber: 'robo_test_999'
    })
  });
  assert.equal(receiptRes.status, 200);
  const receiptData = await receiptRes.json();
  assert.equal(receiptData.operation.hasReceipt, true);
  assert.equal(receiptData.operation.receiptNumber, 'robo_test_999');

  // Invalid receipt format must be rejected (400)
  const badReceiptRes = await fetch(`${baseUrl}/api/admin/finance/receipt`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      opId: 'op_794836065',
      hasReceipt: true,
      receiptNumber: 'bad!'
    })
  });
  assert.equal(badReceiptRes.status, 400);

  // Reset back
  await fetch(`${baseUrl}/api/admin/finance/receipt`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      opId: 'op_794836065',
      hasReceipt: false,
      receiptNumber: ''
    })
  });

  // Test adding expense
  const expRes = await fetch(`${baseUrl}/api/admin/finance/expense`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      category: 'Реклама',
      title: 'Пост в Telegram канале СЗГМУ',
      amount: 1500
    })
  });
  assert.equal(expRes.status, 200);
  const expData = await expRes.json();
  assert.ok(expData.expense.id);

  // Delete test expense
  const delRes = await fetch(`${baseUrl}/api/admin/finance/expense/${expData.expense.id}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  assert.equal(delRes.status, 200);
});

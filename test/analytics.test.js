import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { app, getAnalyticsData } from '../server/server.ts';

test('Analytics API: Protected endpoint, ping, and aggregation engine', async (t) => {
  const adminPassword = (process.env.ADMIN_PASSWORD || '').trim();
  assert.ok(adminPassword, 'ADMIN_PASSWORD must be configured for admin login tests');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(async () => {
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
    await new Promise((resolve) => {
      server.close(resolve);
      setTimeout(resolve, 300).unref();
    });
  });

  // 1. Unauthenticated request to /api/admin/analytics must be 401
  const unauthRes = await fetch(`${baseUrl}/api/admin/analytics`);
  assert.equal(unauthRes.status, 401, 'Unauthenticated access to analytics must be rejected');

  // 2. Invalid bearer token must be 403
  const forbiddenRes = await fetch(`${baseUrl}/api/admin/analytics`, {
    headers: { Authorization: 'Bearer invalid_tok_123' }
  });
  assert.equal(forbiddenRes.status, 403, 'Invalid token must be rejected with 403');

  // 3. Admin login to obtain valid token
  const adminLoginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: adminPassword })
  });
  assert.equal(adminLoginRes.status, 200, 'Admin login must succeed');
  const loginData = await adminLoginRes.json();
  assert.ok(loginData.token, 'Must return admin session token');

  // 4. Authenticated access to /api/admin/analytics
  const analyticsRes = await fetch(`${baseUrl}/api/admin/analytics`, {
    headers: { Authorization: `Bearer ${loginData.token}` }
  });
  assert.equal(analyticsRes.status, 200, 'Admin must receive 200 OK');
  const analytics = await analyticsRes.json();

  assert.equal(analytics.success, true);
  assert.ok(analytics.kpis, 'Must include KPI metrics');
  assert.ok(typeof analytics.kpis.usersToday === 'number', 'KPI usersToday must be number');
  assert.ok(typeof analytics.kpis.usersThisHour === 'number', 'KPI usersThisHour must be number');
  assert.ok(typeof analytics.kpis.proSubscribers === 'number', 'KPI proSubscribers must be number');
  assert.ok(typeof analytics.kpis.totalRevenue === 'number', 'KPI totalRevenue must be number');
  assert.ok(Array.isArray(analytics.hourly), 'Hourly data must be array');
  assert.equal(analytics.hourly.length, 24, 'Hourly data must cover 24 hours');
  assert.ok(Array.isArray(analytics.daily), 'Daily data must be array');
  assert.ok(Array.isArray(analytics.subscriptionTiers), 'Subscription tiers must be array');
  assert.ok(Array.isArray(analytics.recentTransactions), 'Recent transactions must be array');
  assert.ok(analytics.devices, 'Devices breakdown must exist');

  // 5. Visitor ping endpoint
  const pingRes = await fetch(`${baseUrl}/api/analytics/ping`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'
    },
    body: JSON.stringify({ path: '/anatomy', userId: 'test_user_ping' })
  });
  assert.equal(pingRes.status, 200);
  const pingData = await pingRes.json();
  assert.equal(pingData.ok, true);

  // 6. Direct engine unit verification
  const engineData = getAnalyticsData();
  assert.ok(engineData.kpis.totalUsers >= 0);
  assert.ok(engineData.onlineNow >= 1);
});

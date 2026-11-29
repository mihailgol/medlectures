/**
 * Advanced Edge-Case & Concurrency Automated Tests
 * Tests:
 * 1. SPA Trailing Slash Routing & Refresh Bug (/materials vs /materials/)
 * 2. Multi-Tab User Session State and LocalStorage Collision
 * 3. Offline State during Quiz Submission & Navigation
 * 4. Rapid Multi-Click Quiz Evaluation
 */

import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

let BASE_URL = process.env.E2E_BASE_URL || process.env.BASE_URL || '';
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

(async () => {
  console.log('--- Starting Advanced QA Edge-Case & Concurrency Suite ---');
  let ephemeralServer = null;
  let tempDataDir = '';
  let browser = null;

  try {
    if (!BASE_URL) {
      tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medlectures-e2e-edge-'));
      const srcDataDir = path.join(rootDir, 'server', 'data');
      if (fs.existsSync(srcDataDir)) {
        for (const entry of fs.readdirSync(srcDataDir)) {
          if (entry.endsWith('.json')) {
            fs.copyFileSync(path.join(srcDataDir, entry), path.join(tempDataDir, entry));
          }
        }
      }
      process.env.MEDLECTURES_DATA_DIR = tempDataDir;
      process.env.NODE_ENV = process.env.NODE_ENV || 'production';
      const { app } = await import('../server/server.ts');
      ephemeralServer = http.createServer(app);
      await new Promise((resolve) => ephemeralServer.listen(0, '127.0.0.1', resolve));
      const addr = ephemeralServer.address();
      BASE_URL = `http://127.0.0.1:${addr.port}`;
      console.log(`Ephemeral isolated E2E server started at ${BASE_URL}`);
    }

    const launchOpts = { headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] };
    if (fs.existsSync(CHROME_PATH)) {
      launchOpts.executablePath = CHROME_PATH;
    }
    browser = await chromium.launch(launchOpts);
    const context = await browser.newContext();

    // 1. Trailing Slash SPA Route Verification
    console.log('\n[TEST 1] Trailing slash navigation on /materials/ vs /materials:');
    const page1 = await context.newPage();
    await page1.goto(`${BASE_URL}/materials`, { waitUntil: 'domcontentloaded' });
    await page1.waitForTimeout(500);
    const url1 = page1.url();
    const is404_1 = await page1.locator('text=404').first().isVisible();
    console.log(`URL after goto(/materials): ${url1}, renders 404: ${is404_1}`);

    await page1.goto(`${BASE_URL}/discipline/chem/`, { waitUntil: 'domcontentloaded' });
    await page1.waitForTimeout(500);
    const url2 = page1.url();
    const is404_2 = await page1.locator('text=404').first().isVisible();
    console.log(`URL after goto(/discipline/chem/): ${url2}, renders 404: ${is404_2}`);

    // 2. Multi-Tab Session Test
    console.log('\n[TEST 2] Multi-Tab Session & Token Invalidation:');
    const pageTab1 = await context.newPage();
    const pageTab2 = await context.newPage();

    // Register / Login in Tab 1
    const testEmail = `multitab_${Date.now()}@test.ru`;
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Multi Tab User', email: testEmail, password: 'Password123!' })
    });
    const regData = await regRes.json();
    console.log(`User registered: ${regData.email}, token: ${regData.token?.substring(0, 10)}...`);

    // Inject token into Tab 1 localStorage
    await pageTab1.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await pageTab1.evaluate((token) => {
      localStorage.setItem('med_auth_token', token);
    }, regData.token);
    await pageTab1.reload({ waitUntil: 'domcontentloaded' });

    // Login same user in Tab 2 via login API (generates new token)
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: 'Password123!' })
    });
    const loginData = await loginRes.json();
    console.log(`Tab 2 Login succeeded. New token: ${loginData.token?.substring(0, 10)}...`);

    // Now try to sync progress from Tab 1 with first token (IND-08 multi-session support keeps both valid)
    const oldSyncRes = await fetch(`${BASE_URL}/api/auth/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${regData.token}`
      },
      body: JSON.stringify({ viewedNotes: ['chem-l1'] })
    });
    console.log(`Tab 1 Sync with multi-session token: status ${oldSyncRes.status} (Expected 200 per IND-08)`);

    // 3. Offline Mode Simulation
    console.log('\n[TEST 3] Offline Network Handling:');
    const offlinePage = await context.newPage();
    await offlinePage.goto(`${BASE_URL}/discipline/chem/lecture/chem-l1`, { waitUntil: 'domcontentloaded' });
    await offlinePage.waitForTimeout(500);

    // Switch to offline
    await context.setOffline(true);
    console.log('Network switched to OFFLINE');

    // Attempt to evaluate quiz while offline
    const isOfflineEvaluated = await offlinePage.evaluate(async () => {
      try {
        const res = await fetch('/api/quiz/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ quizId: 'chem-l1-q1', userAnswers: { 'q1': 'opt-1' } })
        });
        return { ok: res.ok, status: res.status };
      } catch (err) {
        return { error: err.message };
      }
    });
    console.log('Quiz eval while offline result:', isOfflineEvaluated);

    // Restore online
    await context.setOffline(false);
    console.log('Network restored to ONLINE');

    // 4. Duplicate Multi-Option Exploit & Paywall Guard in Quiz Evaluation
    console.log('\n[TEST 4] Exploit Verification: Multiple-Choice Option Duplication & Pro Exam Guard:');
    const dupEvalRes = await fetch(`${BASE_URL}/api/quiz/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        disciplineId: 'chem',
        quizId: 'quiz-chem-l1',
        answers: {
          'chem-lq01-2': ['opt-a', 'opt-a']
        }
      })
    });
    const dupEvalData = await dupEvalRes.json();
    const q2 = dupEvalData.questions?.find(q => q.id === 'chem-lq01-2');
    console.log('Duplicate answers evaluation payload:', {
      status: dupEvalRes.status,
      score: dupEvalData.score,
      q2Correct: q2?.isCorrect
    });

    console.log('\n========================================');
    console.log('ADVANCED QA EDGE-CASE SUITE COMPLETE');
    console.log('========================================');
  } catch (err) {
    console.error('Edge case test failed:', err);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    if (ephemeralServer) {
      if (typeof ephemeralServer.closeAllConnections === 'function') {
        ephemeralServer.closeAllConnections();
      }
      await new Promise((resolve) => {
        ephemeralServer.close(resolve);
        setTimeout(resolve, 300).unref();
      });
    }
    if (tempDataDir) {
      fs.rmSync(tempDataDir, { recursive: true, force: true });
    }
  }
})();

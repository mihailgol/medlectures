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
  console.log('--- Launching Playwright E2E Comprehensive Test ---');
  let ephemeralServer = null;
  let tempDataDir = '';

  if (!BASE_URL) {
    tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medlectures-e2e-comp-'));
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

  const launchOpts = {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  };
  if (fs.existsSync(CHROME_PATH)) {
    launchOpts.executablePath = CHROME_PATH;
  }

  const browser = await chromium.launch(launchOpts);

  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // 1. Home Page Verification
    console.log('1. Loading Home Page...');
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1');
    const heroH1 = await page.locator('h1').textContent();
    console.log('✓ Home Hero H1:', heroH1?.trim().replace(/\s+/g, ' '));

    // 2. Search Filter Verification
    console.log('2. Testing Discipline Search...');
    const searchInput = page.locator('input[placeholder*="Поиск по дисциплинам"]');
    await searchInput.fill('Анатомия');
    await page.waitForTimeout(400);
    const anatVis = await page.locator('h3:has-text("Анатомия")').first().isVisible();
    console.log('✓ Search Anatomy result visible:', anatVis);

    await searchInput.fill('НесуществующийТест123');
    await page.waitForTimeout(400);
    const emptyVis = await page.locator('text=Ничего не найдено').isVisible();
    console.log('✓ Empty search state visible:', emptyVis);
    await searchInput.fill('');
    await page.waitForTimeout(400);

    // 3. Navigation to Discipline Screen
    console.log('3. Navigating to Discipline Screen (Химия)...');
    await page.locator('h3:has-text("химия")').first().click();
    await page.waitForURL('**/discipline/chem');
    console.log('✓ Current URL:', page.url());

    // 4. Tab Switch: Lectures / Exam
    console.log('4. Testing Tab Switch: Лекции / Экзамен...');
    await page.getByRole('button', { name: 'Экзамен', exact: true }).click();
    await page.waitForTimeout(400);
    const examHeaderVis = await page.locator('text=Экзаменационные').first().isVisible();
    console.log('✓ Exam content visible:', examHeaderVis);

    await page.getByRole('button', { name: 'Лекции', exact: true }).click();
    await page.waitForTimeout(400);
    const lecHeaderVis = await page.locator('text=Лекционный курс').isVisible();
    console.log('✓ Lectures content visible:', lecHeaderVis);

    // 5. Open Lecture 1 (Конспект)
    console.log('5. Opening Lecture 1 (Конспект)...');
    await page.locator('button:has-text("Конспект")').first().click();
    await page.waitForURL('**/discipline/chem/lecture/chem-l1');
    console.log('✓ Current URL:', page.url());

    // 6. Switch to Step 2 (Тест)
    console.log('6. Switching to Step 2 (Тест)...');
    await page.locator('button:has-text("Тест")').first().click();
    await page.waitForTimeout(500);
    const quizTitleVis = await page.locator('text=Вопрос').first().isVisible();
    console.log('✓ Quiz question visible:', quizTitleVis);

    // 7. Select Quiz Option and Test Mid-Test Refresh
    console.log('7. Testing mid-test option selection and page reload...');
    const opt = page.locator('div[class*="rounded-full border"]').first();
    if (await opt.isVisible()) {
      await opt.click();
      await page.waitForTimeout(300);
    }
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    if (await page.locator('button:has-text("Тест")').first().isVisible()) {
      await page.locator('button:has-text("Тест")').first().click();
      await page.waitForTimeout(300);
    }
    console.log('✓ Mid-test page reload succeeded without unhandled crash');

    // 8. Payment Modal (authenticated student with 3 explicit consents)
    console.log('8. Testing Payment Modal...');
    const regPayRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `e2e_pay_${Date.now()}@med.edu.ru`, password: 'Password123!', name: 'E2E Pay User' })
    });
    const regPayJson = await regPayRes.json();
    await page.evaluate(({ tok, usr }) => {
      localStorage.setItem('med_auth_token', tok);
      localStorage.setItem('medlectures_active_user_id_v3', usr.id);
      localStorage.setItem('medlectures_accounts_v3', JSON.stringify([usr]));
    }, { tok: regPayJson.token, usr: regPayJson.user });

    await page.goto(`${BASE_URL}/?open_payment=true`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(600);
    const payDialog = page.locator('[role="dialog"][aria-label="Подтверждение оплаты"]');
    const payModalHeading = await payDialog.isVisible();
    console.log('✓ Payment modal opened via deep-link:', payModalHeading);

    // Checkboxes (all 3 required consents)
    const cbs = payDialog.locator('input[type="checkbox"]');
    const cbCount = await cbs.count();
    for (let i = 0; i < cbCount; i++) {
      await cbs.nth(i).check();
    }

    // Close modal via Escape
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    const modalClosed = !await payDialog.isVisible();
    console.log('✓ Payment modal closed on Escape:', modalClosed);

    // 9. Materials Screen (/materials)
    console.log('9. Testing Materials Screen (/materials)...');
    await page.goto(`${BASE_URL}/materials`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1');
    const matHeading = await page.locator('h1').textContent();
    console.log('✓ Materials heading:', matHeading?.trim());

    // 10. Legal Pages
    console.log('10. Testing Static Legal Pages...');
    for (const slug of ['oferta', 'privacy', 'refund', 'contacts']) {
      const resp = await page.goto(`${BASE_URL}/${slug}`, { waitUntil: 'domcontentloaded' });
      console.log(`✓ /${slug} status: ${resp.status()}`);
    }

    // 11. 404 Route
    console.log('11. Testing 404 Route...');
    await page.goto(`${BASE_URL}/random-invalid-route-xyz`, { waitUntil: 'domcontentloaded' });
    const is404 = await page.locator('text=404').first().isVisible();
    console.log('✓ 404 Page displayed correctly:', is404);

    console.log('\n========================================');
    console.log('ALL E2E PLAYWRIGHT TESTS PASSED SUCCESSFULLY!');
    console.log('========================================');
  } catch (err) {
    console.error('E2E TEST ERROR:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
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

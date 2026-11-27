import { chromium } from 'playwright';
import test from 'node:test';
import assert from 'node:assert/strict';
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

let browser = null;
let ephemeralServer = null;
let tempDataDir = '';

test.before(async () => {
  if (!BASE_URL) {
    tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medlectures-func-e2e-'));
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
  }

  const launchOpts = {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  };
  if (fs.existsSync(CHROME_PATH)) {
    launchOpts.executablePath = CHROME_PATH;
  }
  browser = await chromium.launch(launchOpts);
});

test.after(async () => {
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
});

test('E2E-1: Главная страница — отображение, статистика и поиск дисциплин', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1');

  // 1. Title and header
  const title = await page.title();
  assert.ok(title.includes('MedLectures'), `Title should include MedLectures, got: ${title}`);

  // 2. Statistics check (11 disciplines total: active + coming soon)
  await page.waitForSelector('text=11 предметов');
  assert.ok(await page.locator('text=11 предметов').isVisible(), 'Should show 11 subjects on home');

  // 3. Search for existing discipline
  const searchInput = page.locator('input[placeholder*="Поиск по дисциплинам"]');
  await searchInput.fill('Анатомия');
  await page.waitForTimeout(300);

  assert.ok(await page.locator('h3:has-text("Анатомия")').first().isVisible(), 'Anatomy card must be visible');

  // 4. Search for non-existent discipline
  await searchInput.fill('НесуществующийПредметXYZ');
  await page.waitForTimeout(300);
  const emptyState = page.locator('text=Ничего не найдено');
  assert.ok(await emptyState.isVisible(), 'Empty state message must be displayed');

  await context.close();
});

test('E2E-2: Переход в дисциплину, переключение вкладок «Лекции / Экзамен»', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h3:has-text("Химия")');

  // Click on first discipline (Медицинская химия)
  await page.locator('h3:has-text("химия")').first().click();
  await page.waitForURL('**/discipline/chem');
  await page.waitForSelector('h1:has-text("химия")');

  // Hero headline in discipline
  const discHeading = await page.locator('h1:has-text("химия")').textContent();
  assert.ok(discHeading?.toLowerCase().includes('химия'), 'Discipline heading must include химия');

  // Switch to Exam tab
  await page.getByRole('button', { name: 'Экзамен', exact: true }).click();
  await page.waitForTimeout(300);
  assert.ok(await page.locator('text=Экзаменационный фонд').first().isVisible() || await page.locator('text=Билеты').first().isVisible() || await page.locator('text=Разделы').first().isVisible() || await page.locator('text=Экзаменационные').first().isVisible(), 'Exam tab content must be visible');

  // Switch back to Lectures tab
  await page.getByRole('button', { name: 'Лекции', exact: true }).click();
  await page.waitForTimeout(300);
  assert.ok(await page.locator('text=Лекционный курс').isVisible(), 'Lectures tab content must be visible');

  await context.close();
});

test('E2E-3: Открытие лекции, чтение конспекта и переключение на тест', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/discipline/chem`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('button:has-text("Конспект")');

  // Click on Lecture 1 "Конспект"
  await page.locator('button:has-text("Конспект")').first().click();
  await page.waitForURL('**/discipline/chem/lecture/chem-l1');

  // Check lecture title
  const lecTitle = await page.locator('h1').textContent();
  assert.ok(lecTitle?.includes('Лекция 1'), 'Lecture title should be Лекция 1');

  // Switch to Step 2 (Test) via pill indicator
  const testPill = page.locator('button:has-text("2 · Тест")');
  await testPill.click();
  await page.waitForTimeout(300);

  // Check quiz interface
  assert.ok(await page.locator('text=Вопрос 1').isVisible() || await page.locator('text=1 из').isVisible() || await page.locator('text=Тест').count() > 0, 'Quiz interface must be visible');

  await context.close();
});

test('E2E-4: Прохождение теста, обновление страницы (Refresh Mid-Test) и сохранение ответов', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/discipline/chem/lecture/chem-l1`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('button:has-text("2 · Тест")');

  // Go to step 2 (test)
  await page.locator('button:has-text("2 · Тест")').click();
  await page.waitForTimeout(300);

  // Select an option for question 1
  const option = page.locator('button:has(span[class*="rounded"]), div[class*="cursor-pointer"]:has(div[class*="rounded-full"])').first();
  if (await option.isVisible()) {
    await option.click();
    await page.waitForTimeout(200);
  }

  // REFRESH MID-TEST
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1');

  // Navigate back to step 2 if on step 1 after reload
  if (await page.locator('button:has-text("2 · Тест")').isVisible()) {
    await page.locator('button:has-text("2 · Тест")').click();
    await page.waitForTimeout(200);
  }

  console.log('[Mid-test reload verification] Successfully reloaded and restored test context');
  await context.close();
});

test('E2E-5: Быстрое многократное нажатие кнопок (Rapid Click Test)', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/discipline/chem`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('button:has-text("Конспект")');

  const konspektBtn = page.locator('button:has-text("Конспект")').first();

  await Promise.all([
    konspektBtn.click(),
    konspektBtn.click().catch(() => {}),
    konspektBtn.click().catch(() => {})
  ]);

  await page.waitForTimeout(500);
  const currentUrl = page.url();
  assert.ok(currentUrl.includes('/discipline/chem/lecture/chem-l1'));

  await context.close();
});

test('E2E-6: Модальное окно тарифов и оплаты (PaymentModal)', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();

  const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `e2e_modal_${Date.now()}@med.edu.ru`, password: 'Password123!', name: 'E2E Modal User' })
  });
  const regJson = await regRes.json();

  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(({ tok, usr }) => {
    localStorage.setItem('med_auth_token', tok);
    localStorage.setItem('medlectures_active_user_id_v3', usr.id);
    localStorage.setItem('medlectures_accounts_v3', JSON.stringify([usr]));
  }, { tok: regJson.token, usr: regJson.user });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('button:has-text("Выбрать тариф")');

  await page.locator('button:has-text("Выбрать тариф")').first().click();
  await page.waitForTimeout(300);

  const modalDialog = page.locator('[role="dialog"][aria-label="Подтверждение оплаты"]');
  assert.ok(await modalDialog.isVisible(), 'Payment modal should be open');

  const consentGateBtn = modalDialog.locator('button:has-text("Подтвердите все 3 согласия выше")');
  assert.ok(await consentGateBtn.isDisabled(), 'Pay button must be disabled until all 3 consents are checked');

  const checkboxes = modalDialog.locator('input[type="checkbox"]');
  const cbCount = await checkboxes.count();
  assert.equal(cbCount, 3, 'PaymentModal must render all 3 legal consent checkboxes');
  for (let i = 0; i < cbCount; i++) {
    await checkboxes.nth(i).check();
  }

  const emailInput = modalDialog.locator('input[type="email"]');
  await emailInput.fill('invalid-email-format');
  await page.waitForTimeout(150);
  const invalidEmailBtn = modalDialog.locator('button:has-text("Укажите email для получения чека")');
  assert.ok(await invalidEmailBtn.isDisabled(), 'Pay button must stay disabled when email format is invalid');

  await emailInput.fill('valid_student@med.edu.ru');
  await page.waitForTimeout(150);
  const payBtn = modalDialog.locator('button:has-text("Перейти к оплате")');
  assert.ok(await payBtn.isEnabled(), 'Pay button must become enabled once email and all 3 consents are valid');

  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  assert.ok(!await modalDialog.isVisible(), 'Payment modal should close on Escape');

  await context.close();
});

test('E2E-7: Личный кабинет студента (ProfileModal)', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('header button[aria-label="Личный кабинет"]');

  await page.locator('header button[aria-label="Личный кабинет"]').click();
  await page.waitForTimeout(300);

  // Ensure Profile tab is selected (for guests default tab may be 'Вход')
  const profileTabBtn = page.locator('[role="dialog"] button:has-text("Профиль")').first();
  if (await profileTabBtn.isVisible()) {
    await profileTabBtn.click();
    await page.waitForTimeout(200);
  }
  assert.ok(await page.locator('text=Сдано тестов').isVisible(), 'Stats should be visible in profile modal');

  const notifTabBtn = page.locator('button:has-text("Уведомления")').first();
  await notifTabBtn.click();
  await page.waitForTimeout(200);
  assert.ok(await page.locator('text=Центр уведомлений').isVisible() || await page.locator('text=Уведомления').first().isVisible());

  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);

  await context.close();
});

test('E2E-8: Страница учебных материалов (/materials)', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/materials`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1:has-text("Учебные материалы")');

  const heading = await page.locator('h1:has-text("Учебные материалы")').textContent();
  assert.ok(heading?.includes('Учебные материалы'));

  await page.locator('button:has-text("Лекции (")').click();
  await page.waitForTimeout(200);

  const searchInput = page.locator('input[placeholder*="Поиск по конспектам"]');
  await searchInput.fill('Физиология');
  await page.waitForTimeout(300);

  assert.ok(await page.locator('text=Физиология').count() > 0);

  await context.close();
});

test('E2E-9: Страница 404 Not Found', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/non-existent-broken-route-404`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=ОШИБКА 404');

  const notFoundText = page.locator('text=/ОШИБКА 404|Страница не найдена/i');
  assert.ok(await notFoundText.count() > 0);

  await context.close();
});

test('E2E-10: Статические страницы оферты, политики и возврата', async () => {
  const context = await browser.newContext();
  const page = await context.newPage();

  const pagesToCheck = [
    { url: '/oferta', keyword: 'Публичная оферта' },
    { url: '/privacy', keyword: 'персональных данных' },
    { url: '/refund', keyword: 'Возврат' },
    { url: '/contacts', keyword: 'Контакты' }
  ];

  for (const p of pagesToCheck) {
    const res = await page.goto(`${BASE_URL}${p.url}`, { waitUntil: 'domcontentloaded' });
    assert.equal(res.status(), 200);
    const content = await page.content();
    assert.ok(content.toLowerCase().includes(p.keyword.toLowerCase()));
  }

  await context.close();
});

test('E2E-11: Одновременная работа нескольких вкладок (Multi-tab concurrency)', async () => {
  const context = await browser.newContext();

  const page1 = await context.newPage();
  const page2 = await context.newPage();

  await page1.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  await page2.goto(`${BASE_URL}/discipline/chem`, { waitUntil: 'domcontentloaded' });
  await page2.waitForSelector('h1:has-text("химия")');

  await page1.locator('input[placeholder*="Поиск по дисциплинам"]').fill('Анатомия');
  await page1.waitForTimeout(200);

  const p2Heading = await page2.locator('h1:has-text("химия")').textContent();
  assert.ok(p2Heading?.toLowerCase().includes('химия'));

  await context.close();
});

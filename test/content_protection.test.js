import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Helper to start the server for endpoint testing
let serverProcess;
let baseUrl = 'http://127.0.0.1:4000';

test.before(async () => {
  // Dynamically import express app from server/server.ts
  const serverModule = await import('../server/server.ts');
  const app = serverModule.app || serverModule.default;
  
  await new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      serverProcess = server;
      resolve();
    });
  });
});

test.after(async () => {
  if (serverProcess) {
    if (typeof serverProcess.closeAllConnections === 'function') {
      serverProcess.closeAllConnections();
    }
    await new Promise((resolve) => {
      serverProcess.close(resolve);
      setTimeout(resolve, 300).unref();
    });
  }
  setImmediate(() => process.exit(0));
});

// ==============================================================================
// 1. РУБЕЖ 1: Полный запрет скачивания файлов («Только онлайн-чтение»)
// ==============================================================================
test('Рубеж 1: Direct download buttons removed and replaced with online reader actions', () => {
  const materialsScreen = fs.readFileSync(path.join(rootDir, 'src/components/MaterialsScreen.tsx'), 'utf8');
  const lectureScreen = fs.readFileSync(path.join(rootDir, 'src/components/LectureScreen.tsx'), 'utf8');
  const disciplineScreen = fs.readFileSync(path.join(rootDir, 'src/components/DisciplineScreen.tsx'), 'utf8');
  const warningModal = fs.readFileSync(path.join(rootDir, 'src/components/DownloadWarningModal.tsx'), 'utf8');

  // Verify no Download icon from lucide-react in student reading screens
  assert.equal(materialsScreen.includes('Download'), false, 'MaterialsScreen must not import or render Download icon');
  assert.equal(lectureScreen.includes('Download'), false, 'LectureScreen must not import or render Download icon');
  assert.equal(disciplineScreen.includes('Download'), false, 'DisciplineScreen must not import or render Download icon');

  // Verify online reading actions are present
  assert.ok(materialsScreen.includes('Читать онлайн в защищённом ридере MedLectures'), 'MaterialsScreen must offer online reader quick action');
  assert.ok(lectureScreen.includes('Только онлайн-чтение'), 'LectureScreen must display online-only badge in Step 1');
  assert.ok(lectureScreen.includes('Защищённый ридер MedLectures'), 'LectureScreen must identify as protected reader');
  assert.ok(disciplineScreen.includes('Читать билеты онлайн'), 'DisciplineScreen must offer online ticket reading');

  // Verify DownloadWarningModal emphasizes online reading and does not initiate download
  assert.ok(warningModal.includes('Режим защищённого онлайн-чтения'), 'Warning modal title must be protected online reading');
  assert.ok(warningModal.includes('Читать онлайн в ридере'), 'Warning modal must provide button to open online reader');
  assert.equal(warningModal.includes('Подтверждаю и скачиваю'), false, 'Warning modal must not have direct file downloading button');
});

// ==============================================================================
// 2. РУБЕЖ 2: Динамические персональные водяные знаки (Dynamic Watermark)
// ==============================================================================
test('Рубеж 2: WatermarkOverlay renders dynamic student credentials and guest identifier with dark mode support', () => {
  const watermarkComponent = fs.readFileSync(path.join(rootDir, 'src/components/WatermarkOverlay.tsx'), 'utf8');
  const lectureScreen = fs.readFileSync(path.join(rootDir, 'src/components/LectureScreen.tsx'), 'utf8');
  const disciplineScreen = fs.readFileSync(path.join(rootDir, 'src/components/DisciplineScreen.tsx'), 'utf8');

  // Component structure
  assert.ok(watermarkComponent.includes('Гостевой доступ · medlectures.ru · ID:'), 'Watermark must include guest format');
  assert.ok(watermarkComponent.includes('Личный доступ'), 'Watermark must include personal access note');
  assert.ok(watermarkComponent.includes('pointer-events-none'), 'Watermark must not capture mouse clicks');
  assert.ok(watermarkComponent.includes('select-none'), 'Watermark must not be highlightable');
  assert.ok(watermarkComponent.includes('svg xmlns='), 'Watermark must generate SVG pattern');
  assert.ok(watermarkComponent.includes('dark ? \'#FFFFFF\' : \'#1B1B1B\''), 'Watermark must adapt fill color for dark backgrounds');

  // Embedded in reading and quiz screens
  assert.ok(lectureScreen.includes('<WatermarkOverlay />'), 'LectureScreen must embed WatermarkOverlay over lecture notes');
  assert.ok(lectureScreen.includes('<WatermarkOverlay dark={true}'), 'LectureScreen must embed dark WatermarkOverlay over active quiz');
  assert.ok(disciplineScreen.includes('<WatermarkOverlay dark={true}'), 'DisciplineScreen must embed WatermarkOverlay over exam materials');
});

// ==============================================================================
// 3. РУБЕЖ 3: Защита от копирования текста, контекстного меню и печати
// ==============================================================================
test('Рубеж 3: Print media stylesheet blocks printing, copy/cut and contextmenu are intercepted', () => {
  const indexCss = fs.readFileSync(path.join(rootDir, 'src/index.css'), 'utf8');
  const protectionFile = fs.readFileSync(path.join(rootDir, 'src/components/ContentProtection.tsx'), 'utf8');
  const lectureScreen = fs.readFileSync(path.join(rootDir, 'src/components/LectureScreen.tsx'), 'utf8');
  const disciplineScreen = fs.readFileSync(path.join(rootDir, 'src/components/DisciplineScreen.tsx'), 'utf8');

  // CSS print protection
  assert.ok(indexCss.includes('@media print'), 'index.css must include @media print block');
  assert.ok(indexCss.includes('display: none !important'), 'Print media must hide body content to output blank pages');

  // CSS user-select protection
  assert.ok(indexCss.includes('.protected-learning-content'), 'index.css must define .protected-learning-content class');
  assert.ok(indexCss.includes('user-select: none !important'), 'Protected content must prevent text selection');

  // Context menu & clipboard copy prevention
  assert.ok(protectionFile.includes("'contextmenu'"), 'ContentProtection must intercept contextmenu globally on educational views');
  assert.ok(protectionFile.includes("'copy'"), 'ContentProtection must intercept copy events');
  assert.ok(protectionFile.includes("'cut'"), 'ContentProtection must intercept cut events');
  assert.ok(protectionFile.includes('clearData()'), 'ContentProtection must wipe clipboardData on copy attempt');

  // Screen classes
  assert.ok(lectureScreen.includes('protected-learning-content'), 'LectureScreen reader must have protected-learning-content class');
  assert.ok(disciplineScreen.includes('protected-learning-content'), 'DisciplineScreen exam sections must have protected-learning-content class');
});

// ==============================================================================
// 4. РУБЕЖ 4: Защита от захвата экрана и записи (Blur on Blur / Anti-Screen-Capture)
// ==============================================================================
test('Рубеж 4: Blur on Blur and PrintScreen clipboard erasure are implemented in ContentProtection', () => {
  const protectionFile = fs.readFileSync(path.join(rootDir, 'src/components/ContentProtection.tsx'), 'utf8');
  const appFile = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');

  // Visibility and window blur event listeners
  assert.ok(protectionFile.includes("'blur'"), 'Must attach window blur listener');
  assert.ok(protectionFile.includes("'visibilitychange'"), 'Must attach visibilitychange listener');
  assert.ok(protectionFile.includes('backdrop-blur-2xl'), 'Must render backdrop blur when blurred');
  assert.ok(protectionFile.includes('Контент защищён авторским правом'), 'Must display copyright protection banner on blur');

  // PrintScreen interception on keydown & keyup + clipboard erasure
  assert.ok(protectionFile.includes("'PrintScreen'"), 'Must intercept PrintScreen key');
  assert.ok(protectionFile.includes("'keyup'"), 'Must listen on keyup for Windows PrintScreen dispatch');
  assert.ok(protectionFile.includes("navigator.clipboard.writeText('')"), 'Must wipe clipboard on screenshot attempt');

  // Hotkey suppression (Ctrl+S, Ctrl+P, Ctrl+U, F12, Ctrl+A)
  assert.ok(protectionFile.includes("'s'"), 'Must suppress Ctrl+S / Cmd+S');
  assert.ok(protectionFile.includes("'p'"), 'Must suppress Ctrl+P / Cmd+P');
  assert.ok(protectionFile.includes("'u'"), 'Must suppress Ctrl+U / Cmd+U');
  assert.ok(protectionFile.includes("'a'"), 'Must suppress Ctrl+A on educational views');
  assert.ok(protectionFile.includes("'F12'"), 'Must suppress F12 devtools');

  // Embedded in App.tsx
  assert.ok(appFile.includes('<ContentProtection />'), 'App.tsx must include ContentProtection component');
});

// ==============================================================================
// 5. РУБЕЖ 5: Защита серверных ссылок в Nginx / Backend
// ==============================================================================
test('Рубеж 5: Direct unauthenticated downloading of raw educational PDF and HTML documents is blocked with 403 Forbidden', async () => {
  // Test 1: Anonymous request to educational PDF returns 403 Forbidden
  const anonPdfRes = await fetch(`${baseUrl}/materials/OD_palpation_mechnikov.pdf`);
  assert.equal(anonPdfRes.status, 403, 'Unauthenticated access to raw educational PDF must return 403 Forbidden');
  const anonPdfData = await anonPdfRes.json();
  assert.equal(anonPdfData.code, 'DIRECT_DOWNLOAD_FORBIDDEN');
  assert.ok(anonPdfData.error.includes('Прямое скачивание файлов ограничено'));

  // Test 2: Anonymous request to educational HTML notes returns 403 Forbidden
  const anonHtmlRes = await fetch(`${baseUrl}/materials/hypertension_notes.html`);
  assert.equal(anonHtmlRes.status, 403, 'Unauthenticated access to raw educational HTML notes must return 403 Forbidden');
  const anonHtmlData = await anonHtmlRes.json();
  assert.equal(anonHtmlData.code, 'DIRECT_DOWNLOAD_FORBIDDEN');

  // Test 3: Anonymous request to public offer document is permitted (legal transparency)
  const offerRes = await fetch(`${baseUrl}/materials/public_offer_medlectures.pdf`);
  assert.equal(offerRes.status, 200, 'Public offer PDF must remain accessible for consumer compliance');

  // Test 4: Authenticated request with valid session token is allowed with inline disposition
  // Register a test student to get a valid token
  const regEmail = `protect_test_${Date.now()}@student.med.ru`;
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: regEmail,
      password: 'password123',
      name: 'Студент Защищённый'
    })
  });
  assert.equal(regRes.status, 200);
  const { token } = await regRes.json();
  assert.ok(token, 'Student session token must be returned');

  // Fetch educational PDF with valid student token in Authorization header
  const authPdfRes = await fetch(`${baseUrl}/materials/OD_palpation_mechnikov.pdf`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  assert.equal(authPdfRes.status, 200, 'Authenticated request with student token header must succeed (200)');
  assert.ok(authPdfRes.headers.get('content-disposition')?.includes('inline'), 'Content-Disposition must be inline, not attachment');
  assert.equal(authPdfRes.headers.get('x-robots-tag'), 'noindex, nofollow, noarchive', 'X-Robots-Tag must prevent indexing');

  // Fetch educational document with token in query string parameter (?token=)
  const authQueryRes = await fetch(`${baseUrl}/materials/hypertension_notes.html?token=${token}`);
  assert.equal(authQueryRes.status, 200, 'Authenticated request with query token must succeed (200)');
  assert.ok(authQueryRes.headers.get('content-disposition')?.includes('inline'));

  // Test 5: Nginx configuration file exists and intercepts all protected educational document formats
  const nginxConf = fs.readFileSync(path.join(rootDir, 'nginx/medlectures_protection.conf'), 'utf8');
  assert.ok(nginxConf.includes('location ~* ^/(uploads|materials)/.*\\.(pdf|docx?|zip|html)$'), 'Nginx configuration must intercept raw PDF/DOCX/HTML/ZIP requests');
  assert.ok(nginxConf.includes('proxy_pass http://127.0.0.1:4000;'), 'Nginx must proxy educational requests to protected backend');
});

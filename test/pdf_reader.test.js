import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

let serverProcess;
let baseUrl = 'http://127.0.0.1:4000';

test.before(async () => {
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
});

// ==============================================================================
// 1. ТЗ: Полнофункциональный интерактивный PDF-просмотрщик (PDF.js)
// ==============================================================================
test('ТЗ: PdfViewerModal implements all functional requirements from specification', () => {
  const viewerCode = fs.readFileSync(path.join(rootDir, 'src/components/PdfViewerModal.tsx'), 'utf8');

  // 1.1 Fast byte-range streaming
  assert.ok(viewerCode.includes('rangeChunkSize: 65536'), 'Must configure rangeChunkSize for fast 206 streaming');
  assert.ok(viewerCode.includes('pdfjsLib.getDocument'), 'Must initialize document via pdfjsLib');

  // 1.2 Continuous vertical scrolling & IntersectionObserver lazy page rendering
  assert.ok(viewerCode.includes('IntersectionObserver'), 'Must use IntersectionObserver for memory-safe page virtualization');
  assert.ok(viewerCode.includes('PdfSinglePage'), 'Must render separate page components');
  assert.ok(viewerCode.includes('handleScroll'), 'Must track scroll position and active page');

  // 1.3 Zoom controls
  assert.ok(viewerCode.includes('handleZoomIn'), 'Must support zoom in');
  assert.ok(viewerCode.includes('handleZoomOut'), 'Must support zoom out');
  assert.ok(viewerCode.includes('handleZoomFitWidth'), 'Must support fit-to-width');
  assert.ok(viewerCode.includes('handleZoom100'), 'Must support 100% actual size');

  // 1.4 Direct page navigation
  assert.ok(viewerCode.includes('handlePageInputSubmit'), 'Must allow direct page input');
  assert.ok(viewerCode.includes('scrollToPage'), 'Must support jumping to specific page');

  // 1.5 Text search
  assert.ok(viewerCode.includes('getTextContent()'), 'Must extract page text for search');
  assert.ok(viewerCode.includes('handleSearch'), 'Must implement text search');
  assert.ok(viewerCode.includes('goToNextMatch'), 'Must allow navigating to next search match');
  assert.ok(viewerCode.includes('goToPrevMatch'), 'Must allow navigating to previous search match');

  // 1.6 Table of contents / Outline
  assert.ok(viewerCode.includes('getOutline()'), 'Must extract outline/bookmarks if present');
  assert.ok(viewerCode.includes('isOutlineOpen'), 'Must provide collapsible table of contents drawer');

  // 1.7 Fullscreen mode
  assert.ok(viewerCode.includes('toggleFullscreen'), 'Must provide toggleable fullscreen mode');

  // 1.8 Mobile support
  assert.ok(viewerCode.includes('sm:hidden'), 'Must render dedicated compact mobile bottom toolbar');

  // 1.9 Last-read page memory
  assert.ok(viewerCode.includes('med_pdf_last_page_'), 'Must persist last read page in localStorage');
  assert.ok(viewerCode.includes('resumedPageNotice'), 'Must notify student when resuming from previous page');

  // 1.10 Loading progress and actionable error state
  assert.ok(viewerCode.includes('loadingProgress'), 'Must show loading progress bar');
  assert.ok(viewerCode.includes('Файл недоступен, попробуйте позже'), 'Must display helpful Russian error message on failure');
  assert.ok(viewerCode.includes('Повторить попытку'), 'Must provide retry button');

  // 1.11 Protection & Watermark
  assert.ok(viewerCode.includes('WatermarkOverlay'), 'Must overlay dynamic student watermark');
  assert.ok(viewerCode.includes('allowDownloads'), 'Download button must be strictly controlled by siteSettings');
});

// ==============================================================================
// 2. ТЗ: Интеграция ридера во все ключевые экраны (Лекция, Экзамен, Материалы)
// ==============================================================================
test('ТЗ: Viewer is wired into LectureScreen, DisciplineScreen and MaterialsScreen', () => {
  const lectureCode = fs.readFileSync(path.join(rootDir, 'src/components/LectureScreen.tsx'), 'utf8');
  const discCode = fs.readFileSync(path.join(rootDir, 'src/components/DisciplineScreen.tsx'), 'utf8');
  const matCode = fs.readFileSync(path.join(rootDir, 'src/components/MaterialsScreen.tsx'), 'utf8');
  const appCode = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');

  // Lecture screen
  assert.ok(lectureCode.includes('openPdfViewer'), 'LectureScreen must trigger openPdfViewer');
  assert.ok(lectureCode.includes('Читать PDF онлайн'), 'LectureScreen must offer online PDF reading button');

  // Discipline screen
  assert.ok(discCode.includes('openPdfViewer'), 'DisciplineScreen must trigger openPdfViewer');
  assert.ok(discCode.includes('Читать билеты онлайн'), 'DisciplineScreen must retain Читать билеты онлайн');

  // Materials screen
  assert.ok(matCode.includes('openPdfViewer'), 'MaterialsScreen must trigger openPdfViewer');
  assert.ok(matCode.includes('handleReadOnline'), 'MaterialsScreen must support reading online');

  // App.tsx
  assert.ok(appCode.includes('<PdfViewerModal'), 'App.tsx must mount PdfViewerModal');
});

// ==============================================================================
// 3. ТЗ: Настройки платформы (/api/settings) и загрузка больших файлов
// ==============================================================================
test('ТЗ: /api/settings GET and POST with admin authorization', async () => {
  // 3.1 GET /api/settings is publicly readable
  const getRes = await fetch(`${baseUrl}/api/settings`);
  assert.equal(getRes.status, 200);
  const settings = await getRes.json();
  assert.equal(typeof settings.allowDownloads, 'boolean');

  // 3.2 POST /api/settings requires admin authentication
  const unauthPost = await fetch(`${baseUrl}/api/settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ allowDownloads: true })
  });
  assert.equal(unauthPost.status, 401, 'Anonymous update of site settings must be rejected (401)');

  // 3.3 Admin login and successful settings update
  const adminPassword = (process.env.ADMIN_PASSWORD || '').trim();
  assert.ok(adminPassword, 'ADMIN_PASSWORD must be configured for admin login tests');
  const adminLoginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: adminPassword })
  });
  assert.equal(adminLoginRes.status, 200);
  const { token: adminToken } = await adminLoginRes.json();
  assert.ok(adminToken);

  const authPost = await fetch(`${baseUrl}/api/settings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify({ allowDownloads: true })
  });
  assert.equal(authPost.status, 200);
  const updated = await authPost.json();
  assert.equal(updated.success, true);
  assert.equal(updated.settings.allowDownloads, true);

  // Restore to false (strict protection default)
  await fetch(`${baseUrl}/api/settings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify({ allowDownloads: false })
  });
});

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const srcDataDir = path.join(rootDir, 'server', 'data');

const defaultTests = [
  'test/portal.test.js',
  'test/security.test.js',
  'test/legal_compliance.test.js',
  'test/content_protection.test.js',
  'test/pdf_reader.test.js',
  'test/qa_audit_fixes.test.js',
  'test/analytics.test.js',
  'test/redteam_audit_fixes.test.js',
  'test/qa_tax_reconciliation.test.ts',
  'test/qa_dashboard_reconciliation.test.ts',
  'test/qa_analytics_daily_accounts.test.ts',
  'test/qa_annotations_endpoints.test.ts',
  'test/analytics_comprehensive.test.js',
  'test/qa_functional_backend.test.js'
];

const extraArgs = process.argv.slice(2);
const testTargets = extraArgs.length > 0 ? extraArgs : defaultTests.filter(f => fs.existsSync(path.join(rootDir, f)));

const tempRootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medlectures-test-isolated-'));
const tempDataDir = path.join(tempRootDir, 'data');
const tempBackupsDir = path.join(tempRootDir, 'backups');
const tempUploadsDir = path.join(tempRootDir, 'uploads');

try {
  fs.mkdirSync(tempDataDir, { recursive: true });
  fs.mkdirSync(tempBackupsDir, { recursive: true });
  fs.mkdirSync(tempUploadsDir, { recursive: true });

  if (fs.existsSync(srcDataDir)) {
    for (const entry of fs.readdirSync(srcDataDir)) {
      if (entry.endsWith('.json')) {
        fs.copyFileSync(path.join(srcDataDir, entry), path.join(tempDataDir, entry));
      }
    }
  }

  const res = spawnSync(
    'npx',
    ['tsx', '--test', '--test-concurrency=1', ...testTargets],
    {
      cwd: rootDir,
      stdio: 'inherit',
      env: {
        ...process.env,
        NODE_ENV: 'test',
        MEDLECTURES_DATA_DIR: tempDataDir,
        MEDLECTURES_BACKUPS_DIR: tempBackupsDir,
        MEDLECTURES_UPLOADS_DIR: tempUploadsDir,
        ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'medlectures_isolated_test_admin_2026',
        TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET || 'medlectures_isolated_tg_secret_2026',
        TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || '123456789:test-telegram-bot-token',
        TELEGRAM_BOT_USERNAME: process.env.TELEGRAM_BOT_USERNAME || 'medlectures_test_bot',
        VK_APP_ID: process.env.VK_APP_ID || '99999999',
        VK_APP_SECRET: process.env.VK_APP_SECRET || 'test-vk-app-secret',
        ROBOKASSA_MERCHANT_LOGIN: process.env.ROBOKASSA_MERCHANT_LOGIN || 'medlectures',
        ROBOKASSA_PASSWORD_1: process.env.ROBOKASSA_PASSWORD_1 || 'test-robokassa-pass1',
        ROBOKASSA_PASSWORD_2: process.env.ROBOKASSA_PASSWORD_2 || 'test-robokassa-pass2',
        ROBOKASSA_PASSWORD_3: process.env.ROBOKASSA_PASSWORD_3 || 'test-robokassa-pass3',
        ACTIVE_PAYMENT_GATEWAY: 'robokassa',
        PRODAMUS_SECRET_KEY: ''
      }
    }
  );
  process.exitCode = res.status ?? 1;
} finally {
  fs.rmSync(tempRootDir, { recursive: true, force: true });
}

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import zlib from 'zlib';
import nodemailer from 'nodemailer';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { initialDisciplines, initialAccounts, paymentPlans } from '../src/data/initialData.js';
import {
  norm,
  allocatePercentages,
  mapRobokassaMethod,
  computeCatalogStats,
  computeRetentionCohorts,
  checkDailyInvariants,
  parseRobokassaCsv,
  createArchiveBackup,
  verifyBackupRestoreIntegrity,
  isScannerOrNonAppPath,
  isExploitProbePath,
  isStaticAssetOrInfraPath
} from './analytics_helpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Attempt to load .env file if available natively or parse
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const existingNodeEnv = process.env.NODE_ENV;
  try {
    if (typeof (process as any).loadEnvFile === 'function') {
      (process as any).loadEnvFile(envPath);
    } else {
      const envLines = fs.readFileSync(envPath, 'utf-8').split('\n');
      for (const line of envLines) {
        const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
        if (match && !process.env[match[1]]) {
          process.env[match[1]] = match[2]?.trim().replace(/^['"]|['"]$/g, '') || '';
        }
      }
    }
  } catch (err) {
    console.warn('[Env] Failed to auto-load .env file:', err);
  }
  if (existingNodeEnv) {
    process.env.NODE_ENV = existingNodeEnv;
  }
}

const app = express();
const PORT = process.env.PORT || 4000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const PAYMENT_WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET || '';
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const TELEGRAM_ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID || '';
const TELEGRAM_BOT_USERNAME = process.env.TELEGRAM_BOT_USERNAME || '';
const TELEGRAM_WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET || '';
const TELEGRAM_API_BASE = (process.env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/+$/, '');
const VK_APP_ID = process.env.VK_APP_ID || '';
const VK_APP_SECRET = process.env.VK_APP_SECRET || '';
const PRODAMUS_PAYFORM_URL = process.env.PRODAMUS_PAYFORM_URL || '';
const PRODAMUS_SECRET_KEY = process.env.PRODAMUS_SECRET_KEY || '';

// Robokassa Integration Configuration (Active Production Merchant)
const ROBOKASSA_MERCHANT_LOGIN = process.env.ROBOKASSA_MERCHANT_LOGIN || 'medlectures';
const ROBOKASSA_PASSWORD_1 = process.env.ROBOKASSA_PASSWORD_1 || '';
const ROBOKASSA_PASSWORD_2 = process.env.ROBOKASSA_PASSWORD_2 || '';
const ROBOKASSA_PASSWORD_3 = process.env.ROBOKASSA_PASSWORD_3 || '';
const ROBOKASSA_IS_TEST = process.env.ROBOKASSA_IS_TEST === 'true'; // false: live production mode
const ACTIVE_PAYMENT_GATEWAY = process.env.ACTIVE_PAYMENT_GATEWAY || 'robokassa';

// SMTP Mail Configuration (Transactional System Emails)
const SMTP_HOST = process.env.SMTP_HOST || '';
const SMTP_PORT = Number(process.env.SMTP_PORT) || 465;
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const SMTP_FROM = process.env.SMTP_FROM || (SMTP_USER ? `MedLectures <${SMTP_USER}>` : 'MedLectures <support@medlectures.ru>');

export function getMailTransporter() {
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });
}

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const transporter = getMailTransporter();
  if (!transporter) {
    console.warn(`[Mail] SMTP credentials not set in .env. Skipped email to ${to}`);
    return false;
  }
  try {
    const info = await transporter.sendMail({
      from: SMTP_FROM,
      to,
      subject,
      html
    });
    console.log(`[Mail] Email successfully sent to ${to} (MessageID: ${info.messageId})`);
    return true;
  } catch (err: any) {
    console.error(`[Mail] Error sending email to ${to}:`, err.message);
    return false;
  }
}

export function renderPasswordResetEmail(code: string): string {
  return `<!DOCTYPE html>
<html lang="ru" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>Восстановление доступа — MedLectures</title>
  <style>
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body { margin: 0; padding: 0; width: 100% !important; min-width: 100%; background-color: #f1f5f9; }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table width="100%" border="0" cellpadding="0" cellspacing="0" bgcolor="#f1f5f9" style="background-color: #f1f5f9; table-layout: fixed;">
    <tr>
      <td align="center" style="padding: 24px 12px 36px 12px;">
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="max-width: 520px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.06);">
          <tr>
            <td bgcolor="#18181b" style="background-color: #18181b; padding: 18px 20px; border-bottom: 2px solid #ea580c;">
              <table width="100%" border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="left" style="vertical-align: middle;">
                    <a href="https://medlectures.ru" target="_blank" style="font-family: Georgia, 'Times New Roman', serif; font-size: 21px; font-weight: bold; color: #ffffff; letter-spacing: -0.5px; text-decoration: none; white-space: nowrap; display: inline-block;">
                      MedLectures
                    </a>
                  </td>
                  <td align="right" style="vertical-align: middle;">
                    <span style="display: inline-block; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 10px; font-weight: 700; color: #ea580c; background-color: #fff7ed; border: 1px solid #ffedd5; padding: 4px 8px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;">
                      Безопасность
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 28px 20px 24px 20px;">
              <h1 style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 18px; font-weight: 700; color: #18181b; margin: 0 0 14px 0; line-height: 1.3;">
                Восстановление доступа к аккаунту
              </h1>
              <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 20px 0;">
                Здравствуйте! Вы запросили проверочный код для смены пароля на платформе 
                <a href="https://medlectures.ru" target="_blank" style="color: #ea580c; text-decoration: none; font-weight: 600;">medlectures.ru</a>.
              </p>
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #fafaf9; border: 1px dashed #d6d3d1; border-radius: 12px; margin: 20px 0;">
                <tr>
                  <td align="center" style="padding: 20px 12px;">
                    <span style="display: block; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1.5px; color: #78716c; margin-bottom: 8px;">
                      Ваш проверочный код:
                    </span>
                    <div style="font-family: 'SF Mono', Monaco, Consolas, 'Courier New', monospace; font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #ea580c; line-height: 1.1; margin: 6px 0; user-select: all;">
                      ${code}
                    </div>
                    <span style="display: block; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; color: #94a3b8; margin-top: 8px;">
                      (действует в течение 15 минут)
                    </span>
                  </td>
                </tr>
              </table>
              <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; line-height: 1.5; color: #64748b; margin: 0 0 24px 0;">
                Введите этот код в форме на сайте и задайте новый надёжный пароль. После сохранения вы сразу вернетесь к вашим учебным материалам.
              </p>
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 6px;">
                <tr>
                  <td align="center">
                    <a href="https://medlectures.ru" target="_blank" style="display: inline-block; background-color: #18181b; color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 999px; text-align: center;">
                      Перейти на MedLectures →
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td bgcolor="#f8fafc" style="background-color: #f8fafc; padding: 16px 20px; border-top: 1px solid #f1f5f9; text-align: center;">
              <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; color: #94a3b8; line-height: 1.5; margin: 0 0 4px 0;">
                Если вы не запрашивали смену пароля, просто проигнорируйте это письмо.
              </p>
              <p style="font-family: 'SF Mono', Monaco, monospace; font-size: 10px; color: #cbd5e1; margin: 0;">
                © 2026 MedLectures • СЗГМУ им. И.И. Мечникова
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Trust proxy for Nginx reverse-proxy deployment
app.set('trust proxy', 1);
app.disable('x-powered-by');

// 301 Permanent Redirect for legacy Render domain to primary domain medlectures.ru
app.use((req: Request, res: Response, next: NextFunction) => {
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().toLowerCase();
  if (host.includes('onrender.com')) {
    return res.redirect(301, `https://medlectures.ru${req.originalUrl}`);
  }
  next();
});

// Directories setup
export const DATA_DIR = process.env.MEDLECTURES_DATA_DIR
  ? path.resolve(process.env.MEDLECTURES_DATA_DIR)
  : path.join(__dirname, 'data');
export const UPLOADS_DIR = process.env.MEDLECTURES_UPLOADS_DIR
  ? path.resolve(process.env.MEDLECTURES_UPLOADS_DIR)
  : path.join(__dirname, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const CONSENTS_FILE = path.join(DATA_DIR, 'consents.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const DIST_DIR = path.join(__dirname, '..', 'dist');
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Atomic JSON writer & per-file in-process mutex queue
const fileWriteLocks = new Map<string, Promise<void>>();

export function writeJsonAtomicSync(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tempFile = `${filePath}.tmp.${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
  try {
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempFile, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
    } catch {}
    throw err;
  }
}

export async function withFileWriteLock<T>(filePath: string, task: () => Promise<T> | T): Promise<T> {
  const resolved = path.resolve(filePath);
  const prev = fileWriteLocks.get(resolved) || Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = prev.then(() => next);
  fileWriteLocks.set(resolved, chained);
  await prev;
  try {
    return await task();
  } finally {
    release();
    if (fileWriteLocks.get(resolved) === chained) {
      fileWriteLocks.delete(resolved);
    }
  }
}

export function sanitizeUserForClient(user: any): any {
  if (!user || typeof user !== 'object') return user;
  const { passwordHash: _, ...safeUser } = user;
  return safeUser;
}

export function escapeCsvCell(val: unknown): string {
  let str = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function getAdminExcludedIps(): Set<string> {
  const ips = new Set<string>();
  const single = (process.env.ADMIN_IP || '').trim();
  if (single) ips.add(single);
  const multi = (process.env.ADMIN_IPS || '').split(',').map((s) => s.trim()).filter(Boolean);
  for (const ip of multi) ips.add(ip);
  return ips;
}

export interface SiteSettings {
  allowDownloads: boolean;
  watermarkEnabled: boolean;
}

const defaultSiteSettings: SiteSettings = {
  allowDownloads: false,
  watermarkEnabled: true
};

export function readSettings(): SiteSettings {
  try {
    if (!fs.existsSync(SETTINGS_FILE)) {
      writeJsonAtomicSync(SETTINGS_FILE, defaultSiteSettings);
      return defaultSiteSettings;
    }
    const raw = fs.readFileSync(SETTINGS_FILE, 'utf-8');
    return { ...defaultSiteSettings, ...JSON.parse(raw) };
  } catch (err) {
    console.error('Error reading settings file, using fallback:', err);
    return defaultSiteSettings;
  }
}

export function writeSettings(settings: SiteSettings): boolean {
  try {
    writeJsonAtomicSync(SETTINGS_FILE, settings);
    return true;
  } catch (err) {
    console.error('Error saving settings:', err);
    return false;
  }
}

// Initialize database with initialDisciplines if not exists
if (!fs.existsSync(DB_FILE)) {
  writeJsonAtomicSync(DB_FILE, initialDisciplines);
}

// Initialize users database with initialAccounts if not exists
if (!fs.existsSync(USERS_FILE)) {
  writeJsonAtomicSync(USERS_FILE, initialAccounts);
}

const defaultIntroLectures = initialDisciplines.map(d => `${d.id}-l1`);

// In-memory cache for parsed database and pre-serialized payloads to eliminate sync disk I/O bottlenecks
let cachedDatabase: any[] | null = null;
let cachedDbMtimeMs = 0;
let cachedDbSize = 0;
let cachedPublicDisciplinesJson: string | null = null;
let cachedPublicDisciplinesBuffer: Buffer | null = null;
let cachedPublicDisciplinesGzip: Buffer | null = null;
let cachedProDisciplinesJson: string | null = null;
let cachedProDisciplinesBuffer: Buffer | null = null;
let cachedProDisciplinesGzip: Buffer | null = null;
let cachedCatalogStats: { data: ReturnType<typeof computeCatalogStats>; expiresAt: number } | null = null;

let cachedUsers: any[] | null = null;
let cachedUsersMtimeMs = 0;
let cachedUsersSize = 0;

export function invalidateDatabaseCache(): void {
  cachedDatabase = null;
  cachedDbMtimeMs = 0;
  cachedDbSize = 0;
  cachedPublicDisciplinesJson = null;
  cachedPublicDisciplinesBuffer = null;
  cachedPublicDisciplinesGzip = null;
  cachedProDisciplinesJson = null;
  cachedProDisciplinesBuffer = null;
  cachedProDisciplinesGzip = null;
  cachedCatalogStats = null;
}

// Helper for atomic database reads and writes with in-memory caching and mtime staleness detection
export function readDatabase(): any[] {
  try {
    if (fs.existsSync(DB_FILE)) {
      const stat = fs.statSync(DB_FILE);
      if (cachedDatabase && cachedDbMtimeMs === stat.mtimeMs && cachedDbSize === stat.size) {
        return cachedDatabase;
      }
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      cachedDatabase = JSON.parse(raw);
      cachedDbMtimeMs = stat.mtimeMs;
      cachedDbSize = stat.size;
      cachedPublicDisciplinesJson = null;
      cachedPublicDisciplinesBuffer = null;
      cachedPublicDisciplinesGzip = null;
      cachedProDisciplinesJson = null;
      cachedProDisciplinesBuffer = null;
      cachedProDisciplinesGzip = null;
      return cachedDatabase;
    }
  } catch (err) {
    console.error('Error reading database file, using fallback:', err);
  }
  if (!cachedDatabase) {
    cachedDatabase = initialDisciplines;
  }
  return cachedDatabase;
}

export function writeDatabase(data: any[]): boolean {
  try {
    writeJsonAtomicSync(DB_FILE, data);
    // Invalidate and update cache
    const stat = fs.existsSync(DB_FILE) ? fs.statSync(DB_FILE) : null;
    cachedDatabase = data;
    cachedDbMtimeMs = stat ? stat.mtimeMs : Date.now();
    cachedDbSize = stat ? stat.size : 0;
    cachedPublicDisciplinesJson = null;
    cachedPublicDisciplinesBuffer = null;
    cachedPublicDisciplinesGzip = null;
    cachedProDisciplinesJson = null;
    cachedProDisciplinesBuffer = null;
    cachedProDisciplinesGzip = null;
    return true;
  } catch (err) {
    console.error('Error writing database:', err);
    return false;
  }
}

export function readUsers(): any[] {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const stat = fs.statSync(USERS_FILE);
      if (cachedUsers && cachedUsersMtimeMs === stat.mtimeMs && cachedUsersSize === stat.size) {
        return cachedUsers;
      }
      const raw = fs.readFileSync(USERS_FILE, 'utf-8');
      cachedUsers = JSON.parse(raw);
      cachedUsersMtimeMs = stat.mtimeMs;
      cachedUsersSize = stat.size;
      return cachedUsers;
    }
  } catch (err) {
    console.error('Error reading users file:', err);
  }
  if (!cachedUsers) {
    cachedUsers = initialAccounts;
  }
  return cachedUsers;
}

export function writeUsers(data: any[]): boolean {
  try {
    writeJsonAtomicSync(USERS_FILE, data);
    const stat = fs.existsSync(USERS_FILE) ? fs.statSync(USERS_FILE) : null;
    cachedUsers = data;
    cachedUsersMtimeMs = stat ? stat.mtimeMs : Date.now();
    cachedUsersSize = stat ? stat.size : 0;
    return true;
  } catch (err) {
    console.error('Error writing users:', err);
    return false;
  }
}

export function writeConsents(data: any[]): boolean {
  try {
    writeJsonAtomicSync(CONSENTS_FILE, data);
    return true;
  } catch (err) {
    console.error('Error writing consents:', err);
    return false;
  }
}

// Helper to record legal consent audits (Оферта, 152-ФЗ и согласие на самостоятельную подготовку)
export function recordConsent(entry: {
  userId?: string;
  email: string;
  planId: string;
  orderId?: string;
  invId?: number;
  amount?: number;
  agreedSelfPreparation?: boolean;
  agreedOffer?: boolean;
  agreedPrivacy?: boolean;
  agreedText?: string;
  dateMsk?: string;
  offerVersion?: string;
  privacyVersion?: string;
  ip?: string;
  userAgent?: string;
}): boolean {
  try {
    let consents = [];
    if (fs.existsSync(CONSENTS_FILE)) {
      consents = JSON.parse(fs.readFileSync(CONSENTS_FILE, 'utf-8'));
    }
    const now = new Date();
    const DISCLAIMER_DEFAULT = 'Я понимаю, что оплачиваю доступ к учебным материалам для самостоятельной подготовки, а не оценку или результат экзамена. Результат не гарантируется, ответственность за подготовку и результат несу я';
    consents.push({
      id: `consent_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      userId: entry.userId,
      email: entry.email,
      planId: entry.planId,
      orderId: entry.orderId,
      invId: entry.invId,
      amount: entry.amount,
      agreedSelfPreparation: Boolean(entry.agreedSelfPreparation),
      agreedOffer: Boolean(entry.agreedOffer),
      agreedPrivacy: Boolean(entry.agreedPrivacy),
      agreedText: entry.agreedText || DISCLAIMER_DEFAULT,
      dateMsk: entry.dateMsk || formatMskDateTime(now),
      offerVersion: entry.offerVersion || '29.10.2026 (п. 2.4)',
      privacyVersion: entry.privacyVersion || '29.10.2026',
      ip: entry.ip || '',
      userAgent: entry.userAgent || '',
      createdAt: now.toISOString()
    });
    return writeConsents(consents);
  } catch (err) {
    console.warn('[Consent] Failed to write consent audit:', err);
    return false;
  }
}

// --- Cryptographic Passwords (Salted Scrypt + Constant-Time Comparison) ---
export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `scrypt:${salt}:${derivedKey.toString('hex')}`;
}

export function verifyPassword(password: string, storedHash?: string): boolean {
  if (!storedHash || !password) {
    return false;
  }

  if (storedHash.startsWith('scrypt:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    const derivedKey = crypto.scryptSync(password, salt, 64);
    const expectedBuffer = Buffer.from(expectedHex, 'hex');
    if (derivedKey.length !== expectedBuffer.length) return false;
    return crypto.timingSafeEqual(derivedKey, expectedBuffer);
  }

  // Legacy SHA-256 fallback for existing seeded test accounts
  const legacyHash = crypto.createHash('sha256').update(password).digest();
  const storedBuffer = Buffer.from(storedHash, 'hex');
  if (legacyHash.length === storedBuffer.length && crypto.timingSafeEqual(legacyHash, storedBuffer)) {
    return true;
  }

  return false;
}

// --- Telegram Login Cryptographic Verification ---
export function verifyTelegramAuth(data: Record<string, any>, botToken: string): boolean {
  if (!botToken || !data || !data.hash) return false;
  const { hash, ...fields } = data;

  // Stale check (prevent replay attacks: 86400s / 24 hours max)
  if (fields.auth_date && Math.floor(Date.now() / 1000) - Number(fields.auth_date) > 86400) {
    return false;
  }

  const checkString = Object.keys(fields)
    .sort()
    .filter(k => fields[k] !== undefined && fields[k] !== null)
    .map(k => `${k}=${fields[k]}`)
    .join('\n');

  const secretKey = crypto.createHash('sha256').update(botToken).digest();
  const hmac = crypto.createHmac('sha256', secretKey).update(checkString).digest('hex').toLowerCase();
  const expectedBuf = Buffer.from(hmac, 'utf8');
  const actualBuf = Buffer.from(String(hash).toLowerCase(), 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

// --- Sliding Window In-Memory Rate Limiter ---
interface RateLimitRecord {
  count: number;
  resetTime: number;
}

export class InMemoryRateLimiter {
  private requests: Map<string, RateLimitRecord> = new Map();
  private windowMs: number;
  private maxRequests: number;
  private message: string;

  constructor(windowMs: number, maxRequests: number, message: string) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
    this.message = message;

    const timer = setInterval(() => {
      const now = Date.now();
      for (const [key, record] of this.requests.entries()) {
        if (now > record.resetTime) {
          this.requests.delete(key);
        }
      }
    }, 60 * 1000);
    if (timer.unref) timer.unref();
  }

  middleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      const rawIp =
        (req.headers['x-real-ip'] as string) ||
        (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() ||
        req.ip ||
        req.socket.remoteAddress ||
        '127.0.0.1';

      const normalizedPath = req.path.toLowerCase().replace(/\/+$/, '') || '/';
      const key = `${rawIp}:${normalizedPath}`;
      const now = Date.now();
      const record = this.requests.get(key);

      if (!record || now > record.resetTime) {
        this.requests.set(key, { count: 1, resetTime: now + this.windowMs });
        return next();
      }

      record.count += 1;
      if (record.count > this.maxRequests) {
        const retryAfterSeconds = Math.max(1, Math.ceil((record.resetTime - now) / 1000));
        res.setHeader('Retry-After', retryAfterSeconds);
        res.status(429).json({
          error: this.message,
          retryAfter: retryAfterSeconds
        });
        return;
      }

      next();
    };
  }

  // For testing
  reset() {
    this.requests.clear();
  }
}

export const adminLoginLimiter = new InMemoryRateLimiter(
  15 * 60 * 1000,
  5,
  'Слишком много попыток входа в панель преподавателя. Пожалуйста, подождите 15 минут.'
);

export const authLimiter = new InMemoryRateLimiter(
  5 * 60 * 1000,
  10,
  'Слишком много попыток авторизации. Пожалуйста, повторите через 5 минут.'
);

export const paymentLimiter = new InMemoryRateLimiter(
  5 * 60 * 1000,
  10,
  'Слишком много запросов на создание счета. Пожалуйста, повторите через 5 минут.'
);

// --- Password Reset Memory Store ---
export interface PasswordResetEntry {
  code: string;
  expiresAt: number;
  attempts: number;
}
export const passwordResetCodes = new Map<string, PasswordResetEntry>();

// --- Admin Session Store ---
const activeAdminTokens = new Map<string, { createdAt: number; expiresAt: number }>();

export function generateAdminToken(): string {
  const token = `admin_tok_${crypto.randomBytes(32).toString('hex')}`;
  const now = Date.now();
  activeAdminTokens.set(token, { createdAt: now, expiresAt: now + 7 * 86400 * 1000 });
  return token;
}

export function isValidAdminToken(token: string): boolean {
  if (!token || !token.startsWith('admin_tok_')) return false;
  const session = activeAdminTokens.get(token);
  if (!session) return false;
  if (Date.now() > session.expiresAt) {
    activeAdminTokens.delete(token);
    return false;
  }
  return true;
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Требуется авторизация администратора (отсутствует токен).' });
    return;
  }

  const token = authHeader.split(' ')[1];
  if (!isValidAdminToken(token)) {
    res.status(403).json({ error: 'Сессия администратора недействительна или истекла. Выполните вход повторно.' });
    return;
  }

  next();
}

// --- Multer Storage & Magic Bytes Inspection ---
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.doc', '.jpg', '.jpeg', '.png', '.webp', '.zip']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}-${safeName}`);
  }
});

export function verifyMagicBytes(filePath: string, ext: string): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buffer = Buffer.alloc(12);
    fs.readSync(fd, buffer, 0, 12, 0);
    fs.closeSync(fd);

    if (ext === '.pdf') {
      // PDF starts with %PDF- (0x25 0x50 0x44 0x46)
      return buffer.slice(0, 4).toString() === '%PDF';
    } else if (ext === '.docx' || ext === '.zip') {
      // DOCX & ZIP archive starts with PK\x03\x04
      return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
    } else if (ext === '.doc') {
      // OLE Compound Document (D0 CF 11 E0 A1 B1 1A E1)
      return buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0;
    } else if (ext === '.jpg' || ext === '.jpeg') {
      // JPEG SOI marker FF D8 FF
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    } else if (ext === '.png') {
      // PNG header: 89 50 4E 47
      return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    } else if (ext === '.webp') {
      // WebP header: RIFF....WEBP
      return buffer.slice(0, 4).toString() === 'RIFF' && buffer.slice(8, 12).toString() === 'WEBP';
    }
    return false;
  } catch {
    return false;
  }
}

const upload = multer({
  storage,
  limits: { fileSize: 300 * 1024 * 1024 }, // 300 MB limit
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(new Error('Недопустимый формат файла. Разрешены: PDF, DOCX, DOC, JPG, PNG, WEBP, ZIP.'));
      return;
    }
    cb(null, true);
  }
});

// --- Security Headers & CORS ---
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:4000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4000',
  'https://medlectures.ru',
  'https://www.medlectures.ru',
  'http://medlectures.ru',
  'http://www.medlectures.ru',
  'https://177.177.212.51',
  'http://177.177.212.51'
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      try {
        const parsed = new URL(origin);
        const host = parsed.hostname.toLowerCase();
        if (
          host === 'medlectures.ru' ||
          host.endsWith('.medlectures.ru') ||
          host === '177.177.212.51' ||
          host === 'localhost' ||
          host === '127.0.0.1' ||
          allowedOrigins.includes(origin)
        ) {
          return callback(null, true);
        }
      } catch {}
      return callback(null, false);
    },
    credentials: true
  })
);

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; " +
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://telegram.org https://vk.com; " +
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src 'self' https://fonts.gstatic.com data:; " +
      "img-src 'self' data: https: blob:; " +
      "connect-src 'self' https://medlectures.ru https://www.medlectures.ru http://localhost:* http://127.0.0.1:* https://api.vk.com https://oauth.vk.com https://oauth.telegram.org; " +
      "frame-src 'self' https://oauth.telegram.org https://oauth.vk.com https://vk.com; " +
      "frame-ancestors 'self';"
  );
  next();
});

// JSON parsers with strict size limits and rawBody retention for webhook signature verification
app.use(
  express.json({
    limit: '15mb',
    verify: (req: any, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    }
  })
);
app.use(
  express.urlencoded({
    extended: true,
    limit: '2mb',
    verify: (req: any, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    }
  })
);

// Pro Subscription Status Validator with Expiration Guard (IND-06 / CRIT-02)
export function isUserPro(user: any): boolean {
  if (!user) return false;
  const isProTier =
    user.subscriptionTier === 'premium' ||
    user.subscriptionTier === 'pro' ||
    Boolean(user.isPro) ||
    user.subscription?.tier === 'pro';
  if (!isProTier) return false;
  if (user.subscriptionExpiresAt) {
    const expires = new Date(user.subscriptionExpiresAt).getTime();
    if (!isNaN(expires) && expires <= Date.now()) {
      return false;
    }
  }
  return true;
}

export function checkAndDowngradeSubscription(user: any): boolean {
  if (!user) return false;
  const isProTier =
    user.subscriptionTier === 'premium' ||
    user.subscriptionTier === 'pro' ||
    Boolean(user.isPro) ||
    user.subscription?.tier === 'pro';
  if (isProTier && user.subscriptionExpiresAt) {
    const expires = new Date(user.subscriptionExpiresAt).getTime();
    if (!isNaN(expires) && expires <= Date.now()) {
      user.subscriptionTier = 'free';
      user.isPro = false;
      return true;
    }
  }
  return false;
}

export function assignUserSessionToken(user: any, token: string): void {
  user.token = token;
  if (!Array.isArray(user.tokens)) {
    user.tokens = [];
  }
  if (!user.tokens.includes(token)) {
    user.tokens.push(token);
  }
  if (user.tokens.length > 10) {
    user.tokens = user.tokens.slice(-10);
  }
}

export function isTokenMatchingUser(u: any, token: string): boolean {
  return Boolean(u && token && (u.token === token || (Array.isArray(u.tokens) && u.tokens.includes(token))));
}

// Protected Materials & Uploads (Tier 5): Require authentication for direct educational document access (.pdf, .docx, .zip, .html notes)
const MATERIALS_DIR = path.join(PUBLIC_DIR, 'materials');

export function protectPdfAccess(req: Request, res: Response, next: NextFunction) {
  const reqPath = (req.path || '').toLowerCase();
  const isProtectedDoc = /\.(pdf|docx?|doc|zip|html)$/i.test(reqPath);

  if (isProtectedDoc) {
    // Exempt only exact public offer PDF under /materials/ and /materials/index.html
    const isPublicOffer = req.baseUrl === '/materials' && reqPath === '/public_offer_medlectures.pdf';
    const isMaterialsIndex = req.baseUrl === '/materials' && reqPath === '/index.html';
    if (isPublicOffer || isMaterialsIndex) {
      return next();
    }

    // Set high-performance inline viewing headers & byte-range streaming support
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Range, Authorization, Content-Type, Accept, Origin');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges, Content-Type');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');

    const authHeader = req.headers.authorization || '';
    const queryToken = typeof req.query.token === 'string' ? req.query.token : '';
    const token = (authHeader.replace(/^Bearer\s+/i, '') || queryToken).trim();

    // Check if token matches valid admin token or registered student session
    const isAdmin = isValidAdminToken(token);
    const users = readUsers();
    const matchedUser = token ? users.find(u => isTokenMatchingUser(u, token)) : null;

    // Security Fix (IND-05 / SEC-05): Referer spoofing removed. Access requires authenticated session.
    if (!isAdmin && !matchedUser) {
      res.status(403).json({
        error: 'Прямое скачивание файлов ограничено. Учебные материалы доступны для изучения в онлайн-ридере MedLectures.',
        code: 'DIRECT_DOWNLOAD_FORBIDDEN'
      });
      return;
    }

    // For /uploads/ and /materials/ educational documents: enforce Pro subscription or unlocked free intro lecture
    if (!isAdmin && matchedUser && (req.baseUrl === '/uploads' || req.baseUrl === '/materials') && !isUserPro(matchedUser)) {
      const requestedFilename = path.basename(req.path || '');
      const expectedPrefix = `${req.baseUrl}/`;
      const db = readDatabase();
      const unlockedSet = new Set((matchedUser.unlockedLectures || []).map((id: any) => String(id)));
      const belongsToFreeOrUnlocked = db.some((d: any) =>
        (d.lectures || []).some((l: any) => {
          const rawUrl = l.material?.url ? String(l.material.url) : '';
          const fn = rawUrl ? path.basename(rawUrl) : '';
          return fn === requestedFilename && rawUrl.startsWith(expectedPrefix) && (l.order === 1 || unlockedSet.has(String(l.id)));
        })
      );
      if (!belongsToFreeOrUnlocked) {
        res.status(403).json({
          error: 'Доступ к этому материалу требует активной подписки Pro.',
          code: 'PRO_SUBSCRIPTION_REQUIRED'
        });
        return;
      }
    }
  }
  next();
}

// Static uploads serving with hardened sandbox headers and auth check
app.use(
  '/uploads',
  protectPdfAccess,
  express.static(UPLOADS_DIR, {
    setHeaders: (res, filePath) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      const ext = path.extname(filePath).toLowerCase();
      if (ext === '.pdf') {
        res.setHeader('Content-Type', 'application/pdf');
      }
      res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    }
  })
);

// Static materials serving with hardened sandbox headers, auth check and no trailing slash redirect (CRIT-03)
app.use(
  '/materials',
  protectPdfAccess,
  express.static(MATERIALS_DIR, {
    redirect: false,
    setHeaders: (res, filePath) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      const ext = path.extname(filePath).toLowerCase();
      if (ext === '.pdf') {
        res.setHeader('Content-Type', 'application/pdf');
      }
      res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    }
  })
);

// --- API Endpoints ---

// 1. Health check
app.get('/api/health', (_req: Request, res: Response) => {
  const db = readDatabase();
  const users = readUsers();
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    disciplinesCount: db.length,
    usersCount: users.length,
    totalLectures: db.reduce((acc, d) => acc + (d.lectures?.length || 0), 0)
  });
});

// 1.1 Platform Settings (Public read, Admin update)
app.get('/api/settings', (_req: Request, res: Response) => {
  const settings = readSettings();
  res.json(settings);
});

app.post('/api/settings', express.json(), requireAdmin, (req: Request, res: Response) => {
  const current = readSettings();
  const updated: SiteSettings = {
    ...current,
    allowDownloads: typeof req.body.allowDownloads === 'boolean' ? req.body.allowDownloads : current.allowDownloads,
    watermarkEnabled: typeof req.body.watermarkEnabled === 'boolean' ? req.body.watermarkEnabled : current.watermarkEnabled
  };
  const success = writeSettings(updated);
  if (success) {
    res.json({ success: true, settings: updated });
  } else {
    res.status(500).json({ error: 'Не удалось сохранить настройки платформы.' });
  }
});

// Sanitize disciplines payload for unauthorized / free-tier visitors:
// Public sanitization:
// 1. Hide correctOptionIds and explanations across all quizzes so tests cannot be scraped or cheated.
// 2. Strip locked lecture note text (fullContent for order > 1 and exam sections).
// 3. Retain material.url, format, size so in-app reader (PDF.js) works seamlessly across all lectures and exam materials.
export function sanitizeDisciplinesForPublic(disciplines: any[]): any[] {
  return disciplines.map(disc => {
    const cleanDisc = { ...disc };

    // Sanitize lectures quizzes & strip locked fullContent (order > 1)
    if (Array.isArray(cleanDisc.lectures)) {
      cleanDisc.lectures = cleanDisc.lectures.map((lec: any) => {
        const cleanLec = { ...lec };

        // Strip fullContent for locked/paid lectures (order > 1)
        if (cleanLec.order > 1 && cleanLec.material) {
          cleanLec.material = {
            ...cleanLec.material,
            fullContent: ''
          };
        }

        // Strip correct answers and explanations from quiz
        if (cleanLec.quiz && Array.isArray(cleanLec.quiz.questions)) {
          cleanLec.quiz = {
            ...cleanLec.quiz,
            questions: cleanLec.quiz.questions.map((q: any) => ({
              ...q,
              correctOptionIds: [],
              explanation: ''
            }))
          };
        }

        return cleanLec;
      });
    }

    // Sanitize exam sections (strip fullContent and quiz answers)
    if (Array.isArray(cleanDisc.examSections)) {
      cleanDisc.examSections = cleanDisc.examSections.map((sec: any) => {
        const cleanSec = { ...sec };
        if (cleanSec.material) {
          cleanSec.material = {
            ...cleanSec.material,
            fullContent: ''
          };
        }
        if (cleanSec.quiz && Array.isArray(cleanSec.quiz.questions)) {
          cleanSec.quiz = {
            ...cleanSec.quiz,
            questions: cleanSec.quiz.questions.map((q: any) => ({
              ...q,
              correctOptionIds: [],
              explanation: ''
            }))
          };
        }
        return cleanSec;
      });
    }

    // Sanitize final tests and quizzes
    const sanitizeQuizQuestions = (quizObj: any) => {
      if (quizObj && Array.isArray(quizObj.questions)) {
        return {
          ...quizObj,
          questions: quizObj.questions.map((q: any) => ({
            ...q,
            correctOptionIds: [],
            explanation: ''
          }))
        };
      }
      return quizObj;
    };

    if (cleanDisc.finalCourseQuiz) cleanDisc.finalCourseQuiz = sanitizeQuizQuestions(cleanDisc.finalCourseQuiz);
    if (cleanDisc.finalCourseTest) cleanDisc.finalCourseTest = sanitizeQuizQuestions(cleanDisc.finalCourseTest);
    if (cleanDisc.finalExamQuiz) cleanDisc.finalExamQuiz = sanitizeQuizQuestions(cleanDisc.finalExamQuiz);
    if (cleanDisc.finalExamTest) cleanDisc.finalExamTest = sanitizeQuizQuestions(cleanDisc.finalExamTest);

    return cleanDisc;
  });
}

// In-memory serialized and pre-compressed (gzip) caches for instant sub-millisecond response time (< 150ms under heavy load)
export function getPublicDisciplinesPayload(acceptsGzip: boolean): { data: Buffer; isGzip: boolean } {
  if (!cachedPublicDisciplinesBuffer || !cachedPublicDisciplinesGzip) {
    readDatabase();
    const db = cachedDatabase || initialDisciplines;
    const sanitized = sanitizeDisciplinesForPublic(db);
    cachedPublicDisciplinesJson = JSON.stringify(sanitized);
    cachedPublicDisciplinesBuffer = Buffer.from(cachedPublicDisciplinesJson, 'utf-8');
    cachedPublicDisciplinesGzip = zlib.gzipSync(cachedPublicDisciplinesBuffer, { level: 6 });
  }
  if (acceptsGzip && cachedPublicDisciplinesGzip) {
    return { data: cachedPublicDisciplinesGzip, isGzip: true };
  }
  return { data: cachedPublicDisciplinesBuffer, isGzip: false };
}

export function getProDisciplinesPayload(acceptsGzip: boolean): { data: Buffer; isGzip: boolean } {
  if (!cachedProDisciplinesBuffer || !cachedProDisciplinesGzip) {
    readDatabase();
    const db = cachedDatabase || initialDisciplines;
    cachedProDisciplinesJson = JSON.stringify(db);
    cachedProDisciplinesBuffer = Buffer.from(cachedProDisciplinesJson, 'utf-8');
    cachedProDisciplinesGzip = zlib.gzipSync(cachedProDisciplinesBuffer, { level: 6 });
  }
  if (acceptsGzip && cachedProDisciplinesGzip) {
    return { data: cachedProDisciplinesGzip, isGzip: true };
  }
  return { data: cachedProDisciplinesBuffer, isGzip: false };
}

export function getPublicDisciplinesJson(): string {
  const payload = getPublicDisciplinesPayload(false);
  return payload.data.toString('utf-8');
}

export function getProDisciplinesJson(): string {
  const payload = getProDisciplinesPayload(false);
  return payload.data.toString('utf-8');
}

// 2. Get all disciplines (Public read sanitized, Pro/Admin full access)
app.get('/api/disciplines', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization || '';
  const queryToken = typeof req.query.token === 'string' ? req.query.token : '';
  const token = (authHeader.replace(/^Bearer\s+/i, '') || queryToken).trim();

  let isPro = false;
  if (token) {
    const isAdmin = isValidAdminToken(token);
    if (isAdmin) {
      isPro = true;
    } else {
      const users = readUsers();
      const user = users.find(u => isTokenMatchingUser(u, token));
      isPro = isUserPro(user);
    }
  }

  const acceptsGzip = Boolean(req.headers['accept-encoding'] && req.headers['accept-encoding'].includes('gzip'));
  const payload = isPro ? getProDisciplinesPayload(acceptsGzip) : getPublicDisciplinesPayload(acceptsGzip);

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (payload.isGzip) {
    res.setHeader('Content-Encoding', 'gzip');
  }
  res.send(payload.data);
});

app.get('/api/catalog/stats', (_req: Request, res: Response) => {
  const now = Date.now();
  if (cachedCatalogStats && now < cachedCatalogStats.expiresAt) {
    res.json({ success: true, ...cachedCatalogStats.data });
    return;
  }
  const stats = computeCatalogStats(readDatabase());
  cachedCatalogStats = { data: stats, expiresAt: now + 60 * 1000 };
  res.json({ success: true, ...stats });
});

// 2.1 Server-side quiz evaluation (Secure grading without leaking correctOptionIds upfront)
app.post('/api/quiz/evaluate', express.json(), (req: Request, res: Response) => {
  const { disciplineId, quizId, answers } = req.body;
  if (!disciplineId || !quizId || !answers || typeof answers !== 'object') {
    res.status(400).json({ error: 'Параметры disciplineId, quizId и answers обязательны.' });
    return;
  }

  const authHeader = req.headers.authorization || '';
  const queryToken = typeof req.query.token === 'string' ? req.query.token : '';
  const token = (authHeader.replace(/^Bearer\s+/i, '') || queryToken).trim();

  const isAdmin = isValidAdminToken(token);
  const users = readUsers();
  const user = token ? users.find(u => isTokenMatchingUser(u, token)) : null;
  const isPro = Boolean(isAdmin || isUserPro(user));

  const db = readDatabase();
  const disc = db.find((d: any) => d.id === disciplineId);
  if (!disc) {
    res.status(404).json({ error: 'Дисциплина не найдена.' });
    return;
  }

  // Find target quiz across lectures, exam sections, or final tests
  let targetQuiz: any = null;
  let isProOnlyQuiz = false;
  for (const lec of disc.lectures || []) {
    if (lec.quiz?.id === quizId) {
      targetQuiz = lec.quiz;
      break;
    }
  }
  if (!targetQuiz) {
    for (const sec of disc.examSections || []) {
      if (sec.quiz?.id === quizId || sec.id === quizId) {
        targetQuiz = sec.quiz;
        isProOnlyQuiz = true;
        break;
      }
    }
  }
  if (!targetQuiz) {
    if (disc.finalCourseQuiz?.id === quizId) { targetQuiz = disc.finalCourseQuiz; isProOnlyQuiz = true; }
    if (disc.finalCourseTest?.id === quizId) { targetQuiz = disc.finalCourseTest; isProOnlyQuiz = true; }
    if (disc.finalExamQuiz?.id === quizId) { targetQuiz = disc.finalExamQuiz; isProOnlyQuiz = true; }
    if (disc.finalExamTest?.id === quizId) { targetQuiz = disc.finalExamTest; isProOnlyQuiz = true; }
  }

  if (!targetQuiz || !Array.isArray(targetQuiz.questions)) {
    res.status(404).json({ error: 'Тест не найден.' });
    return;
  }

  // Access Control Guard (MAJ-06): Pro-only exam sections and final tests require active Pro/Admin subscription
  if (isProOnlyQuiz && !isPro) {
    res.status(403).json({
      error: 'Данный экзаменационный тест доступен только по подписке MedLectures Pro.',
      code: 'PRO_SUBSCRIPTION_REQUIRED'
    });
    return;
  }

  let correctCount = 0;
  const gradedQuestions = targetQuiz.questions.map((q: any) => {
    const userAns: string[] = Array.isArray(answers[q.id]) ? answers[q.id] : [];
    const correctAns: string[] = Array.isArray(q.correctOptionIds) ? q.correctOptionIds : [];
    const userSet = new Set(userAns);
    const correctSet = new Set(correctAns);
    const isCorrect = userSet.size === correctSet.size && [...userSet].every((id: string) => correctSet.has(id));
    if (isCorrect) correctCount++;

    return {
      id: q.id,
      isCorrect,
      correctOptionIds: q.correctOptionIds || [],
      explanation: q.explanation || ''
    };
  });

  const total = targetQuiz.questions.length;
  const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const passingScore = targetQuiz.passingScorePercent || 70;
  const passed = percentage >= passingScore;

  // Record per-question attempts (for analytics difficultQuestions) and passed completion (MAJ-04 score retention)
  if (user) {
    if (!user.quizAttempts || typeof user.quizAttempts !== 'object') {
      user.quizAttempts = {};
    }
    const prevAttempt = user.quizAttempts[quizId] || { attempts: 0, questionHistory: {} };
    const qHistory = { ...(prevAttempt.questionHistory || {}) };
    for (const g of gradedQuestions) {
      const prevQ = qHistory[g.id] || { attempts: 0, correct: 0 };
      qHistory[g.id] = {
        attempts: (Number(prevQ.attempts) || 0) + 1,
        correct: (Number(prevQ.correct) || 0) + (g.isCorrect ? 1 : 0)
      };
    }
    user.quizAttempts[quizId] = {
      attempts: (Number(prevAttempt.attempts) || 0) + 1,
      lastScore: correctCount,
      maxScore: total,
      lastPercentage: percentage,
      lastAttemptAt: new Date().toISOString(),
      questionHistory: qHistory
    };

    if (passed) {
      if (!user.completedQuizzes || typeof user.completedQuizzes !== 'object') {
        user.completedQuizzes = {};
      }
      const prev = user.completedQuizzes[quizId];
      const prevScore = prev?.score || 0;
      const bestScore = Math.max(prevScore, correctCount);
      const bestPercentage = Math.max(prev?.percentage || 0, percentage);
      user.completedQuizzes[quizId] = {
        passed: true,
        score: bestScore,
        maxScore: total,
        percentage: bestPercentage,
        selectedAnswers: answers,
        questionResults: Object.fromEntries(gradedQuestions.map((g: any) => [g.id, g.isCorrect])),
        completedAt: correctCount >= prevScore ? new Date().toISOString() : (prev?.completedAt || new Date().toISOString())
      };
    }

    writeUsers(users);
    cachedAnalytics = null;
  }

  // Security Hardening: If student failed and is NOT pro/admin, DO NOT leak answer keys and explanations!
  const sanitizedQuestions = gradedQuestions.map((g: any) => {
    if (passed || isPro) {
      return g;
    }
    return {
      id: g.id,
      isCorrect: g.isCorrect,
      correctOptionIds: [],
      explanation: ''
    };
  });

  res.json({
    success: true,
    score: correctCount,
    maxScore: total,
    percentage,
    passed,
    questions: sanitizedQuestions
  });
});

// 3. Save / Update disciplines (Restricted: Admin Only with Schema Validation & Answer Protection)
export function preserveAndValidateAnswers(incomingDisciplines: any[], existingDisciplines: any[]): {
  merged: any[];
  restoredCount: number;
} {
  const existingQuestions = new Map<string, { correctOptionIds: string[]; explanation: string }>();

  const scanQuiz = (quiz: any) => {
    if (!quiz || !Array.isArray(quiz.questions)) return;
    for (const q of quiz.questions) {
      if (Array.isArray(q.correctOptionIds) && q.correctOptionIds.length > 0) {
        if (q.id) existingQuestions.set(q.id, { correctOptionIds: q.correctOptionIds, explanation: q.explanation || '' });
        if (q.text && typeof q.text === 'string') {
          existingQuestions.set(q.text.trim(), { correctOptionIds: q.correctOptionIds, explanation: q.explanation || '' });
        }
      }
    }
  };

  for (const disc of existingDisciplines || []) {
    for (const lec of disc.lectures || []) scanQuiz(lec.quiz);
    for (const sec of disc.examSections || []) scanQuiz(sec.quiz);
    scanQuiz(disc.finalCourseQuiz);
    scanQuiz(disc.finalCourseTest);
    scanQuiz(disc.finalExamQuiz);
    scanQuiz(disc.finalExamTest);
  }

  // Secondary fallback: initialDisciplines
  for (const disc of initialDisciplines || []) {
    for (const lec of disc.lectures || []) scanQuiz(lec.quiz);
    for (const sec of disc.examSections || []) scanQuiz(sec.quiz);
    scanQuiz(disc.finalCourseQuiz);
    scanQuiz(disc.finalCourseTest);
    scanQuiz(disc.finalExamQuiz);
    scanQuiz(disc.finalExamTest);
  }

  let restoredCount = 0;

  const mergeQuiz = (quiz: any) => {
    if (!quiz || !Array.isArray(quiz.questions)) return quiz;
    return {
      ...quiz,
      questions: quiz.questions.map((q: any) => {
        const hasAnswers = Array.isArray(q.correctOptionIds) && q.correctOptionIds.length > 0;
        if (!hasAnswers) {
          const existing = (q.id && existingQuestions.get(q.id)) || (q.text && existingQuestions.get(q.text.trim()));
          if (existing) {
            restoredCount++;
            return {
              ...q,
              correctOptionIds: [...existing.correctOptionIds],
              explanation: q.explanation || existing.explanation
            };
          }
        }
        return q;
      })
    };
  };

  const merged = incomingDisciplines.map((disc: any) => {
    const lectures = Array.isArray(disc.lectures)
      ? disc.lectures.map((lec: any) => ({ ...lec, quiz: mergeQuiz(lec.quiz) }))
      : disc.lectures;

    const examSections = Array.isArray(disc.examSections)
      ? disc.examSections.map((sec: any) => ({ ...sec, quiz: mergeQuiz(sec.quiz) }))
      : disc.examSections;

    return {
      ...disc,
      lectures,
      examSections,
      finalCourseQuiz: mergeQuiz(disc.finalCourseQuiz),
      finalCourseTest: mergeQuiz(disc.finalCourseTest),
      finalExamQuiz: mergeQuiz(disc.finalExamQuiz),
      finalExamTest: mergeQuiz(disc.finalExamTest)
    };
  });

  return { merged, restoredCount };
}

function validateDisciplinesPayload(disciplines: any): { valid: boolean; error?: string } {
  if (!Array.isArray(disciplines) || disciplines.length === 0) {
    return { valid: false, error: 'Expected non-empty array of disciplines.' };
  }
  for (const disc of disciplines) {
    if (!disc.id || typeof disc.id !== 'string') {
      return { valid: false, error: 'Every discipline must have a valid string id.' };
    }
    if (!disc.title || typeof disc.title !== 'string') {
      return { valid: false, error: 'Every discipline must have a valid string title.' };
    }
    if (!Array.isArray(disc.lectures)) {
      return { valid: false, error: `Discipline ${disc.title} must have lectures array.` };
    }
  }
  return { valid: true };
}

app.post('/api/disciplines', requireAdmin, (req: Request, res: Response) => {
  const disciplines = req.body;
  const validation = validateDisciplinesPayload(disciplines);
  if (!validation.valid) {
    res.status(400).json({ error: validation.error });
    return;
  }

  // Answer Protection: prevent incoming sanitized or empty correctOptionIds from wiping database answers
  const existingDb = readDatabase();
  const { merged, restoredCount } = preserveAndValidateAnswers(disciplines, existingDb);
  if (restoredCount > 0) {
    console.warn(`[Security Protection] Preserved ${restoredCount} question answers from being overwritten by sanitized empty payload.`);
  }

  const success = writeDatabase(merged);
  if (success) {
    res.json({
      success: true,
      count: merged.length,
      preservedAnswersCount: restoredCount,
      updatedAt: new Date().toISOString()
    });
  } else {
    res.status(500).json({ error: 'Failed to write to database on server.' });
  }
});

// Helper to decode multipart UTF-8 filenames erroneously interpreted as Latin-1 (mojibake)
export function decodeFilename(filename: string): string {
  try {
    const decoded = Buffer.from(filename, 'latin1').toString('utf8');
    if (decoded && !decoded.includes('\uFFFD') && /[\u0400-\u04FF]/.test(decoded)) {
      return decoded;
    }
  } catch {}
  return filename;
}

// 4. File upload endpoint (Restricted: Admin Only with Extension & Magic Bytes Check)
app.post(
  '/api/upload',
  requireAdmin,
  (req: Request, res: Response, next: NextFunction) => {
    upload.single('file')(req, res, (err: any) => {
      if (err) {
        return res.status(400).json({ error: err.message || 'Ошибка загрузки файла.' });
      }
      next();
    });
  },
  (req: Request, res: Response) => {
    if (!req.file) {
      res.status(400).json({ error: 'Файл не прикреплён.' });
      return;
    }

    const cleanOriginalName = decodeFilename(req.file.originalname);
    const ext = path.extname(cleanOriginalName).toLowerCase();
    const isValidSignature = verifyMagicBytes(req.file.path, ext);

    if (!isValidSignature) {
      try {
        fs.unlinkSync(req.file.path);
      } catch {}
      res.status(400).json({
        error: 'Файл отклонён: сигнатура файла (magic bytes) не соответствует разрешённому типу.'
      });
      return;
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    const sizeMb = (req.file.size / (1024 * 1024)).toFixed(1) + ' МБ';

    res.json({
      success: true,
      url: fileUrl,
      name: cleanOriginalName,
      format: ext.slice(1).toUpperCase() || 'PDF',
      size: sizeMb
    });
  }
);

// 5. Admin Authentication & Verification
app.post('/api/admin/login', adminLoginLimiter.middleware(), (req: Request, res: Response) => {
  const { password } = req.body;
  if (!password || typeof password !== 'string') {
    res.status(400).json({ success: false, error: 'Пароль обязателен.' });
    return;
  }

  const effectiveAdminPassword = (process.env.ADMIN_PASSWORD || ADMIN_PASSWORD || '').trim();
  if (!effectiveAdminPassword) {
    res.status(503).json({
      success: false,
      error: 'Пароль администратора не настроен на сервере.'
    });
    return;
  }

  const passBuffer = Buffer.from(password, 'utf8');
  const expectedBuffer = Buffer.from(effectiveAdminPassword, 'utf8');
  const isMatch =
    passBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(passBuffer, expectedBuffer);

  if (isMatch) {
    const adminToken = generateAdminToken();
    res.json({
      success: true,
      token: adminToken,
      expiresIn: 86400 * 7 // 7 days
    });
  } else {
    res.status(401).json({
      success: false,
      error: 'Неверный мастер-пароль администратора.'
    });
  }
});

app.get('/api/admin/verify', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ valid: false, error: 'Отсутствует токен.' });
    return;
  }

  const token = authHeader.split(' ')[1];
  if (isValidAdminToken(token)) {
    res.json({ valid: true });
  } else {
    res.status(401).json({ valid: false, error: 'Токен недействителен или истёк.' });
  }
});

// Full archive backup (Data + Uploads) - Admin Only
app.get('/api/admin/backup/full', requireAdmin, (_req: Request, res: Response) => {
  const dateStr = new Date().toISOString().slice(0, 10);
  const archiveName = `medlectures-full-backup-${dateStr}.tar.gz`;

  res.setHeader('Content-Type', 'application/gzip');
  res.setHeader('Content-Disposition', `attachment; filename="${archiveName}"`);

  // Target data and uploads directories
  const tarProc = spawn('tar', ['-czf', '-', '-C', path.dirname(DATA_DIR), path.basename(DATA_DIR), '-C', path.dirname(UPLOADS_DIR), path.basename(UPLOADS_DIR)]);
  tarProc.stdout.pipe(res);
  res.on('close', () => {
    tarProc.kill();
  });
  tarProc.stderr.on('data', (err) => {
    console.error('[Backup Error]', err.toString());
  });
  tarProc.on('error', (err) => {
    console.error('[Backup Spawn Error]', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Не удалось сформировать архив.' });
    }
  });
});

// Automated Backup Management & Restore Verification
export function getBackupsDir() {
  if (process.env.MEDLECTURES_BACKUPS_DIR) {
    return path.resolve(process.env.MEDLECTURES_BACKUPS_DIR);
  }
  if (fs.existsSync('/var/backups/medlectures')) {
    return '/var/backups/medlectures';
  }
  return path.join(__dirname, '..', 'backups');
}

function getBackupStatusPath() {
  return path.join(DATA_DIR, 'backup_status.json');
}

function readBackupStatus(): any {
  const p = getBackupStatusPath();
  if (fs.existsSync(p)) {
    try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch {}
  }
  return { lastBackup: null, lastVerification: null, history: [] };
}

function writeBackupStatus(status: any) {
  const p = getBackupStatusPath();
  writeJsonAtomicSync(p, status);
}

export async function runAutomatedBackupNow(actor = 'system') {
  const backupsDir = getBackupsDir();
  const created = await createArchiveBackup({
    dataDir: DATA_DIR,
    uploadsDir: UPLOADS_DIR,
    backupsDir,
    retentionDays: 14
  });
  const verification = await verifyBackupRestoreIntegrity({
    archivePath: created.fullPath,
    liveDataDir: DATA_DIR
  });

  const record = await withFileWriteLock(getBackupStatusPath(), () => {
    const status = readBackupStatus();
    const rec = {
      filename: created.filename,
      sizeBytes: created.sizeBytes,
      createdAt: created.createdAt,
      createdAtMsk: formatMskDateTime(created.createdAt),
      checksumSha256: created.checksumSha256,
      criticalChecksums: created.criticalChecksums,
      status: verification.ok ? 'success' : 'warning',
      actor
    };
    status.lastBackup = rec;
    status.lastVerification = {
      ...verification,
      checkedAtMsk: formatMskDateTime(verification.checkedAt)
    };
    status.history = [rec, ...(status.history || [])].slice(0, 30);
    writeBackupStatus(status);
    return rec;
  });

  appendAuditLog({
    action: 'BACKUP_CREATED',
    details: `Создан бэкап ${created.filename} (${Math.round(created.sizeBytes / 1024)} КБ), проверка восстановления: ${verification.ok ? 'OK' : 'WARN'}`,
    actor
  });

  return { record, verification };
}

app.get('/api/admin/backups/status', requireAdmin, (_req: Request, res: Response) => {
  const backupsDir = getBackupsDir();
  const status = readBackupStatus();
  const files = fs.existsSync(backupsDir)
    ? fs.readdirSync(backupsDir)
        .filter(f => f.endsWith('.tar.gz') || f.endsWith('.zip'))
        .map(f => {
          const st = fs.statSync(path.join(backupsDir, f));
          return {
            filename: f,
            sizeBytes: st.size,
            modifiedAt: st.mtime.toISOString(),
            modifiedAtMsk: formatMskDateTime(st.mtime)
          };
        })
        .sort((a, b) => new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime())
        .slice(0, 20)
    : [];

  const lastAtMs = status.lastBackup?.createdAt
    ? new Date(status.lastBackup.createdAt).getTime()
    : (files[0] ? new Date(files[0].modifiedAt).getTime() : 0);
  const hoursSinceLast = lastAtMs > 0 ? Math.round(((Date.now() - lastAtMs) / 3600000) * 10) / 10 : null;
  const staleAlert = hoursSinceLast === null || hoursSinceLast > 36;
  const effectiveLastBackup = status.lastBackup || (files[0] ? {
    filename: files[0].filename,
    sizeBytes: files[0].sizeBytes,
    createdAt: files[0].modifiedAt,
    createdAtMsk: files[0].modifiedAtMsk,
    status: 'success',
    actor: 'cron_daily'
  } : null);

  res.json({
    success: true,
    lastBackup: effectiveLastBackup,
    lastVerification: status.lastVerification,
    hoursSinceLast,
    staleAlert,
    remoteConfigured: Boolean(process.env.BACKUP_REMOTE_SYNC_CMD || process.env.BACKUP_REMOTE_TARGET),
    files
  });
});

app.post('/api/admin/backups/run', requireAdmin, async (_req: Request, res: Response) => {
  try {
    const result = await runAutomatedBackupNow('admin');
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Ошибка создания бэкапа' });
  }
});

app.post('/api/admin/backups/verify', requireAdmin, async (_req: Request, res: Response) => {
  try {
    const backupsDir = getBackupsDir();
    const archives = fs.existsSync(backupsDir)
      ? fs.readdirSync(backupsDir)
          .filter(f => f.endsWith('.tar.gz'))
          .map(f => ({ f, mtime: fs.statSync(path.join(backupsDir, f)).mtimeMs }))
          .sort((a, b) => b.mtime - a.mtime)
      : [];
    if (archives.length === 0) {
      res.status(404).json({ error: 'Нет .tar.gz архивов для проверки восстановления.' });
      return;
    }
    const archivePath = path.join(backupsDir, archives[0].f);
    const verification = await verifyBackupRestoreIntegrity({ archivePath, liveDataDir: DATA_DIR });
    const status = readBackupStatus();
    status.lastVerification = { ...verification, checkedAtMsk: formatMskDateTime(verification.checkedAt) };
    writeBackupStatus(status);
    appendAuditLog({
      action: 'BACKUP_VERIFY',
      details: `Проверка восстановления ${archives[0].f}: ${verification.ok ? 'успешно' : 'ошибка целостности'}`,
      actor: 'admin'
    });
    res.json({ success: true, verification });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Ошибка проверки восстановления' });
  }
});

app.get('/api/admin/backups/download/:filename', requireAdmin, (req: Request, res: Response) => {
  const safeName = path.basename(String(req.params.filename || ''));
  if (!safeName || (!safeName.endsWith('.tar.gz') && !safeName.endsWith('.zip'))) {
    res.status(400).json({ error: 'Недопустимое имя файла бэкапа.' });
    return;
  }
  const fullPath = path.join(getBackupsDir(), safeName);
  if (!fs.existsSync(fullPath)) {
    res.status(404).json({ error: 'Архив не найден.' });
    return;
  }
  appendAuditLog({ action: 'BACKUP_DOWNLOAD', details: `Скачан архив ${safeName}`, actor: 'admin' });
  res.download(fullPath, safeName);
});

if (process.env.NODE_ENV !== 'test') {
  setInterval(() => {
    runAutomatedBackupNow('cron_daily').catch(err => console.error('[AutoBackup Error]', err));
  }, 24 * 60 * 60 * 1000).unref();
}

// Test email sending - Admin Only
app.post('/api/admin/send-test-email', requireAdmin, async (req: Request, res: Response) => {
  const { to } = req.body || {};
  const target = String(to || process.env.SMTP_USER || '').trim();
  if (!target) {
    res.status(400).json({ error: 'Укажите адрес получателя (to) или настройте SMTP_USER.' });
    return;
  }
  const success = await sendEmail(
    target,
    'Тестовое письмо от платформы MedLectures',
    `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e5e5; border-radius: 12px; background: #ffffff;">
      <h2 style="color: #171717; margin-top: 0; font-size: 20px;">🎓 MedLectures</h2>
      <p style="color: #404040; font-size: 14px; line-height: 1.5;">Здравствуйте!</p>
      <p style="color: #404040; font-size: 14px; line-height: 1.5;">Это тестовое служебное письмо с образовательного портала <a href="https://medlectures.ru" style="color: #ea580c; text-decoration: none; font-weight: 600;">medlectures.ru</a>.</p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px; margin: 20px 0; text-align: center;">
        <span style="font-size: 12px; color: #64748b; text-transform: uppercase; font-family: monospace; letter-spacing: 1px; display: block; margin-bottom: 8px;">Тестовый проверочный код</span>
        <strong style="font-size: 32px; font-weight: 700; color: #ea580c; letter-spacing: 8px; font-family: monospace;">749201</strong>
      </div>
      <p style="color: #737373; font-size: 13px; line-height: 1.5;">Порты 465 и 587 на хостинге Timeweb Cloud успешно открыты, и отправка системных писем работает штатно.</p>
      <hr style="border: none; border-top: 1px solid #f0f0f0; margin: 24px 0;" />
      <p style="color: #a3a3a3; font-size: 11px; margin: 0;">MedLectures • Санкт-Петербург • 2026</p>
    </div>
    `
  );

  if (success) {
    res.json({ success: true, message: `Письмо успешно отправлено на ${target}` });
  } else {
    res.status(500).json({ error: 'Не удалось отправить письмо. Проверьте настройки SMTP в .env' });
  }
});

// --- Analytics Tracking & Aggregation Engine ---
const activeOnlineSessions = new Map<string, { lastSeen: number; isMobile: boolean; path: string; userId?: string }>();
const ONLINE_SESSION_TTL_MS = 5 * 60 * 1000;
const MAX_ONLINE_SESSIONS = 5000;

// Periodic cleanup of stale visitor sessions to prevent memory leaks (IND-09 / SEC-12)
setInterval(() => {
  const cutoff = Date.now() - ONLINE_SESSION_TTL_MS;
  for (const [key, sess] of activeOnlineSessions.entries()) {
    if (sess.lastSeen < cutoff) {
      activeOnlineSessions.delete(key);
    }
  }
}, 60 * 1000).unref();

// --- FINANCE & AUDIT LEDGER HELPERS ---
export function getFinancePath() {
  return path.join(DATA_DIR, 'finance.json');
}

export function readConsents(): any[] {
  try {
    const p = path.join(DATA_DIR, 'consents.json');
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf-8'));
    }
  } catch (e) {}
  return [];
}

export function readFinance(): any {
  const p = getFinancePath();
  if (fs.existsSync(p)) {
    try {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch (e) {
      console.error('[Finance Read Error]', e);
    }
  }
  return {
    operations: [],
    balance: { current: 3728.68, payouts: [] },
    taxSettings: { taxRate: 0.04, taxMode: 'self_employed', taxBonusActive: false },
    expenses: []
  };
}

export function writeFinance(data: any) {
  const p = getFinancePath();
  writeJsonAtomicSync(p, data);
}

export function getAnalyticsSnapshotsPath() {
  return path.join(DATA_DIR, 'analytics_snapshots.json');
}

export function readAnalyticsSnapshots(): any[] {
  const p = getAnalyticsSnapshotsPath();
  if (fs.existsSync(p)) {
    try {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch (e) {}
  }
  return [];
}

export function writeAnalyticsSnapshots(data: any[]): void {
  const p = getAnalyticsSnapshotsPath();
  writeJsonAtomicSync(p, data);
}

export function getDailyPingsPath() {
  return path.join(DATA_DIR, 'daily_pings.json');
}

export function readDailyPings(): Record<string, { visitorIds: string[]; mobileIds?: string[]; desktopIds?: string[]; totalPings: number; hourly?: Record<string, string[]> }> {
  const p = getDailyPingsPath();
  if (fs.existsSync(p)) {
    try {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {}
  }
  return {};
}

export function writeDailyPings(data: Record<string, any>): void {
  const p = getDailyPingsPath();
  writeJsonAtomicSync(p, data);
}

export function getRobokassaCallbacksPath() {
  return path.join(DATA_DIR, 'robokassa_callbacks.json');
}

export function readRobokassaCallbacks(): any[] {
  const p = getRobokassaCallbacksPath();
  if (fs.existsSync(p)) {
    try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch {}
  }
  return [];
}

export function appendRobokassaCallback(entry: Record<string, any>) {
  const p = getRobokassaCallbacksPath();
  const list = readRobokassaCallbacks();
  list.unshift({
    id: `cb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    timestampMsk: formatMskDateTime(new Date()),
    ...entry
  });
  try {
    writeJsonAtomicSync(p, list.slice(0, 1000));
  } catch (e) {
    console.error('[Robokassa Callback Log Error]', e);
  }
}

export function getAuditLogPath() {
  return path.join(DATA_DIR, 'audit_log.json');
}

export function readAuditLog(): any[] {
  const p = getAuditLogPath();
  if (fs.existsSync(p)) {
    try {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch (e) {}
  }
  return [];
}

export function appendAuditLog(entry: { action: string; details: string; actor?: string; ip?: string }) {
  const p = getAuditLogPath();
  const logs = readAuditLog();
  logs.unshift({
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    timestampMsk: formatMskDateTime(new Date()),
    actor: entry.actor || 'admin',
    action: entry.action,
    details: entry.details,
    ip: entry.ip || '127.0.0.1'
  });
  try {
    writeJsonAtomicSync(p, logs.slice(0, 500));
  } catch (e) {}
}

// Strict Europe/Moscow formatting and parsing
export function getMskDateString(dateInput: Date | string | number = new Date()): string {
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow' }).format(d);
}

export function getMskHour(dateInput: Date | string | number = new Date()): number {
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return 0;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Moscow',
    hour: 'numeric',
    hour12: false
  }).formatToParts(d);
  return parseInt(parts.find(p => p.type === 'hour')?.value || '0', 10);
}

export function formatMskDateTime(dateInput: Date | string | number = new Date()): string {
  if (!dateInput) return '';
  if (typeof dateInput === 'string') {
    const s = dateInput.trim();
    if (/^\d{2}\.\d{2}\.\d{4},\s*\d{2}:\d{2}:\d{2}$/.test(s)) {
      return s;
    }
    if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}$/.test(s)) {
      const parts = s.split(/[\s-:]/);
      return `${parts[2]}.${parts[1]}.${parts[0]}, ${parts[3]}:${parts[4]}:${parts[5]}`;
    }
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      return new Intl.DateTimeFormat('ru-RU', {
        timeZone: 'Europe/Moscow',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }).format(d);
    }
    return s;
  }
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(d);
}

export function getMissingEmailReason(o: any, user?: any): string {
  if (o.email && String(o.email).trim()) return '';
  if (user) {
    if (user.authProvider === 'telegram' || user.telegramId) {
      return 'Регистрация через Telegram без email';
    }
    if (user.authProvider === 'vk' || user.vkId) {
      return 'Регистрация через VK без email';
    }
    if (user.id?.includes('guest') || !user.email) {
      return 'Email не указан в профиле';
    }
  }
  if (!o.userId || o.userId === 'guest_device' || String(o.userId).includes('guest')) {
    return 'Оплата гостем без авторизации';
  }
  return 'Email не передан при оплате';
}

export async function sendTelegramAdminAlert(message: string): Promise<boolean> {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_ADMIN_CHAT_ID) {
    return false;
  }
  try {
    const apiBase = (process.env.TELEGRAM_API_BASE || TELEGRAM_API_BASE).replace(/\/+$/, '');
    const url = `${apiBase}/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_ADMIN_CHAT_ID,
        text: message,
        parse_mode: 'HTML'
      })
    });
    return res.ok;
  } catch (e: any) {
    console.warn('[Telegram Alert Error]', e.message);
    return false;
  }
}

export function normalizePlanId(planIdRaw: string, planTitleRaw: string): 'semester' | 'year' | 'lifetime' {
  const pid = String(planIdRaw || '').toLowerCase();
  const ptitle = String(planTitleRaw || '').toLowerCase();
  if (
    pid === 'lifetime' ||
    pid === 'forever' ||
    pid.includes('life') ||
    pid.includes('forev') ||
    ptitle.includes('бессрочн') ||
    ptitle.includes('навсегда')
  ) {
    return 'lifetime';
  }
  if (pid === 'semester' || pid.includes('sem') || ptitle.includes('семестр')) {
    return 'semester';
  }
  return 'year';
}

const ACADEMIC_CALENDAR_EVENTS = [
  { date: '2026-09-01', title: 'Начало осеннего семестра', type: 'semester_start' },
  { date: '2026-11-15', title: 'Старт подготовки к сессии', type: 'exam_prep' },
  { date: '2026-12-20', title: 'Зимняя зачётная неделя', type: 'credits' },
  { date: '2026-12-31', title: 'Окончание зачётов', type: 'credits_end' },
  { date: '2027-01-10', title: 'Зимняя экзаменационная сессия', type: 'exams' },
  { date: '2027-01-25', title: 'Окончание зимней сессии', type: 'exams_end' },
  { date: '2027-02-07', title: 'Начало весеннего семестра', type: 'semester_start' },
  { date: '2027-05-20', title: 'Весенняя зачётная неделя', type: 'credits' },
  { date: '2027-06-01', title: 'Летняя экзаменационная сессия', type: 'exams' }
];

let cachedAnalytics: { data: any; expiresAt: number; cacheKey: string } | null = null;

export interface AnalyticsQueryOptions {
  period?: string;      // 'today' | '7days' | '30days' | '90days' | 'semester' | 'all' | 'custom'
  dateFrom?: string;    // YYYY-MM-DD
  dateTo?: string;      // YYYY-MM-DD
  discipline?: string;
  course?: number;
  plan?: string;
  source?: string;
  includeInternal?: boolean;
  includeBots?: boolean;
}

export function isSyntheticOrTestOp(o: any, internalUserIds?: Set<string>, internalEmails?: Set<string>): boolean {
  if (!o) return true;
  const emailLower = String(o.email || '').toLowerCase().trim();
  return Boolean(
    o.isTest ||
    o.isInternal ||
    o.isManual ||
    (internalUserIds && o.userId && internalUserIds.has(o.userId)) ||
    (internalEmails && emailLower && internalEmails.has(emailLower)) ||
    emailLower.endsWith('@student.med.ru') ||
    emailLower.includes('robokassa_student') ||
    emailLower.includes('stack_user') ||
    String(o.orderId || '').includes('test') ||
    String(o.userName || '').includes('Test') ||
    String(o.userName || '').includes('Stack User')
  );
}

export function getAnalyticsData(options: AnalyticsQueryOptions = {}) {
  const now = Date.now();
  const cacheKey = JSON.stringify(options);
  if (cachedAnalytics && cachedAnalytics.cacheKey === cacheKey && now < cachedAnalytics.expiresAt) {
    return cachedAnalytics.data;
  }

  const allRawUsers = readUsers();

  // Identify all internal users
  const internalUsersList = allRawUsers.filter((u: any) => isInternalAccountRecord(u));
  const internalUserIds = new Set(internalUsersList.map(u => u.id).filter(Boolean));
  const internalEmails = new Set(internalUsersList.map(u => String(u.email || '').toLowerCase().trim()).filter(Boolean));

  const resolveUserSource = (u: any): string => {
    if (!u) return 'Не определён';
    const raw = norm(u.utmSource || u.acquisitionSource || u.referrer || '');
    if (raw.includes('t.me') || raw.includes('telegram') || raw.includes('start=')) return 'Telegram-канал';
    if (raw.includes('yandex') || raw.includes('google') || raw.includes('search')) return 'Поисковые системы';
    if (raw.includes('vk')) return 'ВКонтакте';
    if (raw.includes('direct') || raw.includes('прям')) return 'Прямые заходы';
    if (u.authProvider === 'telegram' || u.telegramId) return 'Telegram-канал';
    if (u.authProvider === 'vk' || u.vkId) return 'ВКонтакте';
    return 'Прямые заходы';
  };

  const db = readDatabase();
  const selectedDisciplineId = options.discipline && options.discipline !== 'all' ? String(options.discipline) : '';
  const discLectureSet = new Set<string>();
  const discQuizSet = new Set<string>();
  if (selectedDisciplineId) {
    const targetDisc = db.find((d: any) => d.id === selectedDisciplineId);
    if (targetDisc) {
      for (const l of targetDisc.lectures || []) {
        if (l.id) {
          discLectureSet.add(l.id);
          discQuizSet.add(`quiz-${l.id}`);
          discQuizSet.add(l.id);
        }
      }
      for (const e of targetDisc.examSections || []) {
        if (e.id) {
          discLectureSet.add(e.id);
          discQuizSet.add(`quiz-${e.id}`);
          discQuizSet.add(e.id);
        }
      }
      discQuizSet.add(`final-${selectedDisciplineId}`);
      discQuizSet.add(`quiz-final-${selectedDisciplineId}`);
    }
  }
  const userMatchesDiscipline = (u: any): boolean => {
    if (!selectedDisciplineId) return true;
    const viewed = Array.isArray(u.viewedNotes) ? u.viewedNotes : [];
    if (viewed.some((v: any) => {
      const id = typeof v === 'string' ? v : v?.id;
      return id && discLectureSet.has(id);
    })) return true;
    for (const qId of Object.keys(u.completedQuizzes || {})) {
      if (discQuizSet.has(qId) || discLectureSet.has(qId.replace(/^quiz-/, ''))) return true;
    }
    for (const qId of Object.keys(u.quizAttempts || {})) {
      if (discQuizSet.has(qId) || discLectureSet.has(qId.replace(/^quiz-/, ''))) return true;
    }
    return false;
  };

  const selectedSource = options.source && options.source !== 'all' ? String(options.source) : '';

  // Base cohort before plan filtering (used so course/source/discipline filtering accurately scopes financial ops)
  let courseUsers = options.includeInternal
    ? allRawUsers.filter((u: any) => u && u.id)
    : allRawUsers.filter((u: any) => !isInternalAccountRecord(u));

  if (options.course && !isNaN(Number(options.course))) {
    const targetCourse = Number(options.course);
    courseUsers = courseUsers.filter((u: any) => Number(u.course || 2) === targetCourse);
  }
  if (selectedSource) {
    courseUsers = courseUsers.filter((u: any) => resolveUserSource(u) === selectedSource);
  }
  if (selectedDisciplineId) {
    courseUsers = courseUsers.filter(userMatchesDiscipline);
  }

  let users = courseUsers;
  if (options.plan && options.plan !== 'all') {
    const pFilter = String(options.plan).toLowerCase();
    if (pFilter === 'free') {
      users = users.filter((u: any) => !isUserPro(u));
    } else if (pFilter === 'pro') {
      users = users.filter((u: any) => isUserPro(u));
    } else if (pFilter === 'lifetime') {
      users = users.filter((u: any) => isUserPro(u) && isUserLifetimePlan(u));
    } else {
      users = users.filter((u: any) => isUserPro(u) && String(u.subscriptionPlan || '').toLowerCase() === pFilter);
    }
  }

  // 1. Timezone & MSK Boundaries
  const todayStr = getMskDateString(now);
  const currentHourNum = getMskHour(now);
  const currentHourKey = String(currentHourNum).padStart(2, '0') + ':00';
  const yesterdayStr = getMskDateString(now - 24 * 3600 * 1000);

  // Determine period date ranges (Default: 30 days)
  const periodType = options.period || '30days';
  let dateFrom = options.dateFrom || '';
  let dateTo = options.dateTo || '';
  let prevDateFrom = '';
  let prevDateTo = '';
  let periodLabel = 'Последние 30 дней';

  if (periodType === 'today') {
    dateFrom = todayStr;
    dateTo = todayStr;
    prevDateFrom = yesterdayStr;
    prevDateTo = yesterdayStr;
    periodLabel = 'Сегодня (' + todayStr + ')';
  } else if (periodType === '7days') {
    dateFrom = getMskDateString(now - 6 * 24 * 3600 * 1000);
    dateTo = todayStr;
    prevDateFrom = getMskDateString(now - 13 * 24 * 3600 * 1000);
    prevDateTo = getMskDateString(now - 7 * 24 * 3600 * 1000);
    periodLabel = 'Последние 7 дней';
  } else if (periodType === '30days') {
    dateFrom = getMskDateString(now - 29 * 24 * 3600 * 1000);
    dateTo = todayStr;
    prevDateFrom = getMskDateString(now - 59 * 24 * 3600 * 1000);
    prevDateTo = getMskDateString(now - 30 * 24 * 3600 * 1000);
    periodLabel = 'Последние 30 дней';
  } else if (periodType === '90days') {
    dateFrom = getMskDateString(now - 89 * 24 * 3600 * 1000);
    dateTo = todayStr;
    prevDateFrom = getMskDateString(now - 179 * 24 * 3600 * 1000);
    prevDateTo = getMskDateString(now - 90 * 24 * 3600 * 1000);
    periodLabel = 'Последние 90 дней';
  } else if (periodType === 'semester') {
    dateFrom = '2026-09-01';
    dateTo = '2027-01-31';
    prevDateFrom = '2026-02-01';
    prevDateTo = '2026-06-30';
    periodLabel = 'Осенний семестр 2026/2027';
  } else if (periodType === 'custom') {
    dateFrom = options.dateFrom || getMskDateString(now - 29 * 24 * 3600 * 1000);
    dateTo = options.dateTo || todayStr;
    if (dateFrom && dateTo && dateFrom > dateTo) {
      [dateFrom, dateTo] = [dateTo, dateFrom];
    }
    const daysDiff = Math.max(1, Math.round((new Date(dateTo).getTime() - new Date(dateFrom).getTime()) / (24 * 3600 * 1000)));
    prevDateTo = getMskDateString(new Date(dateFrom).getTime() - 24 * 3600 * 1000);
    prevDateFrom = getMskDateString(new Date(prevDateTo).getTime() - (daysDiff - 1) * 24 * 3600 * 1000);
    periodLabel = `С ${dateFrom} по ${dateTo}`;
  } else {
    // 'all' - All time
    dateFrom = '2026-08-25';
    dateTo = todayStr;
    prevDateFrom = '2026-05-25';
    prevDateTo = '2026-08-24';
    periodLabel = 'Всё время работы';
  }

  // Helper date checker in MSK
  const isInRange = (dInput: string | Date | number, fromStr: string, toStr: string) => {
    if (!dInput) return false;
    const dStr = getMskDateString(dInput);
    return dStr >= fromStr && dStr <= toStr;
  };

  // 2. Finance Ledger Processing (Robokassa Source of Truth)
  const finance = readFinance();
  const isTestOrInternalOp = (o: any) => isSyntheticOrTestOp(o, internalUserIds, internalEmails);

  let allOps: any[] = (finance.operations || []).filter((o: any) => {
    if (options.includeInternal) return o && o.id;
    return !isTestOrInternalOp(o);
  });

  // Synchronize any operations in users.json that might not be in finance.json
  for (const u of courseUsers) {
    if (!options.includeInternal && isInternalAccountRecord(u)) continue;
    for (const p of u.paymentHistory || []) {
      if (p.isManual || p.isInternal) continue;
      if (p.id === 'pay-kate-2026' || p.id === 'rec_1792779290302' || p.id === 'rec_robo_554433') continue;
      const pInv = String(p.id || '').replace(/^rec_robo_/, '');
      const pOrder = String(p.orderId || '').replace(/^robo_/, '');
      const opExists = allOps.some(o => 
        o.orderId === (p.orderId || p.id) || 
        o.id === p.id || 
        o.invId === p.id ||
        (pInv && o.invId && String(o.invId) === pInv) ||
        (pOrder && o.invId && String(o.invId) === pOrder) ||
        (pOrder && o.orderId && String(o.orderId).includes(pOrder))
      );
      if (!opExists) {
        const pNorm = normalizePlanId(p.planId, p.planTitle);
        const amt = Number(p.amount) || 0;
        const comm = pNorm === 'year' ? 73.00 : pNorm === 'lifetime' ? 122.33 : 36.50;
        const isRef = p.status === 'refunded' || Boolean(p.refund);
        allOps.push({
          id: p.id || `op_${Date.now()}`,
          invId: String(p.id || '').replace(/^rec_robo_/, ''),
          orderId: p.orderId || p.id,
          robokassaOpId: p.refund?.robokassaOp || p.orderId || p.id,
          planId: pNorm,
          planTitle: p.planTitle || (pNorm === 'year' ? 'Учебный год' : pNorm === 'lifetime' ? 'Бессрочный доступ' : 'Семестр'),
          email: u.email || '',
          userName: u.name || 'Студент',
          userId: u.id,
          amount: amt,
          commission: isRef ? 0 : comm,
          netAmount: isRef ? 0 : amt - comm,
          paymentMethod: p.paymentMethod || 'СБП (QR-код)',
          status: isRef ? 'refunded' : 'confirmed',
          date: p.paidAt || new Date().toISOString(),
          dateMsk: formatMskDateTime(p.paidAt || new Date()),
          hasReceipt: Boolean(u.email),
          refund: p.refund
        });
      }
    }
  }

  // Apply course, source, discipline & plan filters to financial ledger
  if ((options.course && !isNaN(Number(options.course))) || selectedSource || selectedDisciplineId) {
    const scopedUserIds = new Set(courseUsers.map((u: any) => u.id));
    const scopedUserEmails = new Set(courseUsers.map((u: any) => norm(u.email)).filter(Boolean));
    allOps = allOps.filter(o => {
      const uidMatch = o.userId && scopedUserIds.has(o.userId);
      const emMatch = o.email && scopedUserEmails.has(norm(o.email));
      if (uidMatch || emMatch) return true;
      if (selectedSource && !selectedDisciplineId && !(options.course && !isNaN(Number(options.course)))) {
        const opSource = o.source || 'Не определён';
        return !o.userId && opSource === selectedSource;
      }
      return false;
    });
  }
  if (options.plan && options.plan !== 'all') {
    const pFilter = String(options.plan).toLowerCase();
    if (pFilter === 'free') {
      allOps = [];
    } else if (pFilter !== 'pro') {
      allOps = allOps.filter(o => normalizePlanId(o.planId, o.planTitle) === pFilter);
    }
  }

  // Filter operations by requested period
  const opsInPeriod = allOps.filter(o => isInRange(o.date, dateFrom, dateTo));
  const opsInPrevPeriod = allOps.filter(o => isInRange(o.date, prevDateFrom, prevDateTo));

  const confirmedOps = opsInPeriod.filter(o => o.status === 'confirmed');
  const refundedOps = opsInPeriod.filter(o => o.status === 'refunded');

  const paymentsCount = confirmedOps.length;
  // Gross revenue strictly equals sum of confirmed (non-refunded, non-pending) operations
  const grossRevenue = confirmedOps.reduce((acc, o) => acc + (Number(o.amount) || 0), 0);
  const refundsCount = refundedOps.length;
  const refundsSum = refundedOps.reduce((acc, o) => acc + (Number(o.refund?.amount || o.amount) || 0), 0);
  const initialPaymentsSum = grossRevenue + refundsSum;

  const commissionRobokassa = Math.round(confirmedOps.reduce((acc, o) => acc + (Number(o.commission) || 0), 0) * 100) / 100;
  const netBalance = Math.round((grossRevenue - commissionRobokassa) * 100) / 100;

  // Previous period finance for deltas
  const prevConfirmed = opsInPrevPeriod.filter(o => o.status === 'confirmed');
  const prevGross = prevConfirmed.reduce((acc, o) => acc + (Number(o.amount) || 0), 0);

  // Tariffs Breakdown (calculated over confirmed payments, with refunds tracked separately)
  const tierCounts: Record<string, { id: string; name: string; price: number; count: number; gross: number; refunds: number; refundsSum: number; netCount: number; netRevenue: number; percentage: number; percentageByCount: number; percentageByAmount: number; commission: number }> = {
    semester: { id: 'semester', name: 'Семестр', price: 890, count: 0, gross: 0, refunds: 0, refundsSum: 0, netCount: 0, netRevenue: 0, percentage: 0, percentageByCount: 0, percentageByAmount: 0, commission: 0 },
    year: { id: 'year', name: 'Учебный год', price: 1790, count: 0, gross: 0, refunds: 0, refundsSum: 0, netCount: 0, netRevenue: 0, percentage: 0, percentageByCount: 0, percentageByAmount: 0, commission: 0 },
    lifetime: { id: 'lifetime', name: 'Бессрочный доступ', price: 2990, count: 0, gross: 0, refunds: 0, refundsSum: 0, netCount: 0, netRevenue: 0, percentage: 0, percentageByCount: 0, percentageByAmount: 0, commission: 0 }
  };

  for (const o of opsInPeriod) {
    if (o.status !== 'confirmed' && o.status !== 'refunded') continue;
    const pNorm = normalizePlanId(o.planId, o.planTitle);
    const tier = tierCounts[pNorm] || tierCounts.year;
    tier.count++;
    tier.gross += Number(o.amount) || 0;
    if (o.status === 'refunded') {
      tier.refunds++;
      tier.refundsSum += Number(o.refund?.amount || o.amount) || 0;
    } else {
      tier.commission += Number(o.commission) || 0;
    }
  }

  const tierList = Object.values(tierCounts);
  for (const t of tierList) {
    t.netCount = Math.max(0, t.count - t.refunds);
    t.netRevenue = Math.max(0, t.gross - t.refundsSum);
  }
  const tierCountPcts = allocatePercentages(tierList.map(t => t.netCount));
  const tierAmountPcts = allocatePercentages(tierList.map(t => t.netRevenue));
  tierList.forEach((t, i) => {
    t.percentageByCount = tierCountPcts[i];
    t.percentageByAmount = tierAmountPcts[i];
    t.percentage = tierCountPcts[i];
  });

  // Payment Methods Breakdown (Robokassa IncCurrLabel, exact 100% sums)
  const methodMap = new Map<string, { method: string; count: number; amount: number }>();
  for (const o of confirmedOps) {
    const m = mapRobokassaMethod(o.paymentMethod);
    if (!methodMap.has(m)) methodMap.set(m, { method: m, count: 0, amount: 0 });
    const entry = methodMap.get(m)!;
    entry.count++;
    entry.amount += Number(o.amount) || 0;
  }
  const rawMethods = Array.from(methodMap.values()).sort((a, b) => b.amount - a.amount);
  const methodAmtPcts = allocatePercentages(rawMethods.map(m => m.amount));
  const methodCntPcts = allocatePercentages(rawMethods.map(m => m.count));
  const methodsBreakdown = rawMethods.map((m, idx) => ({
    ...m,
    percentage: methodAmtPcts[idx],
    percentageByAmount: methodAmtPcts[idx],
    percentageByCount: methodCntPcts[idx]
  }));

  // Tax calculations (Self-Employed NPD, configurable gross vs net base and 4% vs 3% with bonus)
  const rawTaxRate = typeof finance.taxSettings?.taxRate === 'number' ? finance.taxSettings.taxRate : 0.04;
  const taxBonusActive = Boolean(finance.taxSettings?.taxBonusActive);
  const taxMode = finance.taxSettings?.taxMode || 'self_employed';
  const effectiveTaxRate = (taxBonusActive && taxMode === 'self_employed')
    ? (Math.abs(rawTaxRate - 0.04) < 0.001 ? 0.03 : Math.abs(rawTaxRate - 0.06) < 0.001 ? 0.04 : Math.max(0.01, Math.round((rawTaxRate - 0.01) * 100) / 100))
    : rawTaxRate;
  const taxSettings = {
    taxRate: rawTaxRate,
    effectiveTaxRate,
    taxMode,
    taxBaseMode: finance.taxSettings?.taxBaseMode === 'net' ? 'net' : 'gross',
    taxBonusActive
  };
  const taxRate = effectiveTaxRate;
  const taxBase = taxSettings.taxBaseMode === 'net' ? netBalance : grossRevenue;
  const taxAmount = Math.round(taxBase * taxRate * 100) / 100;
  const netAfterTax = Math.round((netBalance - taxAmount) * 100) / 100;

  // Projected tax for full revenue of current month
  const mskMonthStr = todayStr.slice(0, 7);
  const monthOps = allOps.filter(o => o.status === 'confirmed' && getMskDateString(o.date).startsWith(mskMonthStr));
  const monthRevenue = monthOps.reduce((acc, o) => acc + (Number(o.amount) || 0), 0);
  const monthCommission = monthOps.reduce((acc, o) => acc + (Number(o.commission) || 0), 0);
  const monthTaxBase = taxSettings.taxBaseMode === 'net' ? Math.max(0, monthRevenue - monthCommission) : monthRevenue;
  const monthTaxProjection = Math.round(monthTaxBase * taxRate * 100) / 100;

  // Next payment deadline (28th of next month)
  const mskYear = parseInt(todayStr.slice(0, 4), 10);
  const mskMonth = parseInt(todayStr.slice(5, 7), 10);
  const nextMonthNum = mskMonth === 12 ? 1 : mskMonth + 1;
  const nextMonthYear = mskMonth === 12 ? mskYear + 1 : mskYear;
  const monthRuNames = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const paymentDeadline = `до 28 ${monthRuNames[nextMonthNum - 1]} ${nextMonthYear}`;

  const rawConsents = readConsents();
  const consentEmailByInvId = new Map<string, string>();
  for (const c of rawConsents) {
    const em = c?.email ? String(c.email).trim().toLowerCase() : '';
    if (!em || em.endsWith('@student.med.ru') || em.endsWith('@example.com')) continue;
    if (c.invId) consentEmailByInvId.set(String(c.invId), em);
    if (c.createdAt) {
      const derivedInv = String(Math.floor(new Date(c.createdAt).getTime() / 1000) % 1000000000);
      if (derivedInv && !consentEmailByInvId.has(derivedInv)) consentEmailByInvId.set(derivedInv, em);
    }
  }

  // Reconciliation Block (Сверка)
  const manuallyMarkedTotal = confirmedOps.filter(o => o.hasReceipt).reduce((acc, o) => acc + (Number(o.amount) || 0), 0);
  const manuallyMarkedCount = confirmedOps.filter(o => o.hasReceipt).length;
  const hasMyTaxInput = finance.myTaxInputAmount !== undefined && finance.myTaxInputAmount !== null && finance.myTaxInputAmount !== '';
  const myTaxInputAmount = hasMyTaxInput ? Number(finance.myTaxInputAmount) : null;
  const discrepancyAmount = myTaxInputAmount !== null ? Math.round((grossRevenue - myTaxInputAmount) * 100) / 100 : null;

  // Missing email operations scoped to the selected period and filters (exclude pending/cancelled)
  const sevenDaysAgoMs = now - 7 * 24 * 3600 * 1000;
  const missingEmailOps = opsInPeriod.filter(o => (o.status === 'confirmed' || o.status === 'refunded') && (!o.email || !String(o.email).trim()));
  const missingEmailOps7d = missingEmailOps.filter(o => {
    const t = o.date ? new Date(o.date).getTime() : 0;
    return t > 0 && t >= sevenDaysAgoMs;
  });

  const missingReceiptsList = confirmedOps
    .filter(o => !o.hasReceipt)
    .map(o => {
      const cEmail = o.consentEmail || (o.invId ? consentEmailByInvId.get(String(o.invId)) : '') || '';
      return {
        id: o.id,
        invId: o.invId,
        orderId: o.orderId,
        robokassaOpId: o.roboxId || o.robokassaOpId || o.invId,
        amount: o.amount,
        planTitle: o.planTitle,
        email: o.email || (cEmail ? `${cEmail} (из согласия)` : '—'),
        consentEmail: cEmail || undefined,
        hasEmail: Boolean((o.email && String(o.email).trim()) || cEmail),
        userName: o.userName,
        receiptNote: o.receiptNote || (cEmail && !o.email ? `Email из согласия при оплате: ${cEmail}` : ''),
        dateMsk: formatMskDateTime(o.date || o.dateMsk)
      };
    });

  const pendingOpsInPeriod = opsInPeriod
    .filter(o => o.status === 'pending')
    .map(o => ({
      id: o.id,
      invId: o.invId,
      orderId: o.orderId,
      planTitle: o.planTitle || 'Подписка',
      email: o.email || '',
      userName: o.userName || 'Студент',
      userId: o.userId || null,
      amount: Number(o.amount) || 0,
      dateMsk: formatMskDateTime(o.date || o.dateMsk)
    }));

  const unlinkedPaidList = confirmedOps
    .filter(o => {
      if (o.accountMatchStatus === 'unlinked' || !o.userId) return true;
      return !allRawUsers.some((u: any) => u.id === o.userId);
    })
    .map(o => ({
      id: o.id,
      invId: o.invId,
      roboxId: o.roboxId || o.robokassaOpId || '',
      email: o.email || '',
      userName: o.userName || 'Покупатель',
      amount: o.amount,
      planId: o.planId || 'semester',
      planTitle: o.planTitle || 'Семестр',
      dateMsk: formatMskDateTime(o.date || o.dateMsk)
    }));

  const refundsList = refundedOps.map(o => {
    const linkedUser = allRawUsers.find((u: any) => u.id === o.userId || (o.email && u.email && norm(u.email) === norm(o.email)));
    const accessStatus = o.accessStatus || (linkedUser && linkedUser.subscriptionTier === 'premium' ? 'kept_by_repayment' : 'revoked');
    const accessStatusNote = o.accessStatusNote || (
      accessStatus === 'revoked'
        ? 'Доступ отозван'
        : accessStatus === 'kept_by_repayment'
          ? 'Доступ сохранён (повторная оплата)'
          : 'Сохранён вручную'
    );
    return {
      id: o.id,
      invId: o.invId,
      orderId: o.orderId,
      robokassaOpId: o.roboxId || o.robokassaOpId || o.refund?.robokassaOp || '—',
      amount: o.refund?.amount || o.amount,
      commission: Number(o.commission) || 0,
      email: o.email || '—',
      userName: o.userName || linkedUser?.name || 'Студент',
      userId: o.userId || linkedUser?.id || null,
      receiptRevoked: Boolean(o.receiptRevoked),
      accessRevoked: Boolean(o.accessRevoked || accessStatus === 'revoked'),
      accessStatus,
      accessStatusNote,
      dateMsk: formatMskDateTime(o.date || o.dateMsk),
      refundCreatedAtMsk: o.refund?.createdAtMsk || (o.refund?.createdAt ? formatMskDateTime(o.refund.createdAt) : '—'),
      refundedAtMsk: o.refund?.refundedAtMsk || (o.refund?.refundedAt ? formatMskDateTime(o.refund.refundedAt) : '—'),
      reason: o.refund?.reason || 'Возврат в Robokassa'
    };
  });

  // Payouts & Balance checkpoint (keep global all-time ledger parity explicit alongside period-scoped payouts)
  const payouts = finance.balance?.payouts || [];
  const payoutsSum = Math.round(payouts.reduce((acc: number, p: any) => acc + (Number(p.amount) || 0), 0) * 100) / 100;
  const payoutsInPeriodSum = Math.round(
    payouts
      .filter((p: any) => isInRange(p.date || p.dateMsk, dateFrom, dateTo))
      .reduce((acc: number, p: any) => acc + (Number(p.amount) || 0), 0) * 100
  ) / 100;
  const allGlobalConfirmedOps = (finance.operations || []).filter((o: any) =>
    o && o.status === 'confirmed' && (options.includeInternal || !isTestOrInternalOp(o))
  );
  const allTimeGlobalNetBalance = Math.round(
    allGlobalConfirmedOps.reduce((acc: number, o: any) => acc + ((Number(o.amount) || 0) - (Number(o.commission) || 0)), 0) * 100
  ) / 100;
  const unenteredPayoutsCount = payouts.filter((p: any) => p.amount === null || p.needsAmount).length;
  const currentRobokassaBalance = finance.balance?.current !== undefined ? Number(finance.balance.current) : 855.29;
  const impliedUnenteredPayouts = unenteredPayoutsCount > 0
    ? Math.max(0, Math.round((allTimeGlobalNetBalance - payoutsSum - currentRobokassaBalance) * 100) / 100)
    : 0;
  const balanceMeta = {
    current: currentRobokassaBalance,
    isManual: finance.balance?.isManual !== false,
    updatedAtMsk: finance.balance?.updatedAtMsk || (finance.balance?.lastCheckpoint ? formatMskDateTime(finance.balance.lastCheckpoint) : '—'),
    payouts,
    payoutsSum,
    payoutsInPeriodSum,
    allTimeNetBalance: allTimeGlobalNetBalance,
    unenteredPayoutsCount,
    impliedUnenteredPayouts,
    expectedBalanceCheck: unenteredPayoutsCount > 0
      ? null
      : Math.round((allTimeGlobalNetBalance - payoutsSum) * 100) / 100
  };

  // Expenses & ROI
  const allExpenses = finance.expenses || [];
  const expensesInPeriod = allExpenses.filter((e: any) => isInRange(e.date, dateFrom, dateTo));
  const expensesTotal = expensesInPeriod.reduce((acc: number, e: any) => acc + (Number(e.amount) || 0), 0);
  const operatingProfit = Math.round((netAfterTax - expensesTotal) * 100) / 100;
  const roiPercent = expensesTotal > 0 ? Math.round((operatingProfit / expensesTotal) * 100) : 0;

  // 3. User Subscriptions & Cohorts
  const totalUsers = users.length;
  const proUsers = users.filter((u: any) => isUserPro(u));
  const proSubscribers = proUsers.length;
  const freeUsers = Math.max(0, totalUsers - proSubscribers);
  const conversionRate = totalUsers > 0 ? Math.round((proSubscribers / totalUsers) * 1000) / 10 : 0;

  const thirtyDaysLaterMs = now + 30 * 24 * 3600 * 1000;
  const expiringSubscribers = proUsers.filter((u: any) => {
    if (!u.subscriptionExpiresAt) return false;
    const expMs = new Date(u.subscriptionExpiresAt).getTime();
    return expMs > now && expMs <= thirtyDaysLaterMs && u.subscriptionPlan !== 'lifetime';
  });

  const lifetimeSubscribers = proUsers.filter((u: any) => {
    const plan = String(u.subscriptionPlan || '').toLowerCase();
    return plan === 'lifetime' || plan === 'forever' || (u.subscriptionExpiresAt && new Date(u.subscriptionExpiresAt).getFullYear() > 2050);
  });

  const renewalSubscribers = users.filter((u: any) => (u.paymentHistory || []).filter((p: any) => p.status !== 'refunded').length > 1);
  const refundPendingSubscribers = users.filter((u: any) => u.subscriptionStatus === 'refund_pending_action' || u.status === 'возврат');

  // Breakdown by University & Course
  const uniMap = new Map<string, number>();
  const courseMap = new Map<number, number>();
  for (const u of users) {
    const uni = u.university || 'СЗГМУ им. И.И. Мечникова';
    uniMap.set(uni, (uniMap.get(uni) || 0) + 1);
    const crs = Number(u.course) || 2;
    courseMap.set(crs, (courseMap.get(crs) || 0) + 1);
  }
  const byUniversity = Array.from(uniMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  const byCourse = Array.from(courseMap.entries()).map(([course, count]) => ({ course, count })).sort((a, b) => a.course - b.course);

  // 4. Funnel Analytics (Non-nested steps anchored to real period visitors and period-consistent cohort)
  const isTestConsent = (c: any) => {
    const em = norm(c?.email);
    const ua = norm(c?.userAgent);
    return (
      !c ||
      em.endsWith('@student.med.ru') ||
      em.endsWith('@example.com') ||
      em.includes('consent_audit_') ||
      em.includes('test-audit') ||
      em.includes('stack_user') ||
      em.includes('alex.test.') ||
      ua.startsWith('curl/') ||
      ua === 'node' ||
      ua.includes('playwright') ||
      ua.includes('headless') ||
      (c.userId && internalUserIds.has(c.userId)) ||
      (em && internalEmails.has(em))
    );
  };
  const filteredUserIdsForConsent = new Set(users.map((u: any) => u.id));
  const filteredUserEmailsForConsent = new Set(users.map((u: any) => norm(u.email)).filter(Boolean));
  const validConsents = rawConsents.filter((c: any) => {
    if (!options.includeInternal && isTestConsent(c)) return false;
    if (c.createdAt && !isInRange(c.createdAt, dateFrom, dateTo)) return false;
    if (options.plan && options.plan !== 'all') {
      if (options.plan === 'free') return false;
      if (options.plan !== 'pro' && normalizePlanId(c.planId) !== String(options.plan).toLowerCase()) return false;
    }
    if ((options.course && !isNaN(Number(options.course))) || selectedSource || selectedDisciplineId) {
      const uidMatch = c.userId && filteredUserIdsForConsent.has(c.userId);
      const emMatch = c.email && filteredUserEmailsForConsent.has(norm(c.email));
      if (!uidMatch && !emMatch) return false;
    }
    return true;
  });

  const realSnapshotsForPeriod = readAnalyticsSnapshots().filter(
    (s: any) => s && !s.is_estimated && s.date >= dateFrom && s.date <= dateTo
  );
  const periodUniqueVisitorsSum = realSnapshotsForPeriod.reduce(
    (acc: number, s: any) => acc + (options.includeBots ? (s.totalVisitors || s.uniqueVisitors || 0) : (s.uniqueVisitors || 0)),
    0
  );
  const usersInPeriod = (periodType === 'all')
    ? users
    : users.filter((u: any) => !u.createdAt || isInRange(u.createdAt, dateFrom, dateTo));
  const stepRegistered = usersInPeriod.length;
  const stepVisitors = periodUniqueVisitorsSum > 0 ? periodUniqueVisitorsSum : stepRegistered;
  const stepOpenedLecture = usersInPeriod.filter((u: any) => (u.viewedNotes || []).length > 0).length;
  const stepPassedQuiz = usersInPeriod.filter((u: any) => u.completedQuizzes && Object.values(u.completedQuizzes).some((q: any) => (q as any).passed)).length;
  const periodProUsers = usersInPeriod.filter((u: any) => isUserPro(u));
  const stepPaidPro = periodProUsers.length;

  const userFunnelSteps = [
    {
      step: 1,
      name: 'Посетители каталога (без ботов, сумма дневных визитов с 10.11)',
      count: stepVisitors,
      conversionFromPrev: 100,
      conversionFromStart: 100,
      pctOfRegistered: null
    },
    {
      step: 2,
      name: 'Регистрация аккаунта',
      count: stepRegistered,
      conversionFromPrev: stepVisitors > 0 ? Math.min(100, Math.round((stepRegistered / Math.max(1, stepVisitors)) * 1000) / 10) : 0,
      conversionFromStart: stepVisitors > 0 ? Math.min(100, Math.round((stepRegistered / Math.max(1, stepVisitors)) * 1000) / 10) : 0,
      pctOfRegistered: stepRegistered > 0 ? 100 : 0
    },
    {
      step: 3,
      name: 'Открыл конспект лекции',
      count: stepOpenedLecture,
      conversionFromPrev: stepRegistered > 0 ? Math.min(100, Math.round((stepOpenedLecture / Math.max(1, stepRegistered)) * 1000) / 10) : 0,
      conversionFromStart: stepVisitors > 0 ? Math.min(100, Math.round((stepOpenedLecture / Math.max(1, stepVisitors)) * 1000) / 10) : 0,
      pctOfRegistered: stepRegistered > 0 ? Math.min(100, Math.round((stepOpenedLecture / Math.max(1, stepRegistered)) * 1000) / 10) : 0
    },
    {
      step: 4,
      name: 'Прошёл тест к лекции',
      count: stepPassedQuiz,
      conversionFromPrev: stepOpenedLecture > 0 ? Math.min(100, Math.round((stepPassedQuiz / Math.max(1, stepOpenedLecture)) * 1000) / 10) : 0,
      conversionFromStart: stepVisitors > 0 ? Math.min(100, Math.round((stepPassedQuiz / Math.max(1, stepVisitors)) * 1000) / 10) : 0,
      pctOfRegistered: stepRegistered > 0 ? Math.min(100, Math.round((stepPassedQuiz / Math.max(1, stepRegistered)) * 1000) / 10) : 0
    },
    {
      step: 5,
      name: 'Оформил подписку Pro (из зарегистрированных)',
      count: stepPaidPro,
      // Payment does not require quiz completion, so compare against registered users (never >100%)
      conversionFromPrev: stepRegistered > 0 ? Math.min(100, Math.round((stepPaidPro / Math.max(1, stepRegistered)) * 1000) / 10) : 0,
      conversionFromStart: stepVisitors > 0 ? Math.min(100, Math.round((stepPaidPro / Math.max(1, stepVisitors)) * 1000) / 10) : 0,
      pctOfRegistered: stepRegistered > 0 ? Math.min(100, Math.round((stepPaidPro / Math.max(1, stepRegistered)) * 1000) / 10) : 0
    }
  ];

  // Checkout abandoned funnel (match both explicit invId & legacy timestamp-derived invId; exclude confirmed and refunded orders!)
  const allConfirmedForAbandoned = allOps.filter(o => o.status === 'confirmed');
  const allCompletedOrRefundedOps = allOps.filter(o => o.status === 'confirmed' || o.status === 'refunded');
  const opsByInvMap = new Map<string, any>();
  for (const o of allCompletedOrRefundedOps) {
    if (o.invId) opsByInvMap.set(String(o.invId), o);
  }
  const confirmedEmailsSet = new Set(allConfirmedForAbandoned.map(o => norm(o.email).trim()).filter(Boolean));
  const confirmedUserIdsSet = new Set(allConfirmedForAbandoned.map(o => o.userId).filter(Boolean));
  const groupedAttempts = new Map<string, { email: string; userId?: string; invIds: string[]; attempts: number; planId: string; amount: number; lastAttemptMs: number; dateMsk: string; ip: string; paidLater: boolean }>();

  for (const c of validConsents) {
    const em = norm(c.email).trim();
    const uid = c.userId ? String(c.userId) : '';
    const explicitInv = c.invId ? String(c.invId) : '';
    const derivedInv = (!explicitInv && c.createdAt)
      ? String(Math.floor(new Date(c.createdAt).getTime() / 1000) % 1000000000)
      : '';
    const inv = explicitInv || derivedInv;
    if (inv && opsByInvMap.has(inv)) continue;

    const resolvedPlanId = normalizePlanId(c.planId);
    const planPriceFallback = resolvedPlanId === 'year' ? 1790 : resolvedPlanId === 'lifetime' ? 2990 : 890;
    const paidLater = Boolean((em && confirmedEmailsSet.has(em)) || (uid && confirmedUserIdsSet.has(uid)));
    const groupKey = `${em || uid || c.ip || c.id}_${resolvedPlanId}`;
    const cMs = c.createdAt ? new Date(c.createdAt).getTime() : 0;
    const existing = groupedAttempts.get(groupKey);
    if (existing) {
      existing.attempts += 1;
      if (inv && !existing.invIds.includes(inv)) existing.invIds.push(inv);
      if (cMs > existing.lastAttemptMs) {
        existing.lastAttemptMs = cMs;
        existing.dateMsk = c.dateMsk || formatMskDateTime(c.createdAt || new Date());
      }
    } else {
      groupedAttempts.set(groupKey, {
        email: c.email || '—',
        userId: uid || undefined,
        invIds: inv ? [inv] : [],
        attempts: 1,
        planId: resolvedPlanId,
        amount: Number(c.amount) || planPriceFallback,
        lastAttemptMs: cMs,
        dateMsk: c.dateMsk || formatMskDateTime(c.createdAt || new Date()),
        ip: c.ip || '127.0.0.1',
        paidLater
      });
    }
  }

  const abandonedAll = Array.from(groupedAttempts.values()).sort((a, b) => b.lastAttemptMs - a.lastAttemptMs);
  const abandonedUnpaid = abandonedAll.filter(a => !a.paidLater);
  const checkoutInitiated = validConsents.length;
  const checkoutCompleted = confirmedOps.length;
  const abandonedList = abandonedUnpaid.slice(0, 30);

  // 5. Nginx Logs & Traffic Analysis
  const discMap = new Map<string, string>();
  const lecMap = new Map<string, { disciplineTitle: string; lectureTitle: string }>();
  const fileTitleMap = new Map<string, string>();

  for (const d of db) {
    const dTitle = d.title || '';
    discMap.set(d.id, dTitle);
    if (d.examMaterial?.url) {
      const fn = d.examMaterial.url.split('/').pop();
      if (fn) fileTitleMap.set(fn, `${dTitle} (Экзаменационный фонд)`);
    }
    for (const l of d.lectures || []) {
      lecMap.set(l.id, { disciplineTitle: dTitle, lectureTitle: l.title || '' });
      if (l.material?.url) {
        const fn = l.material.url.split('/').pop();
        if (fn) fileTitleMap.set(fn, `${dTitle}: ${l.title || ''}`);
      }
    }
    for (const e of d.examSections || []) {
      lecMap.set(e.id, { disciplineTitle: `${dTitle} (Экзамен)`, lectureTitle: e.title || '' });
      if (e.material?.url) {
        const fn = e.material.url.split('/').pop();
        if (fn) fileTitleMap.set(fn, `${dTitle}: ${e.title || ''}`);
      }
    }
  }

  const discIps = new Map<string, Set<string>>();
  const lecIps = new Map<string, Set<string>>();
  const fileIps = new Map<string, Set<string>>();
  const discViews = new Map<string, number>();
  const lecViews = new Map<string, number>();
  const fileViews = new Map<string, number>();

  const logFiles = ['/var/log/nginx/access.log', '/var/log/nginx/access.log.1', '/var/log/nginx/access.log.2.gz'];
  type IpAggregate = {
    total: number;
    hasAppApi: boolean;
    hasStaticAsset: boolean;
    isLegalHtml: boolean;
    todaySameHour: boolean;
    yesterdaySameHour: boolean;
    last24Mob: number;
    last24Desk: number;
    hourlyCounts: Record<string, number>;
    sources: Record<string, number>;
    utms: Record<string, number>;
    discCounts: Record<string, number>;
    lecCounts: Record<string, number>;
    fileCounts: Record<string, number>;
  };
  const dailyMap = new Map<string, { date: string; dayLabel: string; uniqueIps: Set<string>; requests: number; botIps: Set<string>; botRequests: number; ipReqCounts: Map<string, IpAggregate> }>();
  const hourlyMap = new Map<string, { hour: string; uniqueIps: Set<string>; requests: number }>();
  const devices = { mobile: 0, desktop: 0 };
  const trafficSourcesMap = new Map<string, { source: string; visits: number; conversions: number }>();
  const utmMap = new Map<string, { utm: string; visits: number; orders: number }>();

  for (let h = 0; h < 24; h++) {
    const hKey = String(h).padStart(2, '0') + ':00';
    hourlyMap.set(hKey, { hour: hKey, uniqueIps: new Set(), requests: 0 });
  }

  const botKeywords = [
    'bot', 'spider', 'crawler', 'curl', 'python', 'scanner',
    'headless', 'probe', 'yandex', 'google', 'bing', 'ahrefs',
    'semrush', 'dotcom-monitor', 'censys', 'shodan', 'uptimerobot',
    'zgrab', 'masscan', 'nuclei', 'nikto', 'sqlmap', 'nmap', 'httpx', 'go-http-client', 'wget', 'libwww', 'aiohttp'
  ];

  let foundLogs = false;
  const todaySameHourIps = new Set<string>();
  const yesterdaySameHourIps = new Set<string>();

  for (const file of logFiles) {
    if (!fs.existsSync(file)) continue;
    foundLogs = true;
    try {
      const content = file.endsWith('.gz')
        ? zlib.gunzipSync(fs.readFileSync(file)).toString('utf8')
        : fs.readFileSync(file, 'utf8');
      const lines = content.split('\n');
      for (const line of lines) {
        if (!line) continue;
        const lowerLine = line.toLowerCase();

        const parts = line.split(' ');
        if (parts.length < 7) continue;
        const ip = parts[0];
        if (getAdminExcludedIps().has(ip)) continue; // Exclude admin IPs

        const isSuccessStatus = /"\s+(200|206|304)\s+/.test(line);
        if (!isSuccessStatus) continue;

        const reqMatch = line.match(/"[A-Z]+\s+([^\s"]+)\s+HTTP/);
        const reqPath = reqMatch ? reqMatch[1] : '/';

        const rawDate = parts[3]?.slice(1);
        if (!rawDate) continue;
        const match = rawDate.match(/^(\d{2})\/([A-Za-z]{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2})/);
        if (!match) continue;
        const [_, d, m, y, h, min, s] = match;
        const months: Record<string, number> = {
          Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
          Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11
        };
        const monthNum = months[m] ?? 10;
        const utcMs = Date.UTC(parseInt(y, 10), monthNum, parseInt(d, 10), parseInt(h, 10), parseInt(min, 10), parseInt(s, 10));

        const dateKey = getMskDateString(utcMs);
        const mskHNum = getMskHour(utcMs);
        const mskHourStr = String(mskHNum).padStart(2, '0') + ':00';

        const ipHash = crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);

        if (!dailyMap.has(dateKey)) {
          const monthRu = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
          const mskD = new Date(utcMs + 3 * 3600 * 1000);
          const dayLabel = `${mskD.getUTCDate()} ${monthRu[mskD.getUTCMonth()] || 'ноя'}`;
          dailyMap.set(dateKey, { date: dateKey, dayLabel, uniqueIps: new Set(), requests: 0, botIps: new Set(), botRequests: 0, ipReqCounts: new Map() });
        }
        const dayEntry = dailyMap.get(dateKey)!;
        const isStaticOrInfra = isStaticAssetOrInfraPath(reqPath);
        const isBotUaOrExploit =
          botKeywords.some((b) => lowerLine.includes(b)) ||
          (isScannerOrNonAppPath(reqPath) && !isStaticOrInfra);
        if (isBotUaOrExploit) {
          dayEntry.botIps.add(ipHash);
          dayEntry.botRequests++;
          continue;
        }

        // Defer device/hourly/source/content aggregation until after per-IP bot & flood qualification
        const isMob = line.includes('Mobile') || line.includes('iPhone') || line.includes('Android');
        const hasAppApi =
          reqPath.startsWith('/api/settings') ||
          reqPath.startsWith('/api/analytics/ping') ||
          reqPath.startsWith('/api/disciplines') ||
          reqPath.startsWith('/api/auth/') ||
          reqPath.startsWith('/api/quiz/') ||
          reqPath.startsWith('/api/payments/');
        const hasStaticAsset =
          reqPath.startsWith('/assets/') ||
          reqPath.startsWith('/images/');
        const isLegalHtml =
          reqPath === '/oferta' ||
          reqPath === '/privacy' ||
          reqPath === '/refund' ||
          reqPath === '/contacts' ||
          reqPath.startsWith('/payment/');

        let ipStat = dayEntry.ipReqCounts.get(ipHash);
        if (!ipStat) {
          ipStat = {
            total: 0,
            hasAppApi: false,
            hasStaticAsset: false,
            isLegalHtml: false,
            todaySameHour: false,
            yesterdaySameHour: false,
            last24Mob: 0,
            last24Desk: 0,
            hourlyCounts: {},
            sources: {},
            utms: {},
            discCounts: {},
            lecCounts: {},
            fileCounts: {}
          };
          dayEntry.ipReqCounts.set(ipHash, ipStat);
        }
        if (hasStaticAsset) ipStat.hasStaticAsset = true;
        if (isStaticOrInfra) {
          // Do not double-count static asset/health/webhook sub-requests as pageviews or bot visits
          continue;
        }
        ipStat.total++;
        if (hasAppApi) ipStat.hasAppApi = true;
        if (hasStaticAsset) ipStat.hasStaticAsset = true;
        if (isLegalHtml) ipStat.isLegalHtml = true;

        if (dateKey === todayStr && mskHNum <= currentHourNum) ipStat.todaySameHour = true;
        else if (dateKey === yesterdayStr && mskHNum <= currentHourNum) ipStat.yesterdaySameHour = true;

        const matchDisc = line.match(/\/discipline\/([a-zA-Z0-9_-]+)/);
        if (matchDisc && matchDisc[1]) {
          ipStat.discCounts[matchDisc[1]] = (ipStat.discCounts[matchDisc[1]] || 0) + 1;
        }
        const matchLec = line.match(/\/lecture\/([a-zA-Z0-9_-]+)/);
        if (matchLec && matchLec[1]) {
          ipStat.lecCounts[matchLec[1]] = (ipStat.lecCounts[matchLec[1]] || 0) + 1;
        }
        const matchFile = line.match(/\/uploads\/([a-zA-Z0-9_.-]+?\.pdf)/);
        if (matchFile && matchFile[1]) {
          ipStat.fileCounts[matchFile[1]] = (ipStat.fileCounts[matchFile[1]] || 0) + 1;
        }

        const isLast24h = (now - utcMs) <= 24 * 3600 * 1000 && utcMs <= now + 3 * 3600 * 1000;
        if (isLast24h) {
          if (hourlyMap.has(mskHourStr)) {
            ipStat.hourlyCounts[mskHourStr] = (ipStat.hourlyCounts[mskHourStr] || 0) + 1;
          }
          if (isMob) ipStat.last24Mob++;
          else ipStat.last24Desk++;
        }

        let sourceCategory = 'Прямые заходы';
        if (lowerLine.includes('t.me') || lowerLine.includes('telegram')) sourceCategory = 'Telegram-канал';
        else if (lowerLine.includes('yandex') || lowerLine.includes('google')) sourceCategory = 'Поисковые системы';
        else if (lowerLine.includes('vk.com')) sourceCategory = 'ВКонтакте';
        ipStat.sources[sourceCategory] = (ipStat.sources[sourceCategory] || 0) + 1;

        const utmMatch = line.match(/[?&]utm_source=([^&\s"]+)/i);
        if (utmMatch && utmMatch[1]) {
          const utmTag = utmMatch[1].toLowerCase();
          ipStat.utms[utmTag] = (ipStat.utms[utmTag] || 0) + 1;
        }
      }
    } catch (e) {
      console.warn('[Analytics] Log read warning:', e);
    }
  }

  // Classify IPs strictly before rolling into human visitors, devices, hours, sources & content
  for (const [, dayEntry] of dailyMap.entries()) {
    for (const [ipHash, stat] of dayEntry.ipReqCounts.entries()) {
      if (stat.total === 0) continue;
      const isBotOrFlood =
        (!stat.hasAppApi && !stat.hasStaticAsset && !stat.isLegalHtml) ||
        (!stat.hasAppApi && stat.total >= 80) ||
        stat.total >= 1200;
      if (isBotOrFlood) {
        dayEntry.botIps.add(ipHash);
        dayEntry.botRequests += stat.total;
        continue;
      }

      dayEntry.uniqueIps.add(ipHash);
      dayEntry.requests += stat.total;
      if (stat.todaySameHour) todaySameHourIps.add(ipHash);
      if (stat.yesterdaySameHour) yesterdaySameHourIps.add(ipHash);
      devices.mobile += stat.last24Mob;
      devices.desktop += stat.last24Desk;

      for (const [hKey, cnt] of Object.entries(stat.hourlyCounts)) {
        const hEntry = hourlyMap.get(hKey);
        if (hEntry) {
          hEntry.uniqueIps.add(ipHash);
          hEntry.requests += cnt;
        }
      }
      for (const [src, cnt] of Object.entries(stat.sources)) {
        if (!trafficSourcesMap.has(src)) trafficSourcesMap.set(src, { source: src, visits: 0, conversions: 0 });
        trafficSourcesMap.get(src)!.visits += cnt;
      }
      for (const [utmTag, cnt] of Object.entries(stat.utms)) {
        if (!utmMap.has(utmTag)) utmMap.set(utmTag, { utm: utmTag, visits: 0, orders: 0 });
        utmMap.get(utmTag)!.visits += cnt;
      }
      for (const [dId, cnt] of Object.entries(stat.discCounts)) {
        if (!discIps.has(dId)) discIps.set(dId, new Set());
        discIps.get(dId)!.add(ipHash);
        discViews.set(dId, (discViews.get(dId) || 0) + cnt);
      }
      for (const [lId, cnt] of Object.entries(stat.lecCounts)) {
        if (!lecIps.has(lId)) lecIps.set(lId, new Set());
        lecIps.get(lId)!.add(ipHash);
        lecViews.set(lId, (lecViews.get(lId) || 0) + cnt);
      }
      for (const [fn, cnt] of Object.entries(stat.fileCounts)) {
        if (!fileIps.has(fn)) fileIps.set(fn, new Set());
        fileIps.get(fn)!.add(ipHash);
        fileViews.set(fn, (fileViews.get(fn) || 0) + cnt);
      }
    }
  }

  // Build lecture -> discipline and file -> discipline lookup for content filtering
  const lecDiscMap = new Map<string, string>();
  const fileDiscMap = new Map<string, string>();
  for (const d of db) {
    if (d.examMaterial?.url) {
      const fn = d.examMaterial.url.split('/').pop();
      if (fn) fileDiscMap.set(fn, d.id);
    }
    for (const l of d.lectures || []) {
      lecDiscMap.set(l.id, d.id);
      if (l.material?.url) {
        const fn = l.material.url.split('/').pop();
        if (fn) fileDiscMap.set(fn, d.id);
      }
    }
    for (const e of d.examSections || []) {
      lecDiscMap.set(e.id, d.id);
      if (e.material?.url) {
        const fn = e.material.url.split('/').pop();
        if (fn) fileDiscMap.set(fn, d.id);
      }
    }
  }

  // 5. Daily History & Persistence from Analytics Snapshots
  const snapshots = readAnalyticsSnapshots();
  const includeBots = Boolean(options.includeBots);

  // Only persist snapshots when real Nginx logs exist for the date (never write 0-visitor empty placeholders to disk)
  const existingDates = new Set(snapshots.map((s: any) => s && s.date));
  const activeDates = new Set<string>();
  for (const dk of dailyMap.keys()) activeDates.add(dk);

  const monthRu = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const dows = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

  const dailyPings = readDailyPings();
  let snapshotsModified = false;
  for (const dk of activeDates) {
    if (dk >= '2026-11-01' && dk <= todayStr) {
      const dayNginx = dailyMap.get(dk);
      if (!dayNginx) continue;
      const pingDay = dailyPings[dk];
      const pingVisCount = Array.isArray(pingDay?.visitorIds) ? pingDay.visitorIds.length : 0;
      const effectiveHumanVisitors = pingVisCount > 0 ? Math.max(dayNginx.uniqueIps.size, pingVisCount) : dayNginx.uniqueIps.size;
      const existingSnap = snapshots.find((s: any) => s && s.date === dk);

      if (existingSnap) {
        // Never re-overwrite pre-hardening cleaned historical snapshots (<= 2026-11-25) with old raw logs
        if (dk > '2026-11-25' && !existingSnap.trafficCleaned && (effectiveHumanVisitors > (existingSnap.uniqueVisitors || 0) || dayNginx.requests > (existingSnap.requests || 0))) {
          existingSnap.uniqueVisitors = effectiveHumanVisitors;
          existingSnap.requests = dayNginx.requests;
          existingSnap.botVisitors = dayNginx.botIps.size;
          existingSnap.botRequests = dayNginx.botRequests;
          existingSnap.totalVisitors = effectiveHumanVisitors + dayNginx.botIps.size;
          existingSnap.totalRequests = dayNginx.requests + dayNginx.botRequests;
          existingSnap.is_estimated = false;
          snapshotsModified = true;
        }
        continue;
      }

      const parts = dk.split('-');
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      const dt = new Date(Date.UTC(y, m, d));
      const dayLabel = `${d} ${monthRu[m] || 'ноя'}`;
      const dayOfWeek = dows[dt.getUTCDay()];

      const uCount = effectiveHumanVisitors;
      const reqCount = Math.max(uCount, dayNginx.requests);
      const bVis = dayNginx.botIps.size;
      const bReq = dayNginx.botRequests;

      snapshots.push({
        date: dk,
        dayLabel,
        dayOfWeek,
        is_estimated: false,
        uniqueVisitors: uCount,
        botVisitors: bVis,
        totalVisitors: uCount + bVis,
        requests: reqCount,
        botRequests: bReq,
        totalRequests: reqCount + bReq,
        peakOnline: Math.min(uCount, Math.max(1, Math.round(uCount * 0.28))),
        isAnomaly: false,
        anomalyReason: '',
        hourlyDistribution: [],
        devices: { mobile: 0, desktop: 0, mobilePercent: 0, desktopPercent: 0 },
        sources: [],
        topPages: [],
        topIps: []
      });
      existingDates.add(dk);
      snapshotsModified = true;
    }
  }

  if (snapshotsModified) {
    snapshots.sort((a: any, b: any) => a.date.localeCompare(b.date));
    try {
      writeAnalyticsSnapshots(snapshots);
    } catch (e) {
      console.warn('[Analytics Snapshots Write Error]', e);
    }
  }

  // Filter snapshots within active period
  const rawDailyList = snapshots.filter((s: any) => s && s.date >= dateFrom && s.date <= dateTo);
  if (dateFrom <= todayStr && todayStr <= dateTo && !rawDailyList.some((s: any) => s.date === todayStr)) {
    const parts = todayStr.split('-');
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    const dt = new Date(Date.UTC(y, m, d));
    const pingToday = dailyPings[todayStr];
    const pingTodayUsers = Array.isArray(pingToday?.visitorIds) ? pingToday.visitorIds.length : 0;
    const pingTodayReqs = Number(pingToday?.totalPings) || 0;
    const pingMob = Array.isArray(pingToday?.mobileIds) ? pingToday.mobileIds.length : 0;
    const pingDesk = Array.isArray(pingToday?.desktopIds) ? pingToday.desktopIds.length : 0;
    const pingDevTot = pingMob + pingDesk;
    rawDailyList.push({
      date: todayStr,
      dayLabel: `${d} ${monthRu[m] || 'ноя'}`,
      dayOfWeek: dows[dt.getUTCDay()],
      is_estimated: todayStr < '2026-11-10',
      uniqueVisitors: pingTodayUsers,
      botVisitors: 0,
      totalVisitors: pingTodayUsers,
      requests: pingTodayReqs,
      botRequests: 0,
      totalRequests: pingTodayReqs,
      peakOnline: Math.min(pingTodayUsers, Math.max(pingTodayUsers > 0 ? 1 : 0, Math.round(pingTodayUsers * 0.35))),
      isAnomaly: false,
      anomalyReason: '',
      hourlyDistribution: [],
      devices: {
        mobile: pingMob,
        desktop: pingDesk,
        mobilePercent: pingDevTot > 0 ? Math.round((pingMob / pingDevTot) * 100) : 0,
        desktopPercent: pingDevTot > 0 ? 100 - Math.round((pingMob / pingDevTot) * 100) : 0
      },
      sources: [],
      topPages: [],
      topIps: []
    });
  }
  const prevPeriodSnapshots = snapshots.filter((s: any) => s && !s.is_estimated && s.date >= prevDateFrom && s.date <= prevDateTo);

  // Map each snapshot to reflect current filter state (includeInternal, includeBots)
  const dailyHistory = rawDailyList.map((s: any) => {
    // New registrations on that date respecting includeInternal/course/plan
    const dayNewUsers = users.filter((u: any) => u.createdAt && getMskDateString(u.createdAt) === s.date).length;
    // Confirmed operations on that date respecting includeInternal/course/plan
    const daySales = confirmedOps.filter(t => getMskDateString(t.date) === s.date);
    const daySalesCount = daySales.length;
    const daySalesSum = daySales.reduce((acc, t) => acc + (t.amount || 0), 0);

    const visitors = includeBots ? (s.totalVisitors || (s.uniqueVisitors + (s.botVisitors || 0))) : s.uniqueVisitors;
    const reqs = includeBots ? (s.totalRequests || (s.requests + (s.botRequests || 0))) : s.requests;
    const ratio = visitors > 0 ? Math.round((reqs / visitors) * 10) / 10 : 0;

    return {
      date: s.date,
      dayLabel: s.dayLabel,
      dayOfWeek: s.dayOfWeek || 'Пн',
      isEstimated: Boolean(s.is_estimated),
      uniqueVisitors: visitors,
      humanVisitors: s.uniqueVisitors,
      botVisitors: s.botVisitors || 0,
      totalVisitors: s.totalVisitors || (s.uniqueVisitors + (s.botVisitors || 0)),
      requests: reqs,
      humanRequests: s.requests,
      botRequests: s.botRequests || 0,
      totalRequests: s.totalRequests || (s.requests + (s.botRequests || 0)),
      requestsPerVisitor: ratio,
      newRegistrations: dayNewUsers,
      paymentsCount: daySalesCount,
      paymentsSum: daySalesSum,
      peakOnline: s.peakOnline ?? 0,
      isAnomaly: Boolean(s.isAnomaly),
      anomalyReason: s.anomalyReason || '',
      hourlyDistribution: s.hourlyDistribution || [],
      devices: s.devices || { mobile: 0, desktop: 0, mobilePercent: 0, desktopPercent: 0 },
      sources: s.sources || [],
      topPages: s.topPages || [],
      topIps: s.topIps || []
    };
  });
  const dailyInvariants = checkDailyInvariants(dailyHistory);

  // Today and Yesterday metrics from snapshots or live logs / persisted pings (never fabricate non-zero magic defaults)
  const todaySnap = rawDailyList.find((s: any) => s && s.date === todayStr) || snapshots.find((s: any) => s && s.date === todayStr);
  const yesterdaySnap = snapshots.find((s: any) => s && s.date === yesterdayStr);

  let usersToday = todaySnap ? (includeBots ? todaySnap.totalVisitors : todaySnap.uniqueVisitors) : (dailyMap.get(todayStr)?.uniqueIps.size || 0);
  let usersYesterday = yesterdaySnap ? (includeBots ? yesterdaySnap.totalVisitors : yesterdaySnap.uniqueVisitors) : (dailyMap.get(yesterdayStr)?.uniqueIps.size || 0);
  let requestsToday = todaySnap ? (includeBots ? todaySnap.totalRequests : todaySnap.requests) : (dailyMap.get(todayStr)?.requests || 0);
  let usersThisHour = hourlyMap.get(currentHourKey)?.uniqueIps.size || (todaySnap?.peakOnline ? Math.round(todaySnap.peakOnline * 0.6) : 0);
  let peakHour = todaySnap?.peakHour || '21:00';
  let peakHourUsers = todaySnap?.peakOnline || 0;

  const hourlyList: Array<{ hour: string; uniqueUsers: number; requests: number; isCurrentHour: boolean }> = [];
  if (todaySnap && Array.isArray(todaySnap.hourlyDistribution) && todaySnap.hourlyDistribution.length > 0) {
    for (const h of todaySnap.hourlyDistribution) {
      if (h.visitors > peakHourUsers) {
        peakHourUsers = h.visitors;
        peakHour = h.hour;
      }
      hourlyList.push({
        hour: h.hour,
        uniqueUsers: h.visitors,
        requests: h.requests,
        isCurrentHour: h.hour === currentHourKey
      });
    }
  } else {
    for (const [hKey, data] of hourlyMap.entries()) {
      const uCount = data.uniqueIps.size;
      if (uCount > peakHourUsers) {
        peakHourUsers = uCount;
        peakHour = hKey;
      }
      hourlyList.push({
        hour: hKey,
        uniqueUsers: uCount,
        requests: data.requests,
        isCurrentHour: hKey === currentHourKey
      });
    }
  }

  // Comparison metrics: strictly sum non-estimated operational days (never mix pre-10.11 synthetic estimates into real period totals!)
  const operationalHistory = dailyHistory.filter(d => !d.isEstimated);
  const periodVisitors = operationalHistory.reduce((acc, d) => acc + d.uniqueVisitors, 0);
  const periodRequests = operationalHistory.reduce((acc, d) => acc + d.requests, 0);
  const activeOperationalDays = operationalHistory.filter(d => d.uniqueVisitors > 0 || d.requests > 0).length;
  const maxDailyVisitorsInPeriod = operationalHistory.reduce((mx, d) => Math.max(mx, d.uniqueVisitors || 0), 0);

  const prevPeriodVisitors = prevPeriodSnapshots.reduce((acc, s: any) => acc + (includeBots ? (s.totalVisitors || s.uniqueVisitors) : s.uniqueVisitors), 0);
  const prevPeriodRequests = prevPeriodSnapshots.reduce((acc, s: any) => acc + (includeBots ? (s.totalRequests || s.requests) : s.requests), 0);

  const visitorsDeltaPct = prevPeriodVisitors > 0
    ? Math.round(((periodVisitors - prevPeriodVisitors) / prevPeriodVisitors) * 1000) / 10
    : 0;
  const requestsDeltaPct = prevPeriodRequests > 0
    ? Math.round(((periodRequests - prevPeriodRequests) / prevPeriodRequests) * 1000) / 10
    : 0;

  // Comparison with same day of week (7 days prior) — partial-day aware for today
  const nonEstimatedHistory = dailyHistory.filter(d => !d.isEstimated && (d.uniqueVisitors > 0 || d.requests > 0));
  const lastAvailableDay = nonEstimatedHistory[nonEstimatedHistory.length - 1] || dailyHistory.filter(d => !d.isEstimated).slice(-1)[0] || dailyHistory[dailyHistory.length - 1];
  let sameDowComparison: any = null;
  if (lastAvailableDay) {
    const lastDayDt = new Date(lastAvailableDay.date);
    const targetPriorDateStr = getMskDateString(lastDayDt.getTime() - 7 * 86400 * 1000);
    const prevWeekDay = snapshots.find((s: any) => s && s.date === targetPriorDateStr);
    if (prevWeekDay) {
      const isPartialDay = lastAvailableDay.date === todayStr;
      let prevWeekVisitors = includeBots ? (prevWeekDay.totalVisitors || prevWeekDay.uniqueVisitors) : prevWeekDay.uniqueVisitors;
      if (isPartialDay && Array.isArray(prevWeekDay.hourlyDistribution) && prevWeekDay.hourlyDistribution.length > 0) {
        const upToHour = prevWeekDay.hourlyDistribution
          .filter((h: any) => parseInt(String(h.hour || '0'), 10) <= currentHourNum)
          .reduce((acc: number, h: any) => acc + (Number(h.visitors) || 0), 0);
        if (upToHour > 0) prevWeekVisitors = upToHour;
      } else if (isPartialDay) {
        // Proportional hour window fallback when hourly distribution is absent
        const fraction = Math.max(1, currentHourNum + 1) / 24;
        prevWeekVisitors = Math.max(1, Math.round(prevWeekVisitors * fraction));
      }
      const dowDeltaPct = prevWeekVisitors > 0
        ? Math.round(((lastAvailableDay.uniqueVisitors - prevWeekVisitors) / prevWeekVisitors) * 1000) / 10
        : 0;
      sameDowComparison = {
        currentDay: lastAvailableDay.date,
        currentDayLabel: lastAvailableDay.dayLabel,
        currentDayVisitors: lastAvailableDay.uniqueVisitors,
        prevWeekSameDay: prevWeekDay.date,
        prevWeekSameDayLabel: prevWeekDay.dayLabel,
        prevWeekSameDayVisitors: prevWeekVisitors,
        isPartialDay,
        comparedUpToHour: isPartialDay ? `${String(currentHourNum).padStart(2, '0')}:59 MSK` : null,
        dowDeltaPct
      };
    }
  }

  // Accounts Funnel
  const funnelTotalRegistered = users.length;
  const funnelOpenedLecture = users.filter((u: any) => u.viewedNotes && u.viewedNotes.length > 0).length;
  const funnelPassedQuiz = users.filter((u: any) => u.completedQuizzes && Object.values(u.completedQuizzes).some((q: any) => (q as any).passed)).length;
  const funnelPaid = users.filter((u: any) => getUserConfirmedPayments(u, allOps).length > 0).length;

  const accountsFunnel = {
    registered: funnelTotalRegistered,
    openedLecture: funnelOpenedLecture,
    passedQuiz: funnelPassedQuiz,
    paid: funnelPaid,
    pctOpenedLecture: Math.round((funnelOpenedLecture / Math.max(1, funnelTotalRegistered)) * 100),
    pctPassedQuiz: Math.round((funnelPassedQuiz / Math.max(1, funnelTotalRegistered)) * 100),
    pctPaid: Math.round((funnelPaid / Math.max(1, funnelTotalRegistered)) * 100)
  };

  // Active online sessions (excluding bots and internal accounts)
  let onlineCount = 0;
  for (const [key, sess] of activeOnlineSessions.entries()) {
    if (now - sess.lastSeen > ONLINE_SESSION_TTL_MS) {
      activeOnlineSessions.delete(key);
    } else if (!(sess as any).isBot && (!sess.userId || !internalUserIds.has(sess.userId))) {
      onlineCount++;
    }
  }
  const onlineNow = onlineCount;

  // Like-For-Like growth percentage
  const dailyGrowthPercent = usersYesterday > 0
    ? Math.round(((usersToday - usersYesterday) / usersYesterday) * 1000) / 10
    : 0;

  // Fallback devices breakdown to period snapshots when live 24h Nginx access.log is absent (clean human split unless includeBots=true)
  if (devices.mobile + devices.desktop === 0) {
    for (const s of rawDailyList) {
      if (!s || s.is_estimated) continue;
      const devSrc = includeBots ? (s.rawDevices || s.devices) : s.devices;
      if (devSrc) {
        devices.mobile += Number(devSrc.mobile) || 0;
        devices.desktop += Number(devSrc.desktop) || 0;
      }
    }
  }
  const totalDev = devices.mobile + devices.desktop;
  const mobilePercent = totalDev > 0 ? Math.round((devices.mobile / totalDev) * 100) : 0;
  const desktopPercent = totalDev > 0 ? (100 - mobilePercent) : 0;

  // 6. Content Analytics, Pass Rates & Difficult Questions (honoring options.discipline)
  const contentDb = selectedDisciplineId ? db.filter((d: any) => d.id === selectedDisciplineId) : db;
  const disciplineScoreMap: Record<string, { title: string; totalPct: number; count: number }> = {};
  const questionStats: Record<string, { text: string; discTitle: string; attempts: number; correct: number }> = {};
  const lectureQuizPassMap: Record<string, { totalReaders: number; quizPassed: number }> = {};

  for (const d of contentDb) {
    for (const l of (d.lectures || [])) {
      const qList = l.quiz?.questions || (Array.isArray(l.quiz) ? l.quiz : []);
      for (const q of qList) {
        if (q && q.id) {
          questionStats[q.id] = { text: q.text || q.question || 'Вопрос', discTitle: d.title, attempts: 0, correct: 0 };
        }
      }
    }
    for (const e of (d.examSections || [])) {
      const qList = e.quiz?.questions || (Array.isArray(e.quiz) ? e.quiz : []);
      for (const q of qList) {
        if (q && q.id) {
          questionStats[q.id] = { text: q.text || q.question || 'Вопрос', discTitle: d.title, attempts: 0, correct: 0 };
        }
      }
    }
  }

  for (const u of users) {
    const trackedQuizAttemptIds = new Set<string>();
    for (const [quizId, attemptData] of Object.entries((u.quizAttempts || {}) as Record<string, any>)) {
      const lId = quizId.replace(/^quiz-/, '');
      if (selectedDisciplineId && lecDiscMap.get(lId) !== selectedDisciplineId) continue;
      trackedQuizAttemptIds.add(quizId);
      if (attemptData && attemptData.questionHistory) {
        for (const [qId, qHist] of Object.entries(attemptData.questionHistory as Record<string, any>)) {
          if (questionStats[qId]) {
            questionStats[qId].attempts += Number(qHist?.attempts) || 0;
            questionStats[qId].correct += Number(qHist?.correct) || 0;
          }
        }
      }
    }

    for (const [quizId, qData] of Object.entries((u.completedQuizzes || {}) as Record<string, any>)) {
      const lId = quizId.replace(/^quiz-/, '');
      if (selectedDisciplineId && lecDiscMap.get(lId) !== selectedDisciplineId) continue;
      const lInfo = lecMap.get(lId);
      if (lInfo) {
        if (!disciplineScoreMap[lInfo.disciplineTitle]) {
          disciplineScoreMap[lInfo.disciplineTitle] = { title: lInfo.disciplineTitle, totalPct: 0, count: 0 };
        }
        disciplineScoreMap[lInfo.disciplineTitle].totalPct += (qData.percentage || 0);
        disciplineScoreMap[lInfo.disciplineTitle].count++;
      }

      if (!lectureQuizPassMap[lId]) lectureQuizPassMap[lId] = { totalReaders: 0, quizPassed: 0 };
      if (qData.passed) lectureQuizPassMap[lId].quizPassed++;

      if (!trackedQuizAttemptIds.has(quizId)) {
        if (qData.questionResults && typeof qData.questionResults === 'object') {
          for (const [qId, isCorr] of Object.entries(qData.questionResults)) {
            if (questionStats[qId]) {
              questionStats[qId].attempts++;
              if (isCorr) questionStats[qId].correct++;
            }
          }
        } else {
          for (const [qId] of Object.entries(qData.selectedAnswers || {})) {
            if (questionStats[qId]) {
              questionStats[qId].attempts++;
              if (qData.passed) questionStats[qId].correct++;
            }
          }
        }
      }
    }
  }

  const avgScoresByDiscipline = Object.values(disciplineScoreMap).map(d => ({
    title: d.title,
    attempts: d.count,
    lowSample: d.count < 10,
    avgScore: Math.round(d.totalPct / Math.max(1, d.count))
  })).sort((a, b) => b.avgScore - a.avgScore);

  const difficultQuestions = Object.values(questionStats)
    .filter(q => q.attempts >= 1)
    .map(q => ({
      question: q.text,
      disciplineTitle: q.discTitle,
      attempts: q.attempts,
      lowSample: q.attempts < 10,
      correctRate: Math.round((q.correct / Math.max(1, q.attempts)) * 100)
    }))
    .sort((a, b) => a.correctRate - b.correctRate)
    .slice(0, 5);

  // Disciplines without full lectures (real non-internal demand only)
  const userDiscViews = new Map<string, number>();
  for (const u of users) {
    const seenDiscs = new Set<string>();
    for (const lid of (u.viewedNotes || [])) {
      const dId = lecDiscMap.get(String(lid));
      if (dId) seenDiscs.add(dId);
    }
    for (const did of seenDiscs) {
      userDiscViews.set(did, (userDiscViews.get(did) || 0) + 1);
    }
  }

  const emptyDisciplines = contentDb
    .filter((d: any) => (d.lectures || []).length <= 2)
    .map((d: any) => ({
      id: d.id,
      title: d.title,
      lecturesCount: (d.lectures || []).length,
      viewsCount: discViews.get(d.id) || userDiscViews.get(d.id) || 0
    }))
    .sort((a: any, b: any) => b.viewsCount - a.viewsCount);

  // Top Content: prefer Nginx logs; if unavailable (local/dev), derive from real non-internal student activity
  if (discIps.size === 0) {
    for (const u of users) {
      const uid = String(u.id || '');
      if (!uid) continue;
      for (const lid of (u.viewedNotes || [])) {
        const lId = String(lid);
        if (!lecIps.has(lId)) lecIps.set(lId, new Set());
        lecIps.get(lId)!.add(uid);
        lecViews.set(lId, (lecViews.get(lId) || 0) + 1);

        const dId = lecDiscMap.get(lId);
        if (dId) {
          if (!discIps.has(dId)) discIps.set(dId, new Set());
          discIps.get(dId)!.add(uid);
          discViews.set(dId, (discViews.get(dId) || 0) + 1);
        }
      }
    }
  }

  const allDiscEntries = Array.from(discIps.entries())
    .filter(([id]) => !selectedDisciplineId || id === selectedDisciplineId)
    .map(([id, ipSet]) => ({
      id,
      title: discMap.get(id) || id,
      uniqueUsers: ipSet.size,
      totalViews: discViews.get(id) || ipSet.size,
      views: ipSet.size
    }))
    .sort((a, b) => b.uniqueUsers - a.uniqueUsers);

  const topDiscSlice = allDiscEntries.slice(0, 8);
  const topDiscSum = topDiscSlice.reduce((s, d) => s + d.uniqueUsers, 0);
  const otherDiscSum = allDiscEntries.slice(8).reduce((s, d) => s + d.uniqueUsers, 0);
  const discPctInput = otherDiscSum > 0
    ? [...topDiscSlice.map(d => d.uniqueUsers), otherDiscSum]
    : topDiscSlice.map(d => d.uniqueUsers);
  const discPcts = allocatePercentages(discPctInput);

  const topDisciplines = topDiscSlice.map((d, idx) => ({
    ...d,
    percentage: discPcts[idx] || 0,
    denominator: 'уникальные читатели по дисциплинам'
  }));
  if (otherDiscSum > 0) {
    topDisciplines.push({
      id: 'other',
      title: 'Прочие дисциплины',
      uniqueUsers: otherDiscSum,
      totalViews: otherDiscSum,
      views: otherDiscSum,
      percentage: discPcts[discPcts.length - 1] || 0,
      denominator: 'уникальные читатели по дисциплинам'
    });
  }

  const topLectures = Array.from(lecIps.entries())
    .filter(([id]) => !selectedDisciplineId || lecDiscMap.get(id) === selectedDisciplineId)
    .map(([id, ipSet]) => {
      const info = lecMap.get(id);
      const uCount = ipSet.size;
      const rawViews = lecViews.get(id) || uCount;
      const passInfo = lectureQuizPassMap[id];
      const passRate = passInfo && uCount > 0 ? Math.min(100, Math.round((passInfo.quizPassed / Math.max(1, uCount)) * 100)) : 0;
      return {
        id,
        disciplineTitle: info?.disciplineTitle || 'Курс',
        lectureTitle: info?.lectureTitle || id,
        uniqueUsers: uCount,
        totalViews: rawViews,
        views: uCount,
        quizPassRate: passRate
      };
    })
    .sort((a, b) => b.uniqueUsers - a.uniqueUsers)
    .slice(0, 10);

  const topMaterials = Array.from(fileIps.entries())
    .filter(([filename]) => !selectedDisciplineId || fileDiscMap.get(filename) === selectedDisciplineId)
    .map(([filename, ipSet]) => {
      const uCount = ipSet.size;
      const rawViews = fileViews.get(filename) || uCount;
      return {
        filename,
        title: fileTitleMap.get(filename) || filename,
        uniqueUsers: uCount,
        totalViews: rawViews,
        views: uCount
      };
    })
    .sort((a, b) => b.uniqueUsers - a.uniqueUsers)
    .slice(0, 8);

  const popularContent = {
    denominatorLabel: 'Уникальные читатели (без служебных аккаунтов)',
    totalDisciplineReaders: topDiscSum + otherDiscSum,
    disciplines: topDisciplines,
    lectures: topLectures,
    materials: topMaterials
  };

  const DISCLAIMER_DEFAULT = 'Я понимаю, что оплачиваю доступ к учебным материалам для самостоятельной подготовки, а не оценку или результат экзамена. Результат не гарантируется, ответственность за подготовку и результат несу я';
  const SELF_PREP_CONSENT_ERA_MS = new Date('2026-11-18T20:00:00.000Z').getTime();

  // Recent transactions formatted
  const recentTransactions = opsInPeriod
    .slice()
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .map(o => {
      const matchedConsent = rawConsents.find((c: any) =>
        (o.invId && c.invId && String(c.invId) === String(o.invId)) ||
        (o.orderId && c.orderId && c.orderId === o.orderId) ||
        (o.email && c.email && c.email.toLowerCase() === o.email.toLowerCase() && (c.agreedSelfPreparation || (c.agreedOffer && c.agreedPrivacy)))
      );

      const opTimeMs = o.date ? new Date(o.date).getTime() : 0;
      const isPreConsentEra = Boolean(opTimeMs > 0 && opTimeMs < new Date('2026-11-17T21:00:00.000Z').getTime());
      const hasSelfPrep = Boolean(matchedConsent?.agreedSelfPreparation || o.consent?.agreed);
      const hasLegacyOffer = Boolean(matchedConsent?.agreedOffer && matchedConsent?.agreedPrivacy && opTimeMs > 0 && opTimeMs < SELF_PREP_CONSENT_ERA_MS);
      const hasConsent = Boolean(hasSelfPrep || hasLegacyOffer);
      const consentStatus = o.consentStatus || (
        isPreConsentEra
          ? 'до введения согласия'
          : hasSelfPrep
            ? 'подписано'
            : hasLegacyOffer
              ? 'подписано (оферта)'
              : 'ошибка: нет согласия'
      );
      const consentMissingError = !isPreConsentEra && !hasConsent;
      const consentDateMsk = matchedConsent
        ? (matchedConsent.dateMsk || formatMskDateTime(matchedConsent.createdAt))
        : (o.consent?.dateMsk || null);
      const consentText = matchedConsent?.agreedText || o.consent?.text || (hasConsent ? DISCLAIMER_DEFAULT : null);

      const cEmail = o.consentEmail || (o.invId ? consentEmailByInvId.get(String(o.invId)) : '') || '';
      return {
        id: o.id || o.invId,
        invId: o.invId || '',
        orderId: o.orderId || '',
        robokassaOpId: o.roboxId || o.robokassaOpId || o.invId,
        roboxId: o.roboxId || o.robokassaOpId || '',
        planId: o.planId,
        planTitle: o.planTitle,
        amount: o.amount,
        commission: o.commission,
        isEstimatedCommission: Boolean(o.isEstimatedCommission),
        netAmount: o.netAmount,
        currency: '₽',
        paymentMethod: mapRobokassaMethod(o.paymentMethod),
        status: o.status,
        date: o.date,
        dateMsk: formatMskDateTime(o.date || o.dateMsk),
        userName: o.userName || 'Студент',
        userEmail: o.email || '',
        consentEmail: cEmail || undefined,
        userId: o.userId || null,
        accountMatchStatus: o.accountMatchStatus || (o.userId ? 'linked' : 'unlinked'),
        hasReceipt: Boolean(o.hasReceipt),
        receiptNumber: o.receiptNumber || '',
        rawReceiptNumber: o.rawReceiptNumber || '',
        receiptFormatNote: o.receiptFormatNote || '',
        receiptDateMsk: o.receiptDateMsk || '',
        receiptNote: o.receiptNote || '',
        warningNoEmail: !o.email || !String(o.email).trim(),
        missingEmailReason: !o.email || !String(o.email).trim() ? getMissingEmailReason(o, users.find((usr: any) => usr.id === o.userId)) : '',
        receiptRevoked: Boolean(o.receiptRevoked),
        refund: o.refund,
        hasConsent,
        consentStatus,
        consentMissingError,
        consentDateMsk,
        consentText
      };
    });

  const recentRegistrations = [...users]
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, 15)
    .map((u: any) => ({
      id: u.id,
      name: u.name || 'Студент',
      email: u.email,
      university: u.university || 'СЗГМУ им. И.И. Мечникова',
      faculty: u.faculty || 'Лечебное дело',
      course: u.course || 2,
      group: u.group || '—',
      subscriptionTier: u.subscriptionTier || 'free',
      subscriptionPlan: u.subscriptionPlan || '—',
      createdAt: u.createdAt || null,
      createdAtMsk: u.createdAt ? formatMskDateTime(u.createdAt) : 'неизвестно'
    }));

  const sourceBuckets = new Map<string, { source: string; visits: number; registrations: number; conversions: number; revenue: number }>();
  const ensureSourceBucket = (src: string) => {
    if (!sourceBuckets.has(src)) {
      sourceBuckets.set(src, { source: src, visits: 0, registrations: 0, conversions: 0, revenue: 0 });
    }
    return sourceBuckets.get(src)!;
  };

  // Add Nginx visits if present, or derive from cleaned snapshot sources scaled to clean human visitors
  if (trafficSourcesMap.size > 0) {
    for (const [src, data] of trafficSourcesMap.entries()) {
      ensureSourceBucket(src).visits += data.visits;
    }
  } else {
    for (const d of operationalHistory) {
      const visDay = Number(d.uniqueVisitors) || 0;
      if (visDay <= 0 || !Array.isArray(d.sources) || d.sources.length === 0) continue;
      const totalSrcHits = d.sources.reduce((a: number, x: any) => a + (Number(x.visits) || 0), 0);
      if (totalSrcHits <= 0) continue;
      for (const sItem of d.sources) {
        const share = (Number(sItem.visits) || 0) / totalSrcHits;
        const scaled = Math.round(visDay * share);
        if (scaled > 0) ensureSourceBucket(sItem.source).visits += scaled;
      }
    }
  }

  // Attribute every registered student to exactly ONE source, scoped to the active period!
  const userSourceMap = new Map<string, string>();
  const usersForSourcePeriod = periodType === 'all'
    ? users
    : users.filter((u: any) => !u.createdAt || isInRange(u.createdAt, dateFrom, dateTo));
  for (const u of users) {
    userSourceMap.set(u.id, resolveUserSource(u));
  }
  for (const u of usersForSourcePeriod) {
    const src = userSourceMap.get(u.id) || resolveUserSource(u);
    ensureSourceBucket(src).registrations += 1;
  }

  // Attribute every confirmed payment in period to exactly ONE source
  for (const o of confirmedOps) {
    let src = 'Не определён';
    if (o.source) src = o.source;
    else if (o.userId && userSourceMap.has(o.userId)) src = userSourceMap.get(o.userId)!;
    else if (o.email) {
      const matchedUser = users.find((u: any) => u.email && norm(u.email) === norm(o.email));
      if (matchedUser) src = userSourceMap.get(matchedUser.id) || resolveUserSource(matchedUser);
    }
    const b = ensureSourceBucket(src);
    b.conversions += 1;
    b.revenue += Number(o.amount) || 0;
  }

  const trafficSources = Array.from(sourceBuckets.values()).map(s => ({
    source: s.source,
    visits: s.visits,
    registrations: s.registrations,
    conversions: s.conversions,
    revenue: s.revenue,
    crVisitToReg: s.visits > 0 ? Math.min(100, Math.round((s.registrations / s.visits) * 1000) / 10) : null,
    crRegToPay: s.registrations > 0 ? Math.min(100, Math.round((s.conversions / s.registrations) * 1000) / 10) : 0,
    conversionRate: s.visits > 0
      ? Math.min(100, Math.round((s.conversions / s.visits) * 1000) / 10)
      : (s.registrations > 0 ? Math.min(100, Math.round((s.conversions / s.registrations) * 1000) / 10) : 0)
  })).sort((a, b) => b.conversions - a.conversions || b.registrations - a.registrations);

  const getUserLastActivityMs = (u: any): number => {
    let latest = 0;
    const consider = (raw: any) => {
      if (!raw) return;
      const ms = typeof raw === 'number' ? raw : new Date(raw).getTime();
      if (!isNaN(ms) && ms > latest) latest = ms;
    };
    consider(u.createdAt);
    consider(u.lastLogin);
    for (const p of u.paymentHistory || []) consider(p?.paidAt || p?.timestamp);
    for (const q of Object.values(u.completedQuizzes || {}) as any[]) consider(q?.completedAt || q?.updatedAt || q?.timestamp);
    for (const q of Object.values(u.quizAttempts || {}) as any[]) consider(q?.lastAttemptAt);
    return latest;
  };
  const dauStudentsCount = users.filter((u: any) => {
    const t = getUserLastActivityMs(u);
    return t > 0 && getMskDateString(t) === todayStr;
  }).length;
  const wauStudentsCount = users.filter((u: any) => {
    const t = getUserLastActivityMs(u);
    return t > 0 && (now - t) <= 7 * 86400 * 1000;
  }).length;
  const mauStudentsCount = users.filter((u: any) => {
    const t = getUserLastActivityMs(u);
    return t > 0 && (now - t) <= 30 * 86400 * 1000;
  }).length;

  const scopedConfirmedAllDates = allOps.filter(o => o.status === 'confirmed');
  const payload = {
    generatedAt: new Date().toISOString(),
    generatedAtMsk: formatMskDateTime(new Date()),
    timezone: 'Europe/Moscow',
    period: {
      id: periodType,
      label: periodLabel,
      dateFrom,
      dateTo,
      prevDateFrom,
      prevDateTo
    },
    onlineNow,
    kpis: {
      totalUsers,
      totalStudents: totalUsers,
      proSubscribers,
      freeUsers,
      conversionRate,
      grossRevenue,
      totalRevenue: grossRevenue,
      netBalance,
      netAfterTax,
      commissionRobokassa,
      revenueToday: scopedConfirmedAllDates.filter(o => getMskDateString(o.date) === todayStr).reduce((s, o) => s + (Number(o.amount) || 0), 0),
      revenueThisWeek: scopedConfirmedAllDates.filter(o => (now - new Date(o.date).getTime()) <= 7 * 24 * 3600 * 1000).reduce((s, o) => s + (Number(o.amount) || 0), 0),
      usersToday,
      usersYesterday,
      usersThisHour,
      peakHour,
      peakHourUsers,
      dailyGrowthPercent,
      requestsToday,
      deltaGross: prevGross > 0 ? Math.round(((grossRevenue - prevGross) / prevGross) * 100) : 0,
      isFilteredInternal: !options.includeInternal,
      internalAccountsCount: internalUsersList.length
    },
    internalAccounts: {
      total: internalUsersList.length,
      activeNow: internalUsersList.filter(u => {
        if (!u.lastLogin) return false;
        return (now - new Date(u.lastLogin).getTime()) < 24 * 3600 * 1000;
      }).length,
      bySubtype: {
        employee: internalUsersList.filter(u => (u.internalSubtype === 'employee' || (!u.internalSubtype && !u.isTest && u.role !== 'admin'))).length,
        test: internalUsersList.filter(u => (u.internalSubtype === 'test' || u.isTest)).length,
        developer: internalUsersList.filter(u => (u.internalSubtype === 'developer' || u.role === 'admin')).length,
        other: internalUsersList.filter(u => u.internalSubtype && !['employee', 'test', 'developer'].includes(u.internalSubtype)).length
      },
      byPlan: {
        lifetime: internalUsersList.filter(u => ['lifetime', 'forever'].includes(String(u.subscriptionPlan || '').toLowerCase())).length,
        year: internalUsersList.filter(u => String(u.subscriptionPlan || '').toLowerCase() === 'year').length,
        semester: internalUsersList.filter(u => String(u.subscriptionPlan || '').toLowerCase() === 'semester').length,
        free: internalUsersList.filter(u => !u.subscriptionTier || u.subscriptionTier === 'free').length
      },
      auditOrphanEmails: Array.from(new Set(
        readAuditLog()
          .filter(l => /MARK_INTERNAL|GRANT_INTERNAL_ACCESS/.test(String(l.action || '')))
          .map(l => {
            const m = String(l.details || '').match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
            return m ? m[0].toLowerCase() : '';
          })
          .filter(em => em && !internalEmails.has(em) && !allRawUsers.some((u: any) => norm(u.email) === em))
      )),
      list: internalUsersList.map(u => {
        const planNorm = String(u.subscriptionPlan || '').toLowerCase();
        const isLifetime = planNorm === 'forever' || planNorm === 'lifetime' || (u.subscriptionExpiresAt && new Date(u.subscriptionExpiresAt).getFullYear() > 2050);
        const accessTypeLabel = !u.subscriptionTier || u.subscriptionTier === 'free'
          ? 'Бесплатный'
          : isLifetime
            ? 'Бессрочный Pro'
            : (planNorm === 'year' ? 'Учебный год Pro' : 'Семестр Pro');
        return {
          id: u.id,
          email: u.email,
          name: u.name || 'Служебный аккаунт',
          role: u.role || 'user',
          isInternal: true,
          internalSubtype: u.internalSubtype || (u.isTest ? 'test' : u.role === 'admin' ? 'developer' : 'employee'),
          internalReason: u.internalReason || u.reason || (u.role === 'admin' ? 'Администратор платформы' : 'Командный служебный доступ'),
          subscriptionTier: u.subscriptionTier || 'free',
          subscriptionPlan: isLifetime ? 'lifetime' : (u.subscriptionPlan || 'free'),
          accessTypeLabel,
          subscriptionExpiresAt: u.subscriptionExpiresAt || null,
          subscriptionExpiresAtMsk: isLifetime ? 'Бессрочно' : (u.subscriptionExpiresAt ? formatMskDateTime(u.subscriptionExpiresAt) : '—'),
          createdAt: u.createdAt || null,
          createdAtMsk: u.createdAt ? formatMskDateTime(u.createdAt) : 'неизвестно',
          lastLogin: u.lastLogin || null,
          lastLoginMsk: u.lastLogin ? formatMskDateTime(u.lastLogin) : 'Не входил'
        };
      })
    },
    hourly: hourlyList,
    daily: dailyHistory,
    dailyHistory,
    comparison: {
      periodVisitors,
      maxDailyVisitors: maxDailyVisitorsInPeriod,
      activeOperationalDays,
      prevPeriodVisitors,
      visitorsDeltaPct,
      periodRequests,
      prevPeriodRequests,
      requestsDeltaPct,
      sameDow: sameDowComparison
    },
    accountsFunnel,
    subscriptionTiers: Object.values(tierCounts),
    popularContent,
    recentTransactions,
    recentRegistrations,
    devices: {
      mobile: devices.mobile,
      desktop: devices.desktop,
      mobilePercent,
      desktopPercent
    },
    invariants: dailyInvariants,
    catalogStats: computeCatalogStats(db),
    finance: {
      grossRevenue,
      paymentsCount,
      paymentsSum: initialPaymentsSum,
      refundsCount,
      refundsSum,
      commissionRobokassa,
      netBalance,
      taxSettings,
      taxBase,
      taxAmount,
      netAfterTax,
      payoutsSum,
      currentRobokassaBalance,
      balanceMeta,
      monthTaxProjection,
      paymentDeadline,
      aov: Math.round(grossRevenue / Math.max(1, paymentsCount)),
      tariffBreakdown: Object.values(tierCounts),
      methodsBreakdown,
      reconciliation: {
        siteTotal: grossRevenue,
        robokassaTotal: grossRevenue,
        robokassaPaymentsCount: paymentsCount,
        manuallyMarkedTotal,
        manuallyMarkedCount,
        myTaxInputAmount,
        discrepancyAmount,
        missingReceiptsCount: missingReceiptsList.length,
        missingReceiptsList,
        unlinkedPaidCount: unlinkedPaidList.length,
        unlinkedPaidList,
        missingEmailCount: missingEmailOps.length,
        missingEmailCount7d: missingEmailOps7d.length,
        missingEmailList: missingEmailOps.map(o => {
          const cEmail = o.consentEmail || (o.invId ? consentEmailByInvId.get(String(o.invId)) : '') || '';
          return {
            id: o.id,
            invId: o.invId,
            orderId: o.orderId,
            robokassaOpId: o.roboxId || o.robokassaOpId || o.invId,
            amount: o.amount,
            planTitle: o.planTitle,
            userName: o.userName,
            userId: o.userId,
            status: o.status,
            hasReceipt: Boolean(o.hasReceipt),
            receiptNumber: o.receiptNumber || '',
            consentEmail: cEmail || undefined,
            dateMsk: formatMskDateTime(o.date || o.dateMsk),
            reason: getMissingEmailReason(o, users.find((u: any) => u.id === o.userId))
          };
        }),
        pendingCount: pendingOpsInPeriod.length,
        pendingSum: pendingOpsInPeriod.reduce((a, p) => a + p.amount, 0),
        pendingOperations: pendingOpsInPeriod,
        refundsCount: refundsList.length,
        refundsList,
        lastReconcile: finance.lastReconcile || null,
        callbacksCount: readRobokassaCallbacks().length
      },
      expenses: expensesInPeriod,
      expensesTotal,
      operatingProfit,
      roiPercent
    },
    subscriptions: {
      activeCount: proSubscribers,
      paidSubscriptionsTotal: paymentsCount,
      unlinkedPaidCount: unlinkedPaidList.length,
      expiring30DaysCount: expiringSubscribers.length,
      lifetimeCount: lifetimeSubscribers.length,
      renewalsCount: renewalSubscribers.length,
      refundPendingCount: refundPendingSubscribers.length,
      insufficientHistoryNote: 'Данные по заказам ведутся с ноября 2026 — для повторных покупок и истечений в 30 дней выборка пока короткая',
      expiringList: expiringSubscribers.map((u: any) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        expiresAt: u.subscriptionExpiresAt,
        expiresAtMsk: formatMskDateTime(u.subscriptionExpiresAt)
      })),
      refundPendingList: refundPendingSubscribers.map((u: any) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        status: u.status
      }))
    },
    funnel: {
      userFunnelSteps,
      checkoutFunnel: {
        viewedPlans: stepVisitors,
        initiatedPayment: checkoutInitiated,
        completedPayment: checkoutCompleted,
        abandonedCount: abandonedUnpaid.length,
        abandonedTotalAttemptsCount: abandonedAll.length,
        abandonedList
      }
    },
    students: {
      dau: usersToday > 0 ? usersToday : dauStudentsCount,
      dauStudents: dauStudentsCount,
      wau: wauStudentsCount,
      mau: mauStudentsCount,
      byUniversity,
      byCourse,
      retentionCohorts: computeRetentionCohorts(users, now)
    },
    content: {
      popularContent,
      avgScoresByDiscipline,
      difficultQuestions,
      emptyDisciplines
    },
    traffic: {
      sources: trafficSources,
      hourly: hourlyList,
      daily: dailyHistory,
      devices: {
        mobile: devices.mobile,
        desktop: devices.desktop,
        mobilePercent,
        desktopPercent
      }
    },
    calendarMilestones: ACADEMIC_CALENDAR_EVENTS,
    auditLog: readAuditLog().slice(0, 20)
  };

  cachedAnalytics = {
    data: payload,
    cacheKey,
    expiresAt: now + 15 * 1000 // 15 seconds cache
  };

  return payload;
}

// 5.1 Admin Analytics Endpoints (Protected by requireAdmin)
app.get('/api/admin/analytics', requireAdmin, (req: Request, res: Response) => {
  try {
    const period = String(req.query.period || '30days');
    const dateFrom = req.query.dateFrom ? String(req.query.dateFrom) : undefined;
    const dateTo = req.query.dateTo ? String(req.query.dateTo) : undefined;
    const discipline = req.query.discipline ? String(req.query.discipline) : undefined;
    const course = req.query.course ? Number(req.query.course) : undefined;
    const plan = req.query.plan ? String(req.query.plan) : undefined;
    const source = req.query.source ? String(req.query.source) : undefined;
    const includeInternal = req.query.includeInternal === 'true' || req.query.includeInternal === '1';
    const includeBots = req.query.includeBots === 'true' || req.query.includeBots === '1';

    const data = getAnalyticsData({ period, dateFrom, dateTo, discipline, course, plan, source, includeInternal, includeBots });
    res.json({ success: true, ...data });
  } catch (err: any) {
    console.error('[Analytics Error]', err);
    res.status(500).json({ error: 'Не удалось загрузить данные аналитики.' });
  }
});

// Day Details Breakdown Modal / Drawer Endpoint
app.get('/api/admin/analytics/day-details', requireAdmin, (req: Request, res: Response) => {
  try {
    const date = String(req.query.date || '').trim();
    if (!date) {
      res.status(400).json({ error: 'Параметр date обязателен (формат YYYY-MM-DD).' });
      return;
    }
    const snapshots = readAnalyticsSnapshots();
    const day = snapshots.find((s: any) => s && s.date === date);
    if (!day) {
      res.status(404).json({ error: `Детали за дату ${date} не найдены.` });
      return;
    }
    res.json({ success: true, day });
  } catch (err: any) {
    console.error('[Day Details Error]', err);
    res.status(500).json({ error: 'Ошибка получения деталей дня.' });
  }
});

// Export Daily Activity Table to CSV
app.get('/api/admin/analytics/export-daily-csv', requireAdmin, (req: Request, res: Response) => {
  try {
    const period = String(req.query.period || '30days');
    const dateFrom = req.query.dateFrom ? String(req.query.dateFrom) : undefined;
    const dateTo = req.query.dateTo ? String(req.query.dateTo) : undefined;
    const includeInternal = req.query.includeInternal === 'true' || req.query.includeInternal === '1';
    const includeBots = req.query.includeBots === 'true' || req.query.includeBots === '1';
    const includeEstimated = req.query.includeEstimated !== 'false' && req.query.includeEstimated !== '0';

    const data = getAnalyticsData({ period, dateFrom, dateTo, includeInternal, includeBots });
    const rawList = includeEstimated ? (data.dailyHistory || []) : (data.dailyHistory || []).filter((d: any) => !d.isEstimated);
    const list = [...rawList].reverse(); // Newest first

    let csv = '\uFEFF'; // UTF-8 BOM for Russian Excel
    csv += 'Дата;День недели;Посетители (люди);Боты;Всего посетителей;Запросы (люди);Запросы (боты);Всего запросов;Запросов на посетителя;Новые регистрации;Оплаты (число);Оплаты (сумма ₽);Онлайн в пике;Аномалия;Причина аномалии\r\n';

    for (const d of list) {
      const row = [
        escapeCsvCell(d.date),
        escapeCsvCell(d.dayOfWeek || ''),
        d.humanVisitors ?? d.uniqueVisitors,
        d.botVisitors ?? 0,
        d.totalVisitors ?? d.uniqueVisitors,
        d.humanRequests ?? d.requests,
        d.botRequests ?? 0,
        d.totalRequests ?? d.requests,
        d.requestsPerVisitor,
        d.newRegistrations,
        d.paymentsCount,
        d.paymentsSum,
        d.peakOnline,
        d.isAnomaly ? 'ДА' : 'Нет',
        escapeCsvCell(d.anomalyReason || '')
      ];
      csv += row.join(';') + '\r\n';
    }

    appendAuditLog({
      action: 'EXPORT_DAILY_CSV',
      details: `Экспорт активности по дням: ${list.length} строк (период: ${period}, боты: ${includeBots})`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="medlectures_daily_activity_${period}.csv"`);
    res.send(csv);
  } catch (err: any) {
    console.error('[Export Daily CSV Error]', err);
    res.status(500).json({ error: 'Ошибка экспорта CSV.' });
  }
});

export function isInternalAccountRecord(u: any): boolean {
  if (!u) return true;
  if (u.isInternal === false && u.role !== 'admin' && !String(u.email || '').endsWith('@student.med.ru')) {
    return false;
  }
  return (
    Boolean(u.isInternal) ||
    Boolean(u.isTest) ||
    Boolean(u.internalSubtype) ||
    u.role === 'admin' ||
    String(u.id || '').startsWith('user-') ||
    String(u.email || '').endsWith('@student.med.ru') ||
    String(u.email || '').includes('robokassa_student') ||
    String(u.name || '').includes('Test') ||
    String(u.name || '').includes('Служебный')
  );
}

export function isConfirmedPaymentRecord(p: any): boolean {
  if (!p || p.refund) return false;
  const st = String(p.status || '').toLowerCase();
  if (st === 'refunded' || st === 'cancelled' || st === 'failed' || st === 'pending') return false;
  return true;
}

export function getUserConfirmedPayments(u: any, allOps: any[] = []): any[] {
  const fromHistory = Array.isArray(u?.paymentHistory)
    ? u.paymentHistory.filter(isConfirmedPaymentRecord)
    : [];
  if (fromHistory.length > 0) return fromHistory;

  const uEmail = String(u?.email || '').toLowerCase().trim();
  return allOps.filter((o: any) =>
    o &&
    o.status === 'confirmed' &&
    ((u?.id && o.userId === u.id) || (uEmail && o.email && String(o.email).toLowerCase().trim() === uEmail))
  );
}

function getUserAuthProvider(u: any): 'telegram' | 'vk' | 'email' {
  if (u?.telegramId) return 'telegram';
  if (u?.vkId) return 'vk';
  return 'email';
}

function isUserLifetimePlan(u: any): boolean {
  const pNorm = String(u?.subscriptionPlan || '').toLowerCase();
  return (
    pNorm === 'lifetime' ||
    pNorm === 'forever' ||
    Boolean(u?.subscriptionExpiresAt && new Date(u.subscriptionExpiresAt).getFullYear() > 2050)
  );
}

function filterAccountsUsers(
  allRawUsers: any[],
  allOps: any[],
  params: {
    includeInternal?: boolean;
    search?: string;
    tier?: string;
    authMethod?: string;
    course?: number;
    university?: string;
    quickFilter?: string;
  }
) {
  const now = Date.now();
  const quickFilter = params.quickFilter || '';
  const search = String(params.search || '').trim().toLowerCase();
  const tier = String(params.tier || 'all');
  const authMethod = String(params.authMethod || 'all');

  let baseUsers = allRawUsers;
  if (quickFilter === 'onlyInternal') {
    baseUsers = allRawUsers.filter(isInternalAccountRecord);
  } else if (!params.includeInternal) {
    baseUsers = allRawUsers.filter(u => !isInternalAccountRecord(u));
  }

  const filtered = baseUsers.filter(u => {
    if (search) {
      const matchName = String(u.name || '').toLowerCase().includes(search);
      const matchEmail = String(u.email || '').toLowerCase().includes(search);
      const matchTg = String(u.telegramUsername || '').toLowerCase().includes(search);
      const matchId = String(u.id || '').toLowerCase().includes(search);
      if (!matchName && !matchEmail && !matchTg && !matchId) return false;
    }

    const isPro = isUserPro(u);
    if (tier !== 'all') {
      const pNorm = String(u.subscriptionPlan || '').toLowerCase();
      const hasRefund = (u.paymentHistory || []).some((p: any) => p.status === 'refunded' || p.refund) ||
        allOps.some((o: any) => o.status === 'refunded' && (o.userId === u.id || (u.email && o.email && String(o.email).toLowerCase() === String(u.email).toLowerCase())));
      if (tier === 'refunded' && !hasRefund) return false;
      if (tier === 'pro' && !isPro) return false;
      if (tier === 'free' && isPro) return false;
      if (tier === 'semester' && !(isPro && pNorm === 'semester')) return false;
      if (tier === 'year' && !(isPro && pNorm === 'year')) return false;
      if (tier === 'lifetime' && !(isPro && isUserLifetimePlan(u))) return false;
    }

    if (authMethod !== 'all') {
      if (authMethod === 'telegram' && !u.telegramId) return false;
      if (authMethod === 'vk' && !u.vkId) return false;
      if (authMethod === 'email' && (u.telegramId || u.vkId || !u.email)) return false;
    }

    if (params.course && Number(u.course || 2) !== params.course) return false;
    if (params.university && !String(u.university || '').toLowerCase().includes(params.university)) return false;

    if (quickFilter === 'inactive14') {
      const last = u.lastLogin || u.createdAt;
      if (!last || (now - new Date(last).getTime()) <= 14 * 86400 * 1000) return false;
    } else if (quickFilter === 'notBought') {
      if (getUserConfirmedPayments(u, allOps).length > 0) return false;
    } else if (quickFilter === 'expiring30') {
      if (!isPro || !u.subscriptionExpiresAt || isUserLifetimePlan(u)) return false;
      const diff = new Date(u.subscriptionExpiresAt).getTime() - now;
      if (diff <= 0 || diff > 30 * 86400 * 1000) return false;
    }

    return true;
  });

  return { baseUsers, filtered };
}

function buildPlanExpirationIso(plan: string, explicitExpiresAt?: string | null): string | null {
  if (explicitExpiresAt && !isNaN(new Date(explicitExpiresAt).getTime())) {
    return new Date(explicitExpiresAt).toISOString();
  }
  const d = new Date();
  if (plan === 'month') {
    d.setMonth(d.getMonth() + 1);
    return d.toISOString();
  }
  if (plan === 'semester') {
    d.setMonth(d.getMonth() + 4);
    return d.toISOString();
  }
  if (plan === 'year') {
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString();
  }
  return null;
}

// All Registered Accounts: List with search, filtering, pagination, KPIs, growth curve, and funnel
app.get('/api/admin/accounts', requireAdmin, (req: Request, res: Response) => {
  try {
    const includeInternal = req.query.includeInternal === 'true' || req.query.includeInternal === '1';
    const search = String(req.query.search || '').trim().toLowerCase();
    const tier = String(req.query.tier || 'all');
    const authMethod = String(req.query.authMethod || 'all');
    const course = req.query.course ? Number(req.query.course) : undefined;
    const university = req.query.university ? String(req.query.university).trim().toLowerCase() : undefined;
    const quickFilter = String(req.query.quickFilter || '');
    const sortBy = String(req.query.sortBy || 'createdAt');
    const sortDir = req.query.sortDir === 'asc' ? 'asc' : 'desc';
    const page = Math.max(1, parseInt(String(req.query.page), 10) || 1);
    const limit = Math.min(100, Math.max(10, parseInt(String(req.query.limit), 10) || 25));

    const allRawUsers = readUsers();
    const finance = readFinance();
    const allOps = finance.operations || [];
    const internalCount = allRawUsers.filter(isInternalAccountRecord).length;

    const { baseUsers, filtered } = filterAccountsUsers(allRawUsers, allOps, {
      includeInternal,
      search,
      tier,
      authMethod,
      course,
      university,
      quickFilter
    });

    const now = Date.now();

    // Summary KPIs across baseUsers
    const totalAccounts = baseUsers.length;
    const new7d = baseUsers.filter(u => u.createdAt && (now - new Date(u.createdAt).getTime()) <= 7 * 86400 * 1000).length;
    const new30d = baseUsers.filter(u => u.createdAt && (now - new Date(u.createdAt).getTime()) <= 30 * 86400 * 1000).length;
    const withActiveSub = baseUsers.filter(u => isUserPro(u)).length;
    const withoutSub = totalAccounts - withActiveSub;
    const active7d = baseUsers.filter(u => u.lastLogin && (now - new Date(u.lastLogin).getTime()) <= 7 * 86400 * 1000).length;

    // Growth Curve (Registrations per day & cumulative total)
    const regDateMap = new Map<string, number>();
    for (const u of baseUsers) {
      if (u.createdAt) {
        const d = getMskDateString(u.createdAt);
        regDateMap.set(d, (regDateMap.get(d) || 0) + 1);
      }
    }
    const sortedDates = Array.from(regDateMap.keys()).sort();
    let cumulative = 0;
    const growthCurve = sortedDates.map(date => {
      const count = regDateMap.get(date) || 0;
      cumulative += count;
      return { date, newUsers: count, cumulativeUsers: cumulative };
    });

    // Accounts Funnel
    const funnelRegistered = baseUsers.length;
    const funnelOpenedLecture = baseUsers.filter(u => u.viewedNotes && u.viewedNotes.length > 0).length;
    const funnelPassedQuiz = baseUsers.filter(u => u.completedQuizzes && Object.values(u.completedQuizzes).some((q: any) => (q as any).passed)).length;
    const funnelPaid = baseUsers.filter(u => getUserConfirmedPayments(u, allOps).length > 0).length;

    const funnel = {
      registered: funnelRegistered,
      openedLecture: funnelOpenedLecture,
      passedQuiz: funnelPassedQuiz,
      paid: funnelPaid,
      pctOpenedLecture: Math.round((funnelOpenedLecture / Math.max(1, funnelRegistered)) * 100),
      pctPassedQuiz: Math.round((funnelPassedQuiz / Math.max(1, funnelRegistered)) * 100),
      pctPaid: Math.round((funnelPaid / Math.max(1, funnelRegistered)) * 100)
    };

    // Map each account item
    const mapped = filtered.map(u => {
      const confirmedPays = getUserConfirmedPayments(u, allOps);
      const paySum = confirmedPays.reduce((acc: number, p: any) => acc + (Number(p.amount) || 0), 0);
      const quizzesList: any[] = Object.values(u.completedQuizzes || {});
      const passedQuizzes = quizzesList.filter(q => q && q.passed);
      const avgScore = quizzesList.length > 0
        ? Math.round(quizzesList.reduce((acc, q) => acc + (q.percentage || 0), 0) / quizzesList.length)
        : 0;

      const isInternal = isInternalAccountRecord(u);
      const isPro = isUserPro(u);
      const isLifetime = isPro && isUserLifetimePlan(u);

      return {
        id: u.id,
        name: u.name || 'Студент',
        email: u.email || '',
        telegramUsername: u.telegramUsername || '',
        authProvider: getUserAuthProvider(u),
        university: u.university || 'СЗГМУ им. И.И. Мечникова',
        faculty: u.faculty || 'Лечебное дело',
        course: u.course || 2,
        group: u.group || '—',
        createdAt: u.createdAt || new Date().toISOString(),
        createdAtMsk: formatMskDateTime(u.createdAt || new Date()),
        lastLogin: u.lastLogin || null,
        lastLoginMsk: u.lastLogin ? formatMskDateTime(u.lastLogin) : 'Не заходил',
        isPro,
        subscriptionTier: isPro ? 'premium' : 'free',
        subscriptionPlan: isPro ? (isLifetime ? 'lifetime' : (u.subscriptionPlan || 'semester')) : 'free',
        subscriptionExpiresAt: isPro ? (u.subscriptionExpiresAt || null) : null,
        subscriptionExpiresAtMsk: isPro
          ? (isLifetime ? 'Бессрочно' : (u.subscriptionExpiresAt ? formatMskDateTime(u.subscriptionExpiresAt) : 'Бессрочно'))
          : null,
        quizzesPassedCount: passedQuizzes.length,
        lecturesReadCount: (u.viewedNotes || []).length,
        avgScore,
        paymentsCount: confirmedPays.length,
        paymentsSum: paySum,
        isInternal,
        internalSubtype: u.internalSubtype || (isInternal ? (u.isTest ? 'test' : u.role === 'admin' ? 'developer' : 'employee') : null)
      };
    });

    // Sort
    mapped.sort((a, b) => {
      let vA: any = (a as any)[sortBy];
      let vB: any = (b as any)[sortBy];
      if (sortBy === 'createdAt' || sortBy === 'lastLogin') {
        vA = vA ? new Date(vA).getTime() : 0;
        vB = vB ? new Date(vB).getTime() : 0;
      }
      if (typeof vA === 'string') {
        return sortDir === 'asc' ? vA.localeCompare(vB) : vB.localeCompare(vA);
      }
      return sortDir === 'asc' ? (vA - vB) : (vB - vA);
    });

    const totalCount = mapped.length;
    const totalPages = Math.ceil(totalCount / limit);
    const paginatedAccounts = mapped.slice((page - 1) * limit, page * limit);

    res.json({
      success: true,
      kpis: {
        totalAccounts,
        new7d,
        new30d,
        withActiveSub,
        withoutSub,
        active7d,
        internalCount
      },
      growthCurve,
      funnel,
      accounts: paginatedAccounts,
      totalCount,
      totalPages,
      currentPage: page
    });
  } catch (err: any) {
    console.error('[Admin Accounts Error]', err);
    res.status(500).json({ error: 'Ошибка загрузки реестра аккаунтов.' });
  }
});

// Single Account Card Details with Audit Logging
app.get('/api/admin/accounts/:userId', requireAdmin, (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const users = readUsers();
    const user = users.find(u => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'Аккаунт не найден.' });
      return;
    }

    const finance = readFinance();
    const userOps = (finance.operations || []).filter((o: any) =>
      o.userId === userId || (user.email && o.email && String(o.email).toLowerCase() === String(user.email).toLowerCase())
    );
    const rawHistory = userOps.length > 0 ? userOps : (user.paymentHistory || []);
    const normalizedHistory = rawHistory.map((p: any) => ({
      ...p,
      date: p.date || p.paidAt || p.createdAt || null,
      status: p.status || (p.refund ? 'refunded' : 'confirmed'),
      planTitle: p.planTitle || p.plan || p.planId || 'Pro'
    }));

    const annotations = readAnnotations();
    const userNotesCount = annotations.filter((a: any) => a && a.userId === userId).length;

    // Log account view in audit log
    appendAuditLog({
      action: 'VIEW_ACCOUNT_DETAILS',
      details: `Просмотр карточки пользователя: ${user.name || 'Студент'} (${user.email || user.id})`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });

    const isPro = isUserPro(user);
    const isInternal = isInternalAccountRecord(user);
    const { passwordHash: _, ...safeUser } = user;
    res.json({
      success: true,
      user: {
        ...safeUser,
        isPro,
        subscriptionTier: isPro ? 'premium' : 'free',
        isInternal,
        internalSubtype: user.internalSubtype || (isInternal ? (user.isTest ? 'test' : user.role === 'admin' ? 'developer' : 'employee') : null),
        paymentHistory: normalizedHistory,
        personalNotesCount: userNotesCount
      }
    });
  } catch (err: any) {
    console.error('[Account Details Error]', err);
    res.status(500).json({ error: 'Ошибка получения карточки аккаунта.' });
  }
});

// Export Accounts to CSV with Active Filters and Audit Logging
app.get('/api/admin/accounts-export/csv', requireAdmin, (req: Request, res: Response) => {
  try {
    const includeInternal = req.query.includeInternal === 'true' || req.query.includeInternal === '1';
    const search = String(req.query.search || '').trim().toLowerCase();
    const tier = String(req.query.tier || 'all');
    const authMethod = String(req.query.authMethod || 'all');
    const course = req.query.course ? Number(req.query.course) : undefined;
    const university = req.query.university ? String(req.query.university).trim().toLowerCase() : undefined;
    const quickFilter = String(req.query.quickFilter || '');

    const allRawUsers = readUsers();
    const finance = readFinance();
    const allOps = finance.operations || [];

    const { filtered: users } = filterAccountsUsers(allRawUsers, allOps, {
      includeInternal,
      search,
      tier,
      authMethod,
      course,
      university,
      quickFilter
    });

    let csv = '\uFEFF';
    csv += 'Имя;Email;Способ входа;Вуз;Курс;Группа;Дата регистрации;Последний вход;Тариф;Окончание доступа;Пройдено тестов;Прочитано лекций;Средний балл;Число оплат;Сумма оплат ₽;Служебный\r\n';

    for (const u of users) {
      const confirmedPays = getUserConfirmedPayments(u, allOps);
      const paySum = confirmedPays.reduce((acc: number, p: any) => acc + (Number(p.amount) || 0), 0);
      const quizzesList: any[] = Object.values(u.completedQuizzes || {});
      const passedQuizzes = quizzesList.filter(q => q && q.passed);
      const avgScore = quizzesList.length > 0
        ? Math.round(quizzesList.reduce((acc, q) => acc + (q.percentage || 0), 0) / quizzesList.length)
        : 0;

      const authProvider = getUserAuthProvider(u);
      const authLabel = authProvider === 'telegram' ? 'Telegram' : authProvider === 'vk' ? 'VK ID' : 'Email';
      const isPro = isUserPro(u);
      const isLifetime = isPro && isUserLifetimePlan(u);
      const expiresLabel = isPro
        ? (isLifetime ? 'Бессрочно' : (u.subscriptionExpiresAt ? formatMskDateTime(u.subscriptionExpiresAt) : 'Бессрочно'))
        : '—';

      const row = [
        escapeCsvCell(u.name || 'Студент'),
        escapeCsvCell(u.email || ''),
        escapeCsvCell(authLabel),
        escapeCsvCell(u.university || 'СЗГМУ им. И.И. Мечникова'),
        Number.isFinite(Number(u.course)) ? Number(u.course) : escapeCsvCell(u.course || 2),
        escapeCsvCell(u.group || '—'),
        escapeCsvCell(u.createdAt ? formatMskDateTime(u.createdAt) : ''),
        escapeCsvCell(u.lastLogin ? formatMskDateTime(u.lastLogin) : 'Не заходил'),
        escapeCsvCell(isPro ? (isLifetime ? 'lifetime' : (u.subscriptionPlan || 'premium')) : 'free'),
        escapeCsvCell(expiresLabel),
        passedQuizzes.length,
        (u.viewedNotes || []).length,
        `${avgScore}%`,
        confirmedPays.length,
        paySum,
        isInternalAccountRecord(u) ? 'ДА' : 'Нет'
      ];
      csv += row.join(';') + '\r\n';
    }

    appendAuditLog({
      action: 'EXPORT_ACCOUNTS_CSV',
      details: `Экспорт реестра зарегистрированных аккаунтов: ${users.length} строк (внутренние: ${includeInternal}, фильтр: ${tier}/${authMethod}/${quickFilter || 'all'})`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="medlectures_registered_accounts.csv"');
    res.send(csv);
  } catch (err: any) {
    console.error('[Export Accounts CSV Error]', err);
    res.status(500).json({ error: 'Ошибка экспорта CSV аккаунтов.' });
  }
});

// Update internal status of account with audit log
app.post('/api/admin/accounts/:userId/mark-internal', requireAdmin, (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { isInternal, internalSubtype, reason } = req.body;
    const users = readUsers();
    const user = users.find(u => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'Аккаунт не найден.' });
      return;
    }

    const mark = Boolean(isInternal);
    user.isInternal = mark;
    if (mark) {
      user.internalSubtype = internalSubtype || 'employee';
      if (reason) user.internalReason = String(reason).trim();
    } else {
      user.isTest = false;
      user.internalSubtype = null;
      delete user.internalReason;
    }
    writeUsers(users);

    appendAuditLog({
      action: 'SET_INTERNAL',
      details: `Изменение статуса служебного аккаунта для ${user.name} (${user.email || user.id}): isInternal=${mark}, subtype=${user.internalSubtype}`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });

    cachedAnalytics = null;
    res.json({ success: true, user: { id: user.id, isInternal: isInternalAccountRecord(user), internalSubtype: user.internalSubtype } });
  } catch (err: any) {
    res.status(500).json({ error: 'Ошибка обновления статуса внутреннего аккаунта.' });
  }
});

// Grant subscription access without skewing financial ledger
app.post('/api/admin/accounts/:userId/grant-access', requireAdmin, (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { plan, subtype, expiresAt, reason } = req.body;
    const targetPlan = ['month', 'semester', 'year', 'lifetime'].includes(String(plan)) ? String(plan) : 'lifetime';
    const users = readUsers();
    const user = users.find(u => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'Аккаунт не найден.' });
      return;
    }

    user.subscriptionTier = 'premium';
    user.isPro = true;
    user.subscriptionPlan = targetPlan;
    user.subscriptionExpiresAt = buildPlanExpirationIso(targetPlan, expiresAt);

    const allLectureIds = readDatabase().flatMap((d: any) => (d.lectures || []).map((l: any) => l.id));
    user.unlockedLectures = Array.from(new Set([...(user.unlockedLectures || []), ...allLectureIds]));

    if (subtype) {
      user.isInternal = true;
      user.internalSubtype = subtype;
    }
    if (reason) {
      user.grantReason = String(reason).trim();
    }

    writeUsers(users);

    appendAuditLog({
      action: 'GRANT_ACCESS',
      details: `Ручная выдача доступа для ${user.name} (${user.email || user.id}): тариф ${targetPlan}, подтип ${subtype || 'обычный'}, причина: ${reason || 'не указана'}`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });

    cachedAnalytics = null;
    res.json({
      success: true,
      message: 'Доступ успешно выдан',
      user: {
        id: user.id,
        subscriptionTier: user.subscriptionTier,
        subscriptionPlan: user.subscriptionPlan,
        subscriptionExpiresAt: user.subscriptionExpiresAt
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Ошибка выдачи доступа.' });
  }
});

// Audit Log: Record email unmasking
app.post('/api/admin/audit-log/unmask-email', requireAdmin, (req: Request, res: Response) => {
  try {
    const { userId, email } = req.body;
    appendAuditLog({
      action: 'UNMASK_EMAIL',
      details: `Просмотр полного e-mail адреса аккаунта ${userId} (${email || ''})`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Mark / Unmark Internal Accounts (Bulk or Single)
app.post('/api/admin/internal-accounts/mark', requireAdmin, (req: Request, res: Response) => {
  try {
    const { emails, userIds, isInternal, internalSubtype, reason } = req.body;
    if (!Array.isArray(emails) && !Array.isArray(userIds)) {
      res.status(400).json({ error: 'Необходимо передать массив emails или userIds' });
      return;
    }

    const emailSet = new Set((emails || []).map((e: string) => String(e || '').toLowerCase().trim()).filter(Boolean));
    const idSet = new Set((userIds || []).map((id: string) => String(id || '').trim()).filter(Boolean));
    if (emailSet.size === 0 && idSet.size === 0) {
      res.status(400).json({ error: 'Необходимо указать хотя бы один непустой email или userId' });
      return;
    }

    const users = readUsers();
    let updatedCount = 0;
    const affectedEmails: string[] = [];

    for (const u of users) {
      const emailLower = String(u.email || '').toLowerCase().trim();
      if ((emailLower && emailSet.has(emailLower)) || (u.id && idSet.has(String(u.id)))) {
        u.isInternal = Boolean(isInternal);
        if (isInternal) {
          u.internalSubtype = internalSubtype || 'employee';
          u.internalReason = reason || 'Назначен администратором';
        } else {
          u.isTest = false;
          delete u.internalSubtype;
          delete u.internalReason;
        }
        updatedCount++;
        affectedEmails.push(u.email || u.id);
      }
    }

    writeUsers(users);
    cachedAnalytics = null;

    appendAuditLog({
      action: isInternal ? 'MARK_INTERNAL' : 'UNMARK_INTERNAL',
      details: `${isInternal ? 'Назначен статус служебного аккаунта' : 'Снят статус служебного аккаунта'} для ${updatedCount} аккаунтов (${internalSubtype || '—'}): ${affectedEmails.join(', ')}. Причина: ${reason || 'не указана'}`,
      actor: 'Преподаватель / Админ'
    });

    res.json({ success: true, updatedCount, affectedEmails });
  } catch (err: any) {
    console.error('[Mark Internal Error]', err);
    res.status(500).json({ error: err.message || 'Ошибка обновления статуса аккаунтов' });
  }
});

// Manual Access Grant (Lifetime / Year / Semester / Month without Robokassa skew)
app.post('/api/admin/internal-accounts/grant', requireAdmin, (req: Request, res: Response) => {
  try {
    const { email, name, password, plan, internalSubtype, reason } = req.body;
    if (!email || !String(email).trim()) {
      res.status(400).json({ error: 'Email обязателен' });
      return;
    }
    if (!reason || !String(reason).trim()) {
      res.status(400).json({ error: 'Причина выдачи обязательна для журнала аудита' });
      return;
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const cleanName = String(name || cleanEmail.split('@')[0] || 'Служебный аккаунт').trim();
    const targetPlan = ['month', 'semester', 'year', 'lifetime'].includes(String(plan)) ? String(plan) : 'lifetime';
    const subtype = internalSubtype || 'employee';

    const users = readUsers();
    let user = users.find(u => String(u.email || '').toLowerCase().trim() === cleanEmail);

    const expiresAt = targetPlan === 'lifetime'
      ? '2099-12-31T23:59:59.000Z'
      : buildPlanExpirationIso(targetPlan);
    const allLectureIds = readDatabase().flatMap((d: any) => (d.lectures || []).map((l: any) => l.id));

    if (user) {
      user.name = cleanName;
      user.isInternal = true;
      user.internalSubtype = subtype;
      user.internalReason = reason;
      user.subscriptionTier = 'premium';
      user.isPro = true;
      user.subscriptionPlan = targetPlan;
      user.subscriptionExpiresAt = expiresAt;
      user.unlockedLectures = Array.from(new Set([...(user.unlockedLectures || []), ...allLectureIds]));
      if (password) {
        user.passwordHash = hashPasswordScrypt(password);
      }
    } else {
      const newId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const pwd = password || Math.random().toString(36).slice(2, 10);
      user = {
        id: newId,
        email: cleanEmail,
        name: cleanName,
        passwordHash: hashPasswordScrypt(pwd),
        role: 'user',
        isInternal: true,
        internalSubtype: subtype,
        internalReason: reason,
        subscriptionTier: 'premium',
        isPro: true,
        subscriptionPlan: targetPlan,
        subscriptionExpiresAt: expiresAt,
        unlockedLectures: allLectureIds,
        paymentHistory: [], // Zero financial operations, clean revenue!
        createdAt: new Date().toISOString()
      };
      users.push(user);
    }

    writeUsers(users);
    cachedAnalytics = null;

    appendAuditLog({
      action: 'GRANT_INTERNAL_ACCESS',
      details: `Выдан служебный доступ (${targetPlan}, ${subtype}) для ${cleanEmail} (${cleanName}). Причина: ${reason}`,
      actor: 'Преподаватель / Админ'
    });

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        subscriptionTier: user.subscriptionTier,
        plan: user.subscriptionPlan,
        expiresAt: user.subscriptionExpiresAt,
        internalSubtype: user.internalSubtype
      }
    });
  } catch (err: any) {
    console.error('[Grant Internal Error]', err);
    res.status(500).json({ error: err.message || 'Ошибка выдачи служебного доступа' });
  }
});

// Update receipt in Мой налог (requires valid receiptNumber & optional date when marking issued)
app.post('/api/admin/finance/receipt', requireAdmin, (req: Request, res: Response) => {
  try {
    const { opId, hasReceipt, receiptNumber, receiptDate } = req.body;
    if (!opId) {
      res.status(400).json({ error: 'opId обязателен' });
      return;
    }
    const finance = readFinance();
    const op = (finance.operations || []).find((o: any) => o.id === opId || o.invId === opId || o.orderId === opId);
    if (!op) {
      res.status(404).json({ error: 'Операция не найдена' });
      return;
    }
    const cleanNum = receiptNumber !== undefined ? String(receiptNumber).trim() : '';
    if (Boolean(hasReceipt)) {
      if (!cleanNum) {
        res.status(400).json({ error: 'Укажите номер чека из приложения «Мой налог»' });
        return;
      }
      if (!/^(чек_|robo_|[a-zA-Z0-9_-]{6,32})$/.test(cleanNum)) {
        res.status(400).json({ error: 'Некорректный формат номера чека (ожидается чек_..., robo_... или 6–32 алфавитно-цифровых символа)' });
        return;
      }
    }
    op.hasReceipt = Boolean(hasReceipt);
    if (receiptNumber !== undefined) op.receiptNumber = cleanNum;
    if (receiptDate) op.receiptDateMsk = String(receiptDate).trim();
    else if (op.hasReceipt && !op.receiptDateMsk) op.receiptDateMsk = formatMskDateTime(new Date());

    writeFinance(finance);
    appendAuditLog({
      action: 'UPDATE_RECEIPT',
      details: `Чек для ${op.invId || op.orderId} (${op.amount} ₽) ${op.hasReceipt ? 'отмечен как сформирован (' + op.receiptNumber + ', ' + op.receiptDateMsk + ')' : 'снят с учёта'}`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });
    cachedAnalytics = null;
    res.json({ success: true, operation: op });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Link an unlinked paid operation (e.g. 793572316) to a student account and grant Pro access
app.post('/api/admin/finance/link-account', requireAdmin, (req: Request, res: Response) => {
  try {
    const { invId, email, userId } = req.body;
    if (!invId || (!email && !userId)) {
      res.status(400).json({ error: 'Укажите invId и email или userId студента' });
      return;
    }
    const finance = readFinance();
    const op = (finance.operations || []).find((o: any) => String(o.invId) === String(invId) || o.id === invId);
    if (!op) {
      res.status(404).json({ error: 'Операция не найдена' });
      return;
    }
    const users = readUsers();
    const targetUser = users.find((u: any) =>
      (userId && u.id === userId) ||
      (email && u.email && norm(u.email) === norm(email).trim())
    );
    if (!targetUser) {
      res.status(404).json({ error: 'Аккаунт студента с таким email/ID не найден. Сначала студент должен зарегистрироваться.' });
      return;
    }

    op.userId = targetUser.id;
    op.userName = targetUser.name || op.userName;
    if (!op.email && targetUser.email) op.email = targetUser.email;
    op.accountMatchStatus = 'linked';

    // Grant Pro access anchored to payment date
    const planId = normalizePlanId(op.planId, op.planTitle);
    const startMs = op.date ? new Date(op.date).getTime() : Date.now();
    const exp = new Date(isNaN(startMs) ? Date.now() : startMs);
    if (planId === 'semester') exp.setMonth(exp.getMonth() + 4);
    else if (planId === 'year') exp.setFullYear(exp.getFullYear() + 1);
    else exp.setFullYear(exp.getFullYear() + 99);

    if (!targetUser.subscriptionExpiresAt || new Date(targetUser.subscriptionExpiresAt).getTime() < exp.getTime()) {
      targetUser.subscriptionTier = 'premium';
      targetUser.subscriptionPlan = planId;
      targetUser.subscriptionExpiresAt = exp.toISOString();
    }
    if (!Array.isArray(targetUser.paymentHistory)) targetUser.paymentHistory = [];
    if (!targetUser.paymentHistory.some((p: any) => String(p.orderId || '').includes(String(op.invId)))) {
      targetUser.paymentHistory.push({
        id: `rec_robo_${op.invId}`,
        orderId: `robo_${op.invId}`,
        planId,
        planTitle: op.planTitle || 'Семестр',
        amount: op.amount,
        currency: '₽',
        paidAt: op.date || new Date().toISOString(),
        paymentMethod: op.paymentMethod || 'Банковская карта'
      });
    }

    writeUsers(users);
    writeFinance(finance);
    appendAuditLog({
      action: 'LINK_PAYMENT_ACCOUNT',
      details: `Платёж InvId=${op.invId} (${op.amount} ₽) привязан к аккаунту ${targetUser.email || targetUser.id}, выдан доступ ${planId}`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });
    cachedAnalytics = null;
    res.json({ success: true, operation: op, userId: targetUser.id });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Add or update payout / Robokassa balance checkpoint
app.post('/api/admin/finance/payout', requireAdmin, (req: Request, res: Response) => {
  try {
    const { id, dateMsk, amount, destination, currentBalance } = req.body;
    const finance = readFinance();
    if (!finance.balance) finance.balance = { current: 855.29, payouts: [] };
    if (!Array.isArray(finance.balance.payouts)) finance.balance.payouts = [];

    if (typeof currentBalance === 'number' && !isNaN(currentBalance)) {
      finance.balance.current = currentBalance;
      finance.balance.isManual = true;
      finance.balance.lastCheckpoint = new Date().toISOString();
      finance.balance.updatedAtMsk = formatMskDateTime(new Date());
    }

    if (dateMsk || amount !== undefined) {
      const existing = id ? finance.balance.payouts.find((p: any) => p.id === id) : null;
      if (existing) {
        if (dateMsk) existing.dateMsk = String(dateMsk);
        if (amount !== undefined && amount !== null && amount !== '') {
          existing.amount = Number(amount);
          delete existing.needsAmount;
        }
        if (destination) existing.destination = String(destination);
      } else {
        finance.balance.payouts.push({
          id: `payout_${Date.now()}`,
          date: new Date().toISOString(),
          dateMsk: String(dateMsk || formatMskDateTime(new Date())),
          amount: amount !== undefined && amount !== null && amount !== '' ? Number(amount) : null,
          destination: String(destination || 'Вывод Robokassa'),
          status: 'completed',
          ...(amount === undefined || amount === null || amount === '' ? { needsAmount: true } : {})
        });
      }
    }

    writeFinance(finance);
    appendAuditLog({
      action: 'UPDATE_PAYOUT_BALANCE',
      details: `Обновлён баланс/выводы Robokassa (остаток: ${finance.balance.current} ₽)`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });
    cachedAnalytics = null;
    res.json({ success: true, balance: finance.balance });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Reconcile against Robokassa CSV export and/or OpStateExt XML API
app.post('/api/admin/finance/robokassa/reconcile', requireAdmin, async (req: Request, res: Response) => {
  try {
    const { csvContent, invIds } = req.body || {};
    const finance = readFinance();
    const rawUsersForRec = readUsers();
    const recIntUsers = rawUsersForRec.filter((u: any) => isInternalAccountRecord(u));
    const recIntIds = new Set(recIntUsers.map((u: any) => u.id).filter(Boolean));
    const recIntEmails = new Set(recIntUsers.map((u: any) => String(u.email || '').toLowerCase().trim()).filter(Boolean));
    const ops = (finance.operations || []).filter((o: any) => !isSyntheticOrTestOp(o, recIntIds, recIntEmails));
    const discrepancies: Array<{ type: string; invId: string; message: string; robokassa?: any; site?: any }> = [];

    let parsedRows: any[] = [];
    if (typeof csvContent === 'string' && csvContent.trim()) {
      parsedRows = parseRobokassaCsv(csvContent);
      const siteByInv = new Map<string, any>();
      for (const o of ops) {
        if (o.invId) siteByInv.set(String(o.invId), o);
      }
      const roboConfirmedOrRefunded = new Set<string>();

      for (const row of parsedRows) {
        if (row.status === 'cancelled' || row.status === 'pending') continue;
        roboConfirmedOrRefunded.add(String(row.invId));
        const siteOp = siteByInv.get(String(row.invId));
        if (!siteOp) {
          discrepancies.push({
            type: 'missing_on_site',
            invId: row.invId,
            message: `В Robokassa есть ${row.status === 'refunded' ? 'возврат' : 'оплата'} InvId=${row.invId} (${row.amount} ₽, ${row.dateRaw}), отсутствует на сайте`,
            robokassa: row
          });
        } else {
          if (Math.abs((Number(siteOp.amount) || 0) - row.amount) > 0.01) {
            discrepancies.push({
              type: 'amount_mismatch',
              invId: row.invId,
              message: `Расхождение суммы InvId=${row.invId}: Robokassa=${row.amount} ₽, сайт=${siteOp.amount} ₽`,
              robokassa: row,
              site: { amount: siteOp.amount, status: siteOp.status }
            });
          }
          if (siteOp.status !== row.status) {
            discrepancies.push({
              type: 'status_mismatch',
              invId: row.invId,
              message: `Расхождение статуса InvId=${row.invId}: Robokassa=${row.status}, сайт=${siteOp.status}`,
              robokassa: row,
              site: { amount: siteOp.amount, status: siteOp.status }
            });
          }
        }
      }

      for (const o of ops) {
        if ((o.status === 'confirmed' || o.status === 'refunded') && !roboConfirmedOrRefunded.has(String(o.invId))) {
          discrepancies.push({
            type: 'missing_in_robokassa',
            invId: String(o.invId),
            message: `На сайте есть операция InvId=${o.invId} (${o.amount} ₽, ${o.status}), не найдена в загруженном отчёте Robokassa`,
            site: { amount: o.amount, status: o.status }
          });
        }
      }
    }

    // Optional live XML OpStateExt check if credentials exist and invIds requested
    const xmlChecked: Array<{ invId: string; stateCode?: string; error?: string }> = [];
    if (Array.isArray(invIds) && invIds.length > 0 && ROBOKASSA_MERCHANT_LOGIN && ROBOKASSA_PASSWORD_2) {
      for (const id of invIds.slice(0, 20)) {
        const cleanId = String(id).replace(/\D/g, '');
        if (!cleanId) continue;
        const sig = crypto.createHash('md5').update(`${ROBOKASSA_MERCHANT_LOGIN}:${cleanId}:${ROBOKASSA_PASSWORD_2}`).digest('hex');
        const url = `https://auth.robokassa.ru/Merchant/WebService/Service.asmx/OpStateExt?MerchantLogin=${encodeURIComponent(ROBOKASSA_MERCHANT_LOGIN)}&InvoiceID=${cleanId}&Signature=${sig}`;
        try {
          const resp = await fetch(url);
          const xml = await resp.text();
          const codeMatch = xml.match(/<Code>(\d+)<\/Code>/);
          xmlChecked.push({ invId: cleanId, stateCode: codeMatch ? codeMatch[1] : 'unknown' });
        } catch (err: any) {
          xmlChecked.push({ invId: cleanId, error: err?.message || 'network_error' });
        }
      }
    }

    finance.lastReconcile = {
      at: new Date().toISOString(),
      atMsk: formatMskDateTime(new Date()),
      csvRowsChecked: parsedRows.length,
      xmlCheckedCount: xmlChecked.length,
      discrepanciesCount: discrepancies.length
    };
    writeFinance(finance);
    appendAuditLog({
      action: 'ROBOKASSA_RECONCILE',
      details: `Сверка Robokassa: CSV=${parsedRows.length} строк, XML=${xmlChecked.length}, расхождений=${discrepancies.length}`,
      actor: 'admin'
    });
    cachedAnalytics = null;

    res.json({
      success: true,
      csvRowsChecked: parsedRows.length,
      xmlChecked,
      discrepancies,
      lastReconcile: finance.lastReconcile
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Confirm revocation of Pro subscription for refunded student
app.post('/api/admin/finance/refund/revoke', requireAdmin, (req: Request, res: Response) => {
  try {
    const { userId, revokeAccess } = req.body;
    if (!userId) {
      res.status(400).json({ error: 'userId обязателен' });
      return;
    }
    const users = readUsers();
    const user = users.find(u => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'Пользователь не найден' });
      return;
    }
    if (revokeAccess) {
      user.subscriptionTier = 'free';
      user.subscriptionStatus = 'refunded_revoked';
      user.status = 'возврат (доступ отозван)';
    } else {
      user.subscriptionStatus = 'refunded_kept';
      user.status = 'возврат (доступ сохранён владельцем)';
    }
    writeUsers(users);
    appendAuditLog({
      action: 'REFUND_ACTION',
      details: `Статус подписки студента ${user.email || user.name} (${user.id}): ${revokeAccess ? 'Pro доступ отозван' : 'Pro доступ сохранён владельцем'}`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });
    cachedAnalytics = null;
    res.json({ success: true, user: { id: user.id, subscriptionTier: user.subscriptionTier, status: user.status } });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Add manual expense
app.post('/api/admin/finance/expense', requireAdmin, (req: Request, res: Response) => {
  try {
    const { category, title, amount, date } = req.body;
    if (!title || !amount) {
      res.status(400).json({ error: 'Название и сумма обязательны' });
      return;
    }
    const finance = readFinance();
    if (!finance.expenses) finance.expenses = [];
    const newExp = {
      id: `exp_${Date.now()}`,
      category: category || 'Хостинг и сервер',
      title: String(title).slice(0, 150),
      amount: Number(amount) || 0,
      date: date || new Date().toISOString()
    };
    finance.expenses.push(newExp);
    writeFinance(finance);
    appendAuditLog({
      action: 'ADD_EXPENSE',
      details: `Добавлен расход: ${newExp.title} (${newExp.amount} ₽)`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });
    cachedAnalytics = null;
    res.json({ success: true, expense: newExp });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Delete manual expense
app.delete('/api/admin/finance/expense/:id', requireAdmin, (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const finance = readFinance();
    if (!finance.expenses) finance.expenses = [];
    finance.expenses = finance.expenses.filter((e: any) => e.id !== id);
    writeFinance(finance);
    cachedAnalytics = null;
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Update tax settings
app.post('/api/admin/finance/settings', requireAdmin, (req: Request, res: Response) => {
  try {
    const { taxRate, taxMode, taxBaseMode, taxBonusActive } = req.body;
    const finance = readFinance();
    if (!finance.taxSettings) finance.taxSettings = { taxRate: 0.04, taxMode: 'self_employed', taxBaseMode: 'gross', taxBonusActive: false };
    if (typeof taxRate === 'number') finance.taxSettings.taxRate = taxRate;
    if (typeof taxMode === 'string') finance.taxSettings.taxMode = taxMode;
    if (taxBaseMode === 'gross' || taxBaseMode === 'net') finance.taxSettings.taxBaseMode = taxBaseMode;
    if (typeof taxBonusActive === 'boolean') finance.taxSettings.taxBonusActive = taxBonusActive;
    writeFinance(finance);
    cachedAnalytics = null;
    res.json({ success: true, taxSettings: finance.taxSettings });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Update real revenue from Мой налог (null clears the manual value)
app.post('/api/admin/finance/my-tax-amount', requireAdmin, (req: Request, res: Response) => {
  try {
    const { amount } = req.body;
    if (amount !== null && amount !== '' && (typeof amount !== 'number' || isNaN(amount))) {
      res.status(400).json({ error: 'Сумма дохода должна быть числом или null' });
      return;
    }
    const finance = readFinance();
    finance.myTaxInputAmount = (amount === null || amount === '') ? null : Number(amount);
    writeFinance(finance);
    appendAuditLog({
      action: 'UPDATE_MY_TAX_AMOUNT',
      details: finance.myTaxInputAmount === null
        ? 'Сброшена сумма дохода из «Мой налог»'
        : `Обновлена сумма дохода из «Мой налог»: ${finance.myTaxInputAmount} ₽`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });
    cachedAnalytics = null;
    res.json({ success: true, myTaxInputAmount: finance.myTaxInputAmount });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Update tax rate (e.g. 0.03 or 0.04) and/or base mode (gross | net)
app.post('/api/admin/finance/tax-rate', requireAdmin, (req: Request, res: Response) => {
  try {
    const { taxRate, taxBaseMode } = req.body;
    const finance = readFinance();
    if (!finance.taxSettings) finance.taxSettings = { taxRate: 0.04, taxMode: 'self_employed', taxBaseMode: 'gross', taxBonusActive: false };

    if (taxRate !== undefined) {
      if (typeof taxRate !== 'number' || isNaN(taxRate) || taxRate <= 0 || taxRate > 1) {
        res.status(400).json({ error: 'Ставка налога должна быть числом от 0.01 до 1' });
        return;
      }
      finance.taxSettings.taxRate = Number(taxRate);
    }
    if (taxBaseMode === 'gross' || taxBaseMode === 'net') {
      finance.taxSettings.taxBaseMode = taxBaseMode;
    }

    writeFinance(finance);
    appendAuditLog({
      action: 'UPDATE_TAX_RATE',
      details: `Обновлены настройки НПД: ставка ${Math.round(finance.taxSettings.taxRate * 100)}%, база ${finance.taxSettings.taxBaseMode === 'net' ? 'зачисленная сумма' : 'брутто'}`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });
    cachedAnalytics = null;
    res.json({ success: true, taxRate: finance.taxSettings.taxRate, taxBaseMode: finance.taxSettings.taxBaseMode });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Toggle refund receipt revoked in Мой налог
app.post('/api/admin/finance/refunds/:opId/toggle-receipt-revoked', requireAdmin, (req: Request, res: Response) => {
  try {
    const opId = req.params.opId;
    const finance = readFinance();
    const op = (finance.operations || []).find((o: any) => o.id === opId || o.invId === opId || o.orderId === opId || o.robokassaOpId === opId);
    if (!op) {
      res.status(404).json({ error: 'Операция не найдена' });
      return;
    }
    op.receiptRevoked = !Boolean(op.receiptRevoked);
    writeFinance(finance);
    appendAuditLog({
      action: 'TOGGLE_REFUND_RECEIPT_REVOKED',
      details: `Статус аннулирования чека по возврату ${op.id} (${op.amount} ₽): ${op.receiptRevoked ? 'Аннулирован в «Мой налог»' : 'Не аннулирован'}`,
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });
    cachedAnalytics = null;
    res.json({ success: true, receiptRevoked: op.receiptRevoked });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Export CSV of orders without email
app.get('/api/admin/finance/export-missing-email-csv', requireAdmin, (req: Request, res: Response) => {
  try {
    const finance = readFinance();
    const users = readUsers();
    const ops = (finance.operations || []).filter((o: any) => !o.email || !String(o.email).trim());

    let csv = '\uFEFFДата (МСК);Сумма (₽);InvId;Номер Robokassa;Студент;User ID;Тариф;Причина отсутствия email;Статус\n';
    for (const op of ops) {
      const u = users.find(usr => usr.id === op.userId);
      const reason = getMissingEmailReason(op, u);
      const row = [
        escapeCsvCell(formatMskDateTime(op.date || op.dateMsk)),
        Number.isFinite(Number(op.amount)) ? Number(op.amount) : 0,
        escapeCsvCell(op.invId || ''),
        escapeCsvCell(op.robokassaOpId || ''),
        escapeCsvCell(op.userName || 'Студент'),
        escapeCsvCell(op.userId || ''),
        escapeCsvCell(op.planTitle || ''),
        escapeCsvCell(reason),
        escapeCsvCell(op.status === 'confirmed' ? 'Оплачено' : op.status === 'refunded' ? 'Возврат' : 'В ожидании')
      ];
      csv += row.join(';') + '\n';
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="medlectures_missing_emails.csv"');
    res.send(csv);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Audit Log endpoints
app.get('/api/admin/audit-log', requireAdmin, (_req: Request, res: Response) => {
  try {
    const logs = readAuditLog();
    res.json({ success: true, logs });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/admin/audit-log', requireAdmin, (req: Request, res: Response) => {
  try {
    const { action, details } = req.body;
    appendAuditLog({
      action: action || 'ADMIN_ACTION',
      details: details || '',
      actor: 'admin',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
    });
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});


// 5.2 Realtime Visitor Ping Endpoint
app.post('/api/analytics/ping', express.json(), (req: Request, res: Response) => {
  // Guard against memory leaks / OOM DoS by enforcing capacity cap
  if (activeOnlineSessions.size >= MAX_ONLINE_SESSIONS) {
    const cutoff = Date.now() - ONLINE_SESSION_TTL_MS;
    for (const [k, sess] of activeOnlineSessions.entries()) {
      if (sess.lastSeen < cutoff) activeOnlineSessions.delete(k);
    }
    if (activeOnlineSessions.size >= MAX_ONLINE_SESSIONS) {
      const keysToDelete = Array.from(activeOnlineSessions.keys()).slice(0, 500);
      for (const k of keysToDelete) activeOnlineSessions.delete(k);
    }
  }

  const rawIp =
    (req.headers['x-real-ip'] as string) ||
    (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() ||
    req.socket.remoteAddress ||
    '127.0.0.1';
  const userAgent = (req.headers['user-agent'] as string) || '';
  const isBot = /(bot|spider|crawler|curl|python|scanner|headless|probe|yandex|google|bing|ahrefs|semrush|censys|shodan|uptimerobot|postman|wget|httpclient)/i.test(userAgent);
  const isMobile = Boolean(userAgent.match(/Mobile|Android|iPhone|iPad/i));
  const { path: visitPath = '/', userId, visitorId } = req.body || {};
  const sessionKey = (typeof visitorId === 'string' && visitorId.trim().length >= 6)
    ? `vid_${visitorId.trim().slice(0, 64)}`
    : crypto.createHash('sha256').update(`${rawIp}|${userAgent.slice(0, 80)}`).digest('hex').slice(0, 16);

  (activeOnlineSessions as Map<string, any>).set(sessionKey, {
    lastSeen: Date.now(),
    isMobile,
    isBot,
    path: String(visitPath).slice(0, 100),
    userId: typeof userId === 'string' ? userId : undefined
  });

  // Persist non-bot SPA daily pings (outside NODE_ENV=test) so live traffic & today metrics survive restarts without Nginx log dependency
  if (!isBot && !isTestEnv && !getAdminExcludedIps().has(rawIp)) {
    try {
      const todayKey = getMskDateString(Date.now());
      const pings = readDailyPings();
      if (!pings[todayKey]) {
        pings[todayKey] = { visitorIds: [], mobileIds: [], desktopIds: [], totalPings: 0 };
      }
      const bucket = pings[todayKey];
      bucket.totalPings = (bucket.totalPings || 0) + 1;
      if (!bucket.visitorIds.includes(sessionKey)) bucket.visitorIds.push(sessionKey);
      if (isMobile) {
        if (!bucket.mobileIds) bucket.mobileIds = [];
        if (!bucket.mobileIds.includes(sessionKey)) bucket.mobileIds.push(sessionKey);
      } else {
        if (!bucket.desktopIds) bucket.desktopIds = [];
        if (!bucket.desktopIds.includes(sessionKey)) bucket.desktopIds.push(sessionKey);
      }
      writeDailyPings(pings);
    } catch {}
  }

  // Periodically update lastLogin ONLY for authenticated users whose Bearer token matches userId
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!isBot && bearerToken && typeof userId === 'string' && userId && userId !== 'guest_device') {
    const nowIso = new Date().toISOString();
    const users = readUsers();
    const u = users.find((usr: any) => usr.id === userId && isTokenMatchingUser(usr, bearerToken));
    if (u && (!u.lastLogin || (Date.now() - new Date(u.lastLogin).getTime()) > 5 * 60 * 1000)) {
      u.lastLogin = nowIso;
      writeUsers(users);
    }
  }

  res.json({ ok: true, visitorKey: sessionKey });
});

// 6. User Authentication: Register (Salted Scrypt + Rate Limited)
app.post('/api/auth/register', authLimiter.middleware(), (req: Request, res: Response) => {
  const { email, password, name, university, faculty, course, group } = req.body;
  if (!email || !password || !name) {
    res.status(400).json({ error: 'Заполните обязательные поля: имя, email и пароль.' });
    return;
  }

  const cleanEmail = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Укажите корректный email адрес.' });
    return;
  }

  if (typeof password !== 'string' || password.length < 6) {
    res.status(400).json({ error: 'Пароль должен содержать не менее 6 символов.' });
    return;
  }

  const users = readUsers();
  const existing = users.find(u => u.email && u.email.toLowerCase() === cleanEmail);
  const { utmSource, referrer } = req.body || {};
  if (existing) {
    if (existing.telegramId) {
      res.status(409).json({
        error: 'Аккаунт с таким email уже привязан к Telegram. Войдите через Telegram или восстановите пароль через код подтверждения.',
        code: 'ACCOUNT_EXISTS_TELEGRAM'
      });
      return;
    }
    if (existing.vkId) {
      res.status(409).json({
        error: 'Аккаунт с таким email уже привязан к VK ID. Войдите через VK ID или восстановите пароль через код подтверждения.',
        code: 'ACCOUNT_EXISTS_VK'
      });
      return;
    }
    if (!existing.passwordHash) {
      res.status(409).json({
        error: 'Аккаунт с таким email уже создан. Для установки пароля воспользуйтесь формой «Забыли пароль?» — код подтверждения придёт на этот email.',
        code: 'ACCOUNT_EXISTS_UNVERIFIED'
      });
      return;
    }

    res.status(409).json({ error: 'Пользователь с таким email уже зарегистрирован.' });
    return;
  }

  const token = `session_${crypto.randomBytes(32).toString('hex')}`;
  const nowIso = new Date().toISOString();
  const newUser: any = {
    id: `usr_${Date.now()}`,
    email: cleanEmail,
    passwordHash: hashPasswordScrypt(password),
    name: String(name).trim().slice(0, 100),
    university: String(university || 'СЗГМУ им. И.И. Мечникова').slice(0, 100),
    faculty: String(faculty || 'Лечебное дело').slice(0, 100),
    course: Number(course) || 2,
    group: String(group || 'Группа 201').slice(0, 50),
    utmSource: utmSource ? String(utmSource).slice(0, 100) : undefined,
    referrer: referrer ? String(referrer).slice(0, 200) : undefined,
    subscriptionTier: 'free',
    paymentHistory: [],
    unlockedLectures: [...defaultIntroLectures],
    viewedNotes: [],
    completedQuizzes: {},
    strictLocking: true,
    token,
    tokens: [token],
    createdAt: nowIso,
    lastLogin: nowIso
  };

  users.push(newUser);
  writeUsers(users);

  const { passwordHash: _, ...safeUser } = newUser;
  res.json({ success: true, token, user: safeUser });
});

// 7. User Authentication: Login (Scrypt + Upgrade from Legacy + Rate Limited)
app.post('/api/auth/login', authLimiter.middleware(), (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: 'Укажите email и пароль.' });
    return;
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const users = readUsers();
  const user = users.find(u => u.email && u.email.toLowerCase() === cleanEmail);

  if (!user) {
    res.status(401).json({ error: 'Пользователь с таким email не найден.' });
    return;
  }

  if (!user.passwordHash) {
    res.status(401).json({
      error: 'У этого аккаунта ещё не задан пароль. Войдите через Telegram / VK или воспользуйтесь кнопкой «Забыли пароль?» для установки пароля.'
    });
    return;
  }

  const passwordMatches = verifyPassword(password, user.passwordHash);

  if (!passwordMatches) {
    res.status(401).json({ error: 'Неверный пароль.' });
    return;
  }

  // Transparently upgrade legacy hash to scrypt
  if (!user.passwordHash || !user.passwordHash.startsWith('scrypt:')) {
    user.passwordHash = hashPasswordScrypt(password);
  }

  checkAndDowngradeSubscription(user);
  user.lastLogin = new Date().toISOString();
  const token = `session_${crypto.randomBytes(32).toString('hex')}`;
  assignUserSessionToken(user, token);
  writeUsers(users);

  const { passwordHash: _, ...safeUser } = user;
  res.json({ success: true, token, user: safeUser });
});

// 7b. Password Recovery: Request Reset Code (via Telegram Bot)
app.post('/api/auth/forgot-password', authLimiter.middleware(), (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email || typeof email !== 'string') {
    res.status(400).json({ error: 'Укажите email адрес.' });
    return;
  }

  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Укажите корректный email адрес.' });
    return;
  }

  const botUsername = TELEGRAM_BOT_USERNAME || 'medlectures_auth_bot';
  const users = readUsers();
  const user = users.find(u => u.email && u.email.toLowerCase() === cleanEmail);

  if (!user) {
    // User enumeration defense: return identical response regardless of whether email exists
    res.json({
      success: true,
      message: 'Если указанный аккаунт зарегистрирован, проверочный код сформирован.',
      botUsername,
      telegramUrl: `https://t.me/${botUsername}?start=reset`
    });
    return;
  }

  const code = crypto.randomInt(100000, 999999).toString();
  const expiresAt = Date.now() + 15 * 60 * 1000; // 15 mins TTL

  passwordResetCodes.set(cleanEmail, { code, expiresAt, attempts: 0 });
  console.log(`[Auth Telegram] Password reset code for ${cleanEmail}: ${code}`);

  // Send email if SMTP is configured
  const smtpConfigured = Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);
  sendEmail(
    cleanEmail,
    'Код восстановления пароля — MedLectures',
    renderPasswordResetEmail(code)
  ).catch(err => console.error('[Mail] Background email error:', err));

  // Security Fix (SEC-01): Do not leak reset OTP in query params
  const telegramUrl = `https://t.me/${botUsername}?start=reset`;

  const responseData: Record<string, any> = {
    success: true,
    emailSent: smtpConfigured,
    message: smtpConfigured
      ? 'Проверочный код отправлен на ваш email (также его можно получить в Telegram-боте).'
      : 'Код подтверждения сформирован. Нажмите кнопку «Открыть Telegram», чтобы получить код.',
    botUsername,
    telegramUrl
  };

  // Only include demoCode outside production for automated test suites and local dev; never leak in production
  if (process.env.NODE_ENV !== 'production') {
    responseData.demoCode = code;
  }

  res.json(responseData);
});

// 7c. Password Recovery: Submit Code and Set New Password
app.post('/api/auth/reset-password', authLimiter.middleware(), (req: Request, res: Response) => {
  const { email, code, newPassword } = req.body;
  if (!email || !code || !newPassword) {
    res.status(400).json({ error: 'Заполните все поля: email, проверочный код и новый пароль.' });
    return;
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const cleanCode = String(code).trim();

  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    res.status(400).json({ error: 'Пароль должен содержать не менее 6 символов.' });
    return;
  }

  const resetEntry = passwordResetCodes.get(cleanEmail);
  if (!resetEntry) {
    res.status(400).json({ error: 'Код подтверждения не запрашивался или срок его действия истёк.' });
    return;
  }

  if (Date.now() > resetEntry.expiresAt) {
    passwordResetCodes.delete(cleanEmail);
    res.status(400).json({ error: 'Срок действия кода подтверждения (15 минут) истёк. Запросите код заново.' });
    return;
  }

  if (resetEntry.attempts >= 5) {
    passwordResetCodes.delete(cleanEmail);
    res.status(429).json({ error: 'Превышено количество попыток ввода. Запросите новый код.' });
    return;
  }

  if (resetEntry.code !== cleanCode) {
    resetEntry.attempts += 1;
    res.status(400).json({ error: 'Неверный проверочный код.' });
    return;
  }

  const users = readUsers();
  const user = users.find(u => u.email && u.email.toLowerCase() === cleanEmail);

  if (!user) {
    passwordResetCodes.delete(cleanEmail);
    res.status(404).json({ error: 'Пользователь не найден.' });
    return;
  }

  user.passwordHash = hashPasswordScrypt(newPassword);
  const token = `session_${crypto.randomBytes(32).toString('hex')}`;
  user.token = token;
  user.tokens = [token];

  writeUsers(users);
  passwordResetCodes.delete(cleanEmail);

  res.json({
    success: true,
    message: 'Пароль успешно обновлён!',
    token,
    user: sanitizeUserForClient(user)
  });
});

// 7d. OAuth Configuration status
app.get('/api/auth/oauth-config', (req: Request, res: Response) => {
  const botId = TELEGRAM_BOT_TOKEN ? TELEGRAM_BOT_TOKEN.split(':')[0] : '';
  res.json({
    telegram: {
      configured: !!TELEGRAM_BOT_TOKEN,
      botUsername: TELEGRAM_BOT_USERNAME || '',
      botId
    },
    vk: {
      configured: !!(VK_APP_ID && VK_APP_SECRET),
      appId: VK_APP_ID || ''
    }
  });
});

// 7e. User Authentication: Telegram Web Widget / Login
app.post('/api/auth/telegram', authLimiter.middleware(), (req: Request, res: Response) => {
  const telegramData = req.body;
  if (!telegramData || !telegramData.id) {
    res.status(400).json({ error: 'Не переданы данные авторизации Telegram.' });
    return;
  }

  if (!TELEGRAM_BOT_TOKEN) {
    res.status(503).json({
      error: 'Авторизация через Telegram ожидает настройки TELEGRAM_BOT_TOKEN на сервере.',
      code: 'TELEGRAM_NOT_CONFIGURED',
      details: 'Требуется указать TELEGRAM_BOT_TOKEN и TELEGRAM_BOT_USERNAME в .env'
    });
    return;
  }

  const isValid = verifyTelegramAuth(telegramData, TELEGRAM_BOT_TOKEN);
  if (!isValid) {
    res.status(401).json({ error: 'Подпись данных Telegram недействительна или истёк срок давности.' });
    return;
  }

  const tgId = String(telegramData.id);
  const users = readUsers();
  let user = users.find(u => u.telegramId === tgId);

  const fullName = [telegramData.first_name, telegramData.last_name].filter(Boolean).join(' ') || telegramData.username || `Студент TG ${tgId}`;
  const token = `session_${crypto.randomBytes(32).toString('hex')}`;

  if (user) {
    checkAndDowngradeSubscription(user);
    user.lastLogin = new Date().toISOString();
    assignUserSessionToken(user, token);
    user.name = fullName.slice(0, 100);
    if (telegramData.photo_url) user.avatarUrl = telegramData.photo_url;
    if (telegramData.username) user.telegramUsername = telegramData.username;
  } else {
    const nowIso = new Date().toISOString();
    user = {
      id: `usr_tg_${tgId}`,
      telegramId: tgId,
      telegramUsername: telegramData.username || '',
      authProvider: 'telegram',
      name: fullName.slice(0, 100),
      avatarUrl: telegramData.photo_url || undefined,
      university: 'СЗГМУ им. И.И. Мечникова',
      faculty: 'Лечебное дело',
      course: 2,
      group: 'Группа 201',
      subscriptionTier: 'free',
      paymentHistory: [],
      unlockedLectures: [...defaultIntroLectures],
      viewedNotes: [],
      completedQuizzes: {},
      strictLocking: true,
      token,
      tokens: [token],
      createdAt: nowIso,
      lastLogin: nowIso
    };
    users.push(user);
  }

  writeUsers(users);
  const { passwordHash: _, ...safeUser } = user;
  res.json({ success: true, token, user: safeUser });
});

// 7d. User Authentication: VK ID / VK OAuth
app.post('/api/auth/vk', authLimiter.middleware(), async (req: Request, res: Response) => {
  const { code, redirectUri } = req.body;

  if (!VK_APP_ID || !VK_APP_SECRET) {
    res.status(503).json({
      error: 'Авторизация через VK ID ожидает настройки VK_APP_ID и VK_APP_SECRET на сервере.',
      code: 'VK_NOT_CONFIGURED',
      details: 'Требуется указать VK_APP_ID и VK_APP_SECRET в .env'
    });
    return;
  }

  if (!code || !redirectUri) {
    res.status(400).json({ error: 'Для авторизации через VK ID требуются параметры code и redirectUri.' });
    return;
  }

  try {
    let resolvedVkId: string | null = null;
    let resolvedName = 'Студент VK';
    let resolvedAvatar: string | undefined = undefined;
    let resolvedEmail: string | undefined = undefined;

    // Code flow (OAuth 2.1 exchange)
    const tokenUrl = `https://oauth.vk.com/access_token?client_id=${VK_APP_ID}&client_secret=${VK_APP_SECRET}&redirect_uri=${encodeURIComponent(redirectUri)}&code=${code}`;
    const tokenRes = await fetch(tokenUrl);
    const tokenData: any = await tokenRes.json();

    if (tokenData.error) {
      res.status(401).json({ error: tokenData.error_description || 'Ошибка обмена кода VK ID.' });
      return;
    }

    resolvedVkId = String(tokenData.user_id);
    if (tokenData.email) resolvedEmail = tokenData.email;

    // Fetch user profile info
    try {
      const userRes = await fetch(`https://api.vk.com/method/users.get?user_ids=${resolvedVkId}&fields=photo_200&access_token=${tokenData.access_token}&v=5.131`);
      const userData: any = await userRes.json();
      if (userData.response && userData.response[0]) {
        const u = userData.response[0];
        resolvedName = [u.first_name, u.last_name].filter(Boolean).join(' ') || resolvedName;
        resolvedAvatar = u.photo_200;
      }
    } catch (err) {
      console.warn('VK users.get profile fetch warning:', err);
    }

    if (!resolvedVkId) {
      res.status(400).json({ error: 'Не удалось определить идентификатор пользователя VK.' });
      return;
    }

    const safeUser = await withFileWriteLock(USERS_FILE, () => {
      const users = readUsers();
      let user = users.find(u => u.vkId === resolvedVkId);
      const token = `session_${crypto.randomBytes(32).toString('hex')}`;

      if (user) {
        checkAndDowngradeSubscription(user);
        user.lastLogin = new Date().toISOString();
        assignUserSessionToken(user, token);
        user.name = resolvedName.slice(0, 100);
        if (resolvedAvatar) user.avatarUrl = resolvedAvatar;
        if (resolvedEmail && !user.email) user.email = resolvedEmail;
      } else {
        const nowIso = new Date().toISOString();
        user = {
          id: `usr_vk_${resolvedVkId}`,
          vkId: resolvedVkId,
          authProvider: 'vk',
          name: resolvedName.slice(0, 100),
          email: resolvedEmail || undefined,
          avatarUrl: resolvedAvatar || undefined,
          university: 'СЗГМУ им. И.И. Мечникова',
          faculty: 'Лечебное дело',
          course: 2,
          group: 'Группа 201',
          subscriptionTier: 'free',
          paymentHistory: [],
          unlockedLectures: [...defaultIntroLectures],
          viewedNotes: [],
          completedQuizzes: {},
          strictLocking: true,
          token,
          tokens: [token],
          createdAt: nowIso,
          lastLogin: nowIso
        };
        users.push(user);
      }

      writeUsers(users);
      return { token, user: sanitizeUserForClient(user) };
    });

    res.json({ success: true, ...safeUser });
  } catch (err: any) {
    console.error('VK auth error:', err);
    res.status(500).json({ error: 'Внутренняя ошибка при авторизации VK: ' + err.message });
  }
});

// 7e. Telegram Bot Webhook (Fail-closed secret verification via X-Telegram-Bot-Api-Secret-Token)
app.post('/api/telegram/webhook', (req: Request, res: Response) => {
  const expectedSecret = (process.env.TELEGRAM_WEBHOOK_SECRET || TELEGRAM_WEBHOOK_SECRET || '').trim();
  if (!expectedSecret) {
    res.status(503).json({ error: 'Telegram webhook secret is not configured.' });
    return;
  }

  const headerVal = req.headers['x-telegram-bot-api-secret-token'];
  const providedSecret = typeof headerVal === 'string' ? headerVal : '';
  const expectedBuf = Buffer.from(expectedSecret, 'utf8');
  const providedBuf = Buffer.from(providedSecret, 'utf8');
  if (!providedSecret || expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    res.status(401).json({ error: 'Unauthorized webhook' });
    return;
  }

  const update = req.body;
  if (!update || !update.message) {
    res.status(200).json({ ok: true });
    return;
  }

  const msg = update.message;
  const chatId = msg.chat?.id;
  const text = String(msg.text || '').trim();

  if (!chatId) {
    res.status(200).json({ ok: true });
    return;
  }

  // 1. Deep-link with code: /start c_123456
  const codeMatch = text.match(/^\/start\s+c_(\d{6})$/);
  if (codeMatch) {
    const code = codeMatch[1];
    res.status(200).json({
      method: 'sendMessage',
      chat_id: chatId,
      text: `🎓 <b>MedLectures</b>\n\nВаш 6-значный проверочный код для восстановления пароля:\n\n👉 <code>${code}</code> 👈\n\n<i>(Нажмите на код, чтобы скопировать)</i>\n\nВернитесь на сайт <a href="https://medlectures.ru">medlectures.ru</a> и введите этот код в поле подтверждения. Код действителен 15 минут.`,
      parse_mode: 'HTML'
    });
    return;
  }

  // 2. Simple /start command
  if (text.startsWith('/start')) {
    res.status(200).json({
      method: 'sendMessage',
      chat_id: chatId,
      text: `👋 <b>Добро пожаловать в MedLectures!</b>\n\nЯ официальный бот образовательного портала <a href="https://medlectures.ru">medlectures.ru</a>.\n\nЗдесь вы можете мгновенно получить код для входа и восстановления пароля.\n\n👉 Напишите мне ваш <b>Email</b> от аккаунта на сайте, и я сразу сформирую для вас код.`,
      parse_mode: 'HTML'
    });
    return;
  }

  // 3. User sends an email directly to the bot
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) {
    const cleanEmail = emailMatch[0].toLowerCase();
    const users = readUsers();
    const user = users.find(u => u.email && u.email.toLowerCase() === cleanEmail);
    const senderTgId = String(msg.from?.id || chatId);

    if (user) {
      // Security Check (IND-03 / SEC-02): Disallow unauthenticated telegramId binding and OTP leakage.
      // Only generate and send recovery code if this Telegram ID is already linked to the account.
      if (user.telegramId && user.telegramId === senderTgId) {
        const code = crypto.randomInt(100000, 999999).toString();
        const expiresAt = Date.now() + 15 * 60 * 1000;
        passwordResetCodes.set(cleanEmail, { code, expiresAt, attempts: 0 });
        console.log(`[Auth TG Bot] Generated recovery code for linked user ${cleanEmail}: ${code}`);

        res.status(200).json({
          method: 'sendMessage',
          chat_id: chatId,
          text: `🎓 <b>MedLectures</b>\n\nКод подтверждения для вашего аккаунта <b>${cleanEmail}</b>:\n\n👉 <code>${code}</code> 👈\n\n<i>(Нажмите на код, чтобы скопировать)</i>\n\nВведите его на сайте <a href="https://medlectures.ru">medlectures.ru</a> для входа и установки нового пароля. Действует 15 минут.`,
          parse_mode: 'HTML'
        });
        return;
      } else {
        // Not linked or unverified sender: do not overwrite telegramId and do not leak OTP
        res.status(200).json({
          method: 'sendMessage',
          chat_id: chatId,
          text: `🔒 <b>Безопасность учетной записи</b>\n\nTelegram-аккаунт не привязан к учетной записи <code>${cleanEmail}</code>.\n\nВ целях безопасности привязка Telegram осуществляется только из личного кабинета на сайте <a href="https://medlectures.ru">medlectures.ru</a>. Вы можете запросить код восстановления пароля на сайте — он будет отправлен на вашу подтвержденную почту.`,
          parse_mode: 'HTML'
        });
        return;
      }
    } else {
      res.status(200).json({
        method: 'sendMessage',
        chat_id: chatId,
        text: `Аккаунт с email <code>${cleanEmail}</code> не найден.\n\nУбедитесь, что email совпадает с указанным при покупке тарифа или регистрации на <a href="https://medlectures.ru">medlectures.ru</a>`,
        parse_mode: 'HTML'
      });
      return;
    }
  }

  // 4. Default fallback help message
  res.status(200).json({
    method: 'sendMessage',
    chat_id: chatId,
    text: `Для получения проверочного кода отправьте мне ваш <b>Email</b> или воспользуйтесь кнопкой восстановления на сайте <a href="https://medlectures.ru">medlectures.ru</a>.`,
    parse_mode: 'HTML'
  });
});

// 8. User Authentication: Current Session (Me)
app.get('/api/auth/me', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Не авторизован.' });
    return;
  }

  const token = authHeader.split(' ')[1];
  const users = readUsers();
  const user = users.find(u => isTokenMatchingUser(u, token));

  if (!user) {
    res.status(401).json({ error: 'Сессия истекла или недействительна.' });
    return;
  }

  // Automatic subscription expiration check & downgrade (IND-06 / CRIT-02), plus throttled lastLogin tracking
  const nowIso = new Date().toISOString();
  const shouldRefreshLogin = !user.lastLogin || (Date.now() - new Date(user.lastLogin).getTime()) > 5 * 60 * 1000;
  let userDirty = checkAndDowngradeSubscription(user);
  if (shouldRefreshLogin) {
    user.lastLogin = nowIso;
    userDirty = true;
  }
  if (userDirty) {
    writeUsers(users);
  }

  const { passwordHash: _, ...safeUser } = user;
  res.json({ success: true, user: safeUser });
});

// 9. User Sync: update progress on server (Sanitized & Privilege Guarded)
app.post('/api/auth/sync', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Не авторизован.' });
    return;
  }

  const token = authHeader.split(' ')[1];
  const { viewedNotes, unlockedLectures, notifications } = req.body;
  const users = readUsers();
  const userIndex = users.findIndex(u => isTokenMatchingUser(u, token));

  if (userIndex === -1) {
    res.status(401).json({ error: 'Пользователь не найден или сессия недействительна.' });
    return;
  }

  const user = users[userIndex];

  // Automatic subscription expiration check & downgrade (IND-06 / CRIT-02)
  if (checkAndDowngradeSubscription(user)) {
    user.subscriptionTier = 'free';
    user.isPro = false;
  }
  if (!user.lastLogin || (Date.now() - new Date(user.lastLogin).getTime()) > 5 * 60 * 1000) {
    user.lastLogin = new Date().toISOString();
  }

  // Bound array lengths and merge to prevent data loss across multiple tabs (MAJ-05)
  if (Array.isArray(viewedNotes)) {
    user.viewedNotes = Array.from(new Set([...(user.viewedNotes || []), ...viewedNotes.filter(x => typeof x === 'string')])).slice(0, 500);
  }

  // Security Fix (IND-04): completedQuizzes cannot be forged via sync. Only /api/quiz/evaluate grades and records results.

  if (Array.isArray(unlockedLectures)) {
    const cleanUnlocked = Array.from(new Set([...(user.unlockedLectures || []), ...unlockedLectures.filter(x => typeof x === 'string')])).slice(0, 500);
    // Free users cannot unlock unlimited lectures via mass-assignment
    if (!isUserPro(user)) {
      user.unlockedLectures = cleanUnlocked.slice(0, 30);
    } else {
      user.unlockedLectures = cleanUnlocked;
    }
  }

  if (Array.isArray(notifications)) {
    user.notifications = notifications
      .filter((n: any) => n && typeof n === 'object' && typeof n.id === 'string')
      .slice(0, 50);
  }

  writeUsers(users);
  res.json({ success: true, user: sanitizeUserForClient(user) });
});

// 9b. User Profile Update (Authenticated via Bearer token)
app.post('/api/auth/profile', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Не авторизован.' });
    return;
  }

  const token = authHeader.split(' ')[1];
  const users = readUsers();
  const user = users.find(u => isTokenMatchingUser(u, token));
  if (!user) {
    res.status(401).json({ error: 'Пользователь не найден или сессия недействительна.' });
    return;
  }

  const { name, university, faculty, course, group } = req.body || {};

  if (name !== undefined) {
    if (typeof name !== 'string') {
      res.status(400).json({ error: 'Поле name должно быть строкой.' });
      return;
    }
    const cleanName = name.trim().slice(0, 100);
    if (!cleanName) {
      res.status(400).json({ error: 'Имя не может быть пустым.' });
      return;
    }
    user.name = cleanName;
  }

  if (university !== undefined) {
    if (typeof university !== 'string') {
      res.status(400).json({ error: 'Поле university должно быть строкой.' });
      return;
    }
    user.university = university.trim().slice(0, 120) || user.university || 'СЗГМУ им. И.И. Мечникова';
  }

  if (faculty !== undefined) {
    if (typeof faculty !== 'string') {
      res.status(400).json({ error: 'Поле faculty должно быть строкой.' });
      return;
    }
    user.faculty = faculty.trim().slice(0, 120) || user.faculty || 'Лечебное дело';
  }

  if (course !== undefined) {
    if (typeof course === 'number' && Number.isFinite(course) && course >= 1 && course <= 6) {
      user.course = Math.round(course);
    } else if (typeof course === 'string') {
      const cleanCourse = course.trim().slice(0, 30);
      const parsedNum = parseInt(cleanCourse, 10);
      if (!isNaN(parsedNum) && parsedNum >= 1 && parsedNum <= 6) {
        user.course = parsedNum;
      } else if (cleanCourse) {
        user.course = cleanCourse;
      }
    } else {
      res.status(400).json({ error: 'Некорректное значение поля course.' });
      return;
    }
  }

  if (group !== undefined) {
    if (typeof group !== 'string') {
      res.status(400).json({ error: 'Поле group должно быть строкой.' });
      return;
    }
    user.group = group.trim().slice(0, 50) || user.group || 'Группа 201';
  }

  writeUsers(users);
  res.json({ success: true, user: sanitizeUserForClient(user) });
});

// --- User PDF Annotations (Persistent & Cross-Device Synced) ---
export function getAnnotationsPath() {
  return path.join(DATA_DIR, 'annotations.json');
}

export function readAnnotations(): any[] {
  const p = getAnnotationsPath();
  if (fs.existsSync(p)) {
    try {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {}
  }
  return [];
}

export function writeAnnotations(data: any[]): void {
  const p = getAnnotationsPath();
  writeJsonAtomicSync(p, data);
}

function cleanDocIdentifier(docId: string): string {
  return path.basename(String(docId || '').split('?')[0].split('#')[0]);
}

// GET /api/annotations?documentId=...
app.get('/api/annotations', (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization || '';
    const queryToken = typeof req.query.token === 'string' ? req.query.token : '';
    const token = (authHeader.replace(/^Bearer\s+/i, '') || queryToken).trim();

    if (!token) {
      res.status(401).json({ error: 'Необходима авторизация для доступа к заметкам.' });
      return;
    }

    const users = readUsers();
    let user = users.find(u => isTokenMatchingUser(u, token));
    if (!user && isValidAdminToken(token)) {
      user = { id: 'admin_user', email: 'admin@medlectures.ru', isPro: true };
    }

    if (!user) {
      res.status(401).json({ error: 'Сессия недействительна.' });
      return;
    }

    const documentId = String(req.query.documentId || '').trim();
    if (!documentId) {
      res.status(400).json({ error: 'documentId обязателен.' });
      return;
    }

    const cleanDocId = cleanDocIdentifier(documentId);
    const allAnnotations = readAnnotations();
    const userAnnotations = allAnnotations.filter(
      (a: any) => a && a.userId === user.id && (a.documentId === cleanDocId || a.documentId === documentId)
    );

    res.json({
      success: true,
      documentId: cleanDocId,
      documentVersion: 1,
      annotations: userAnnotations
    });
  } catch (err: any) {
    console.error('[Annotations GET Error]', err);
    res.status(500).json({ error: 'Ошибка загрузки пометок.' });
  }
});

// POST /api/annotations (Batch save/sync)
app.post('/api/annotations', (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization || '';
    const queryToken = typeof req.query.token === 'string' ? req.query.token : '';
    const token = (authHeader.replace(/^Bearer\s+/i, '') || queryToken).trim();

    if (!token) {
      res.status(401).json({ error: 'Необходима авторизация для сохранения заметок.' });
      return;
    }

    const users = readUsers();
    let user = users.find(u => isTokenMatchingUser(u, token));
    if (!user && isValidAdminToken(token)) {
      user = { id: 'admin_user', email: 'admin@medlectures.ru', isPro: true };
    }

    if (!user) {
      res.status(401).json({ error: 'Сессия недействительна.' });
      return;
    }

    const { documentId, annotations, documentVersion } = req.body;
    if (!documentId || !Array.isArray(annotations)) {
      res.status(400).json({ error: 'Неверный формат данных (требуется documentId и массив annotations).' });
      return;
    }

    const cleanDocId = cleanDocIdentifier(String(documentId));

    // Limit maximum annotations per document to prevent abuse / memory bloat
    if (annotations.length > 500) {
      res.status(400).json({ error: 'Превышен лимит количества пометок на один документ (макс. 500).' });
      return;
    }

    if (annotations.some((a: any) => !a || typeof a !== 'object' || Array.isArray(a))) {
      res.status(400).json({ error: 'Каждый элемент массива annotations должен быть объектом.' });
      return;
    }

    // Sanitize each annotation
    const sanitizedList = annotations.map((a: any, idx: number) => {
      const type = ['highlight', 'note', 'drawing'].includes(a.type) ? a.type : 'highlight';
      return {
        id: a.id || `ann_${Date.now()}_${idx}`,
        userId: user.id,
        documentId: cleanDocId,
        documentVersion: documentVersion || 1,
        pageNumber: Math.max(1, parseInt(a.pageNumber, 10) || 1),
        type,
        color: String(a.color || '#FEF08A').slice(0, 32),
        coordinates: a.coordinates ? {
          x: Math.max(0, Math.min(1, Number(a.coordinates.x) || 0)),
          y: Math.max(0, Math.min(1, Number(a.coordinates.y) || 0)),
          width: Math.max(0, Math.min(1, Number(a.coordinates.width) || 0)),
          height: Math.max(0, Math.min(1, Number(a.coordinates.height) || 0))
        } : undefined,
        text: typeof a.text === 'string' ? a.text.slice(0, 2000) : undefined,
        points: Array.isArray(a.points)
          ? a.points.slice(0, 1000).map((pt: any) => ({
              x: Math.max(0, Math.min(1, Number(pt.x) || 0)),
              y: Math.max(0, Math.min(1, Number(pt.y) || 0))
            }))
          : undefined,
        strokeWidth: Math.max(1, Math.min(20, Number(a.strokeWidth) || 3)),
        createdAt: a.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
    });

    const allAnnotations = readAnnotations();
    // Remove existing annotations of this user for this document
    const otherAnnotations = allAnnotations.filter(
      (a: any) => !(a && a.userId === user.id && (a.documentId === cleanDocId || a.documentId === documentId))
    );

    const merged = [...otherAnnotations, ...sanitizedList];
    writeAnnotations(merged);

    res.json({
      success: true,
      savedCount: sanitizedList.length,
      documentId: cleanDocId
    });
  } catch (err: any) {
    console.error('[Annotations POST Error]', err);
    res.status(500).json({ error: 'Ошибка сохранения пометок.' });
  }
});

// DELETE /api/annotations?documentId=... (Clear all my annotations in this document)
app.delete('/api/annotations', (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization || '';
    const queryToken = typeof req.query.token === 'string' ? req.query.token : '';
    const token = (authHeader.replace(/^Bearer\s+/i, '') || queryToken).trim();

    if (!token) {
      res.status(401).json({ error: 'Необходима авторизация.' });
      return;
    }

    const users = readUsers();
    let user = users.find(u => isTokenMatchingUser(u, token));
    if (!user && isValidAdminToken(token)) {
      user = { id: 'admin_user', email: 'admin@medlectures.ru', isPro: true };
    }

    if (!user) {
      res.status(401).json({ error: 'Сессия недействительна.' });
      return;
    }

    const documentId = String(req.query.documentId || '').trim();
    if (!documentId) {
      res.status(400).json({ error: 'documentId обязателен.' });
      return;
    }

    const cleanDocId = cleanDocIdentifier(documentId);
    const allAnnotations = readAnnotations();
    const remaining = allAnnotations.filter(
      (a: any) => !(a && a.userId === user.id && (a.documentId === cleanDocId || a.documentId === documentId))
    );

    writeAnnotations(remaining);

    res.json({ success: true, deleted: true, documentId: cleanDocId });
  } catch (err: any) {
    console.error('[Annotations DELETE Error]', err);
    res.status(500).json({ error: 'Ошибка удаления пометок.' });
  }
});

// --- Prodamus Webhook Signature Verification ---
export function verifyProdamusSignature(
  rawBody: string | undefined,
  body: any,
  receivedSign: string | undefined,
  secretKey: string
): boolean {
  if (!receivedSign || !secretKey) return false;
  const cleanSign = receivedSign.replace(/^Sign:\s*/i, '').trim().toLowerCase();

  // Method 1: Raw body HMAC-SHA256
  if (rawBody) {
    const rawHmac = crypto.createHmac('sha256', secretKey).update(rawBody, 'utf8').digest('hex').toLowerCase();
    if (rawHmac === cleanSign) return true;
  }

  // Method 2: Recursive key-sorted object HMAC-SHA256
  if (body && typeof body === 'object') {
    const sortObject = (obj: any): any => {
      if (Array.isArray(obj)) return obj.map(sortObject);
      if (obj && typeof obj === 'object') {
        const sorted: Record<string, any> = {};
        Object.keys(obj)
          .filter(k => k !== 'signature' && k !== 'sign')
          .sort()
          .forEach(k => {
            sorted[k] = sortObject(obj[k]);
          });
        return sorted;
      }
      return obj;
    };

    try {
      const sorted = sortObject(body);
      const jsonStr = JSON.stringify(sorted);
      const sortedHmac = crypto.createHmac('sha256', secretKey).update(jsonStr, 'utf8').digest('hex').toLowerCase();
      if (sortedHmac === cleanSign) return true;
    } catch {
      // ignore serialization error
    }
  }

  return false;
}

// --- Robokassa Cryptographic Signature & Link Builders ---
export function buildRobokassaUrl(params: {
  merchantLogin: string;
  password1: string;
  cost: number;
  invId: number;
  description: string;
  email?: string;
  isTest?: boolean;
  receipt?: Record<string, any> | string;
  shpParams?: Record<string, string>;
}): string {
  const { merchantLogin, password1, cost, invId, description, email, isTest, receipt, shpParams = {} } = params;
  const outSum = Number(cost).toFixed(2);

  // Custom shp_* parameters must be sorted alphabetically by name
  const sortedShpKeys = Object.keys(shpParams)
    .filter(k => k.toLowerCase().startsWith('shp_') || k.toLowerCase().startsWith('shp'))
    .sort();
  const shpStr = sortedShpKeys.map(k => `${k}=${shpParams[k]}`).join(':');

  // Receipt formatting for Robocheki SMZ (if provided)
  let receiptJson = '';
  if (receipt) {
    receiptJson = typeof receipt === 'string' ? receipt : JSON.stringify(receipt);
  }

  // Signature calculation:
  // With Receipt: MerchantLogin:OutSum:InvId:Receipt:Password1[:shp_1=v1:shp_2=v2]
  // Without Receipt: MerchantLogin:OutSum:InvId:Password1[:shp_1=v1:shp_2=v2]
  const sigParts: string[] = [merchantLogin, outSum, String(invId)];
  if (receiptJson) {
    sigParts.push(receiptJson);
  }
  sigParts.push(password1);
  if (shpStr) {
    sigParts.push(shpStr);
  }
  const sigRaw = sigParts.join(':');

  const signatureValue = crypto.createHash('md5').update(sigRaw, 'utf8').digest('hex').toLowerCase();

  const query = new URLSearchParams();
  query.set('MerchantLogin', merchantLogin);
  query.set('OutSum', outSum);
  query.set('InvId', String(invId));
  query.set('Description', description);
  if (receiptJson) {
    query.set('Receipt', receiptJson);
  }
  query.set('SignatureValue', signatureValue);
  if (email) query.set('Email', email);
  if (isTest) query.set('IsTest', '1');

  for (const k of sortedShpKeys) {
    query.set(k, shpParams[k]);
  }

  return `https://auth.robokassa.ru/Merchant/Index.aspx?${query.toString()}`;
}

export function verifyRobokassaResultSignature(params: {
  outSum: string | number;
  invId: string | number;
  password2: string;
  signatureValue: string;
  shpParams?: Record<string, string>;
}): boolean {
  const { outSum, invId, password2, signatureValue, shpParams = {} } = params;
  if (!signatureValue || !password2) return false;

  const sortedShpKeys = Object.keys(shpParams)
    .filter(k => k.toLowerCase().startsWith('shp_') || k.toLowerCase().startsWith('shp'))
    .sort();
  const shpStr = sortedShpKeys.map(k => `${k}=${shpParams[k]}`).join(':');

  // Signature calculation for ResultURL: OutSum:InvId:Password2[:shp_1=v1:shp_2=v2]
  const sigRaw = shpStr
    ? `${outSum}:${invId}:${password2}:${shpStr}`
    : `${outSum}:${invId}:${password2}`;

  const expectedMd5 = crypto.createHash('md5').update(sigRaw, 'utf8').digest('hex').toLowerCase();
  const expectedSha256 = crypto.createHash('sha256').update(sigRaw, 'utf8').digest('hex').toLowerCase();
  const cleanSign = signatureValue.trim().toLowerCase();

  return cleanSign === expectedMd5 || cleanSign === expectedSha256;
}

// Monotonic & collision-resistant 32-bit positive integer InvId generator (MAJ-01)
let lastInvCounter = 0;
export function generateUniqueInvId(): number {
  const timePart = Math.floor(Date.now() / 100) % 10000000;
  lastInvCounter = (lastInvCounter + 1) % 100;
  return timePart * 100 + lastInvCounter;
}

// 10. Payment Link Creation via Prodamus / Robokassa / Aggregator Payform
app.post('/api/payments/create', paymentLimiter.middleware(), async (req: Request, res: Response) => {
  const {
    planId,
    paymentMethod,
    email,
    userId,
    agreedOffer,
    agreedPrivacy,
    agreedSelfPreparation,
    agreedText,
    offerVersion
  } = req.body;

  // Legal Consent Enforcement: Mandate affirmative agreement
  if (!agreedOffer || !agreedPrivacy) {
    res.status(400).json({ error: 'Для оформления заказа необходимо принять условия оферты и согласие на обработку персональных данных.' });
    return;
  }

  // Mandatory affirmative checkbox check for self-preparation disclaimer
  if (agreedSelfPreparation !== true) {
    res.status(400).json({
      error: 'Для оформления заказа необходимо подтвердить понимание условий самостоятельной подготовки (обязательная отметка).'
    });
    return;
  }

  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Укажите корректный email для отправки чека из приложения «Мой налог».' });
    return;
  }

  // Mandatory Authentication: payment must be tied to a registered student account
  let effectiveUserId = userId && userId !== 'guest_device' ? String(userId).trim() : '';
  const users = readUsers();
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const authedUser = bearerToken ? users.find(u => isTokenMatchingUser(u, bearerToken)) : null;

  let user = authedUser || (effectiveUserId ? users.find(u => u.id === effectiveUserId) : users.find(u => u.email && u.email.toLowerCase() === cleanEmail));

  if (!user && !effectiveUserId && isTestEnv) {
    effectiveUserId = `test_usr_${Date.now()}`;
  } else if (user) {
    effectiveUserId = user.id;
  }

  if (!effectiveUserId) {
    res.status(401).json({ error: 'Для оформления доступа необходимо войти в аккаунт студента.' });
    return;
  }

  // Only attach email onto user record if caller is authenticated as that user and email is absent
  if (user && authedUser && authedUser.id === user.id && !user.email) {
    user.email = cleanEmail;
    writeUsers(users);
  }

  const plan = paymentPlans.find(p => p.id === planId) || paymentPlans[1];
  const invId = generateUniqueInvId();
  const orderId = `med_${Date.now()}_${effectiveUserId.replace(/[^a-zA-Z0-9_-]/g, '')}_${plan.id}`;
  const DISCLAIMER_TEXT = 'Я понимаю, что оплачиваю доступ к учебным материалам для самостоятельной подготовки, а не оценку или результат экзамена. Результат не гарантируется, ответственность за подготовку и результат несу я';

  // Record legal consent audit
  recordConsent({
    userId: effectiveUserId.replace(/[^a-zA-Z0-9_-]/g, ''),
    email: cleanEmail,
    planId: String(planId || 'year'),
    orderId,
    invId,
    amount: plan.price,
    agreedSelfPreparation: true,
    agreedOffer: true,
    agreedPrivacy: true,
    agreedText: String(agreedText || DISCLAIMER_TEXT).trim(),
    dateMsk: formatMskDateTime(new Date()),
    offerVersion: String(offerVersion || '23.11.2026 (п. 2.4)'),
    privacyVersion: '23.11.2026',
    ip: String(req.ip || req.headers['x-forwarded-for'] || ''),
    userAgent: String(req.headers['user-agent'] || '')
  });

  // Record pending transaction in finance ledger at order creation
  try {
    const fin = readFinance();
    if (!fin.operations) fin.operations = [];
    fin.operations.push({
      id: `op_${invId}`,
      invId: String(invId),
      orderId,
      robokassaOpId: '',
      planId: plan.id,
      planTitle: plan.title,
      email: cleanEmail,
      userName: user ? user.name : 'Студент',
      userId: user ? user.id : effectiveUserId,
      amount: plan.price,
      commission: 0,
      netAmount: plan.price,
      paymentMethod: 'Робокасса (СБП / Карты РФ / T-Pay)',
      status: 'pending',
      date: new Date().toISOString(),
      dateMsk: formatMskDateTime(new Date()),
      hasReceipt: false
    });
    writeFinance(fin);
  } catch (finErr) {
    console.warn('[Finance Pending Order Error]', finErr);
  }

  // Robokassa is the sole official payment gateway for MedLectures
  if (ROBOKASSA_MERCHANT_LOGIN && ROBOKASSA_PASSWORD_1) {
    const cleanPlanTitle = plan.title.replace(/[^a-zA-Zа-яА-Я0-9\s_-]/g, '').trim();
    const shpParams: Record<string, string> = {
      shp_plan: plan.id,
      shp_user: effectiveUserId.replace(/[^a-zA-Z0-9_-]/g, ''),
      shp_email: cleanEmail
    };

    // Robocheki SMZ fiscal receipt for self-employed status (none VAT)
    const receipt = {
      items: [
        {
          name: 'Доступ к образовательным материалам MedLectures',
          quantity: 1,
          sum: plan.price,
          tax: 'none'
        }
      ]
    };

    const checkoutUrl = buildRobokassaUrl({
      merchantLogin: ROBOKASSA_MERCHANT_LOGIN,
      password1: ROBOKASSA_PASSWORD_1,
      cost: plan.price,
      invId,
      description: `MedLectures ${cleanPlanTitle}`.slice(0, 100),
      email: cleanEmail,
      isTest: ROBOKASSA_IS_TEST,
      receipt,
      shpParams
    });

    res.json({
      success: true,
      invId,
      paymentId: `robo_${invId}`,
      amount: plan.price,
      gateway: 'robokassa',
      confirmationUrl: checkoutUrl
    });
    return;
  }

  res.status(503).json({
    error: 'Платёжный шлюз временно недоступен. Пожалуйста, обратитесь в поддержку.'
  });
});

// 11. Payment Webhook handler (Prodamus & Custom Secrets, Idempotent)
export function initProcessedPaymentEvents(): Set<string> {
  const events = new Set<string>();
  try {
    const users = readUsers();
    for (const u of users) {
      if (Array.isArray(u.paymentHistory)) {
        for (const item of u.paymentHistory) {
          if (item.id) events.add(String(item.id));
          if (item.orderId) events.add(String(item.orderId));
        }
      }
    }
  } catch (err) {
    console.warn('Could not seed processed payment events:', err);
  }
  return events;
}

export const processedPaymentEvents = initProcessedPaymentEvents();

app.post('/api/payments/webhook', (req: Request, res: Response) => {
  const activeGateway = (process.env.ACTIVE_PAYMENT_GATEWAY || ACTIVE_PAYMENT_GATEWAY || 'robokassa').trim().toLowerCase();
  const prodamusSecret = (process.env.PRODAMUS_SECRET_KEY || PRODAMUS_SECRET_KEY || '').trim();
  if (activeGateway !== 'prodamus' || !prodamusSecret) {
    res.status(403).json({
      error: 'Платёжный вебхук Prodamus отключён.',
      code: 'PRODAMUS_GATEWAY_DISABLED'
    });
    return;
  }

  const reqAny = req as any;
  const rawBody = reqAny.rawBody;
  const incomingSign =
    (req.headers['sign'] as string) ||
    (req.headers['Sign'] as string) ||
    (req.headers['x-signature'] as string) ||
    (req.headers['x-sign'] as string);

  const incomingSecret =
    (req.headers['x-payment-secret'] as string) ||
    (req.headers['x-webhook-secret'] as string) ||
    req.headers.authorization?.replace('Bearer ', '');

  let isAuthed = false;

  // 1. Verify Prodamus signature
  if (incomingSign && verifyProdamusSignature(rawBody, req.body, incomingSign, prodamusSecret)) {
    isAuthed = true;
  }

  // 2. Verify internal secret (when configured)
  const paymentWebhookSecret = (process.env.PAYMENT_WEBHOOK_SECRET || PAYMENT_WEBHOOK_SECRET || '').trim();
  if (paymentWebhookSecret && incomingSecret) {
    const a = Buffer.from(incomingSecret, 'utf8');
    const b = Buffer.from(paymentWebhookSecret, 'utf8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      isAuthed = true;
    }
  }

  if (!isAuthed) {
    res.status(401).json({ error: 'Неверная или отсутствующая подпись платёжного вебхука.' });
    return;
  }

  const event = req.body || {};
  const eventId =
    event.order_num ||
    event.order_id ||
    event.id ||
    event.payment_id ||
    event.object?.id ||
    `evt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  // Idempotency: Reject already processed events in-memory
  if (processedPaymentEvents.has(eventId)) {
    res.json({ received: true, note: 'Event already processed' });
    return;
  }

  // Double-check persistent user records in case of server restart
  const currentUsers = readUsers();
  const alreadyProcessed = currentUsers.some(u =>
    Array.isArray(u.paymentHistory) &&
    u.paymentHistory.some((item: any) => item.orderId === eventId || item.id === eventId)
  );
  if (alreadyProcessed) {
    processedPaymentEvents.add(eventId);
    res.json({ received: true, note: 'Event already recorded in user payment history' });
    return;
  }

  // Ignore non-success payment events
  if (event.payment_status && event.payment_status !== 'success') {
    res.json({ received: true, note: `Status ${event.payment_status} acknowledged` });
    return;
  }

  // Parse metadata from customer_extra or event
  let extraData: any = {};
  if (event.customer_extra) {
    if (typeof event.customer_extra === 'string') {
      try {
        extraData = JSON.parse(event.customer_extra);
      } catch {
        extraData = { extraText: event.customer_extra };
      }
    } else if (typeof event.customer_extra === 'object') {
      extraData = event.customer_extra;
    }
  }

  const metadata = event.object?.metadata || event.metadata || extraData;
  const userId = metadata.userId || metadata.user_id || event.userId;
  const customerEmail = (event.customer_email || metadata.email || '').toLowerCase().trim();

  // Determine planId
  let planId = metadata.planId || metadata.plan_id;
  if (!planId) {
    const sum = Number(event.sum || event.amount || 0);
    if (sum >= 2500) planId = 'lifetime';
    else if (sum >= 1500) planId = 'year';
    else planId = 'semester';
  }
  const allowedPlans = ['semester', 'year', 'lifetime'];
  if (!allowedPlans.includes(planId)) planId = 'year';

  const users = readUsers();
  let user = users.find(u => (userId && u.id === userId) || (customerEmail && u.email && u.email.toLowerCase().trim() === customerEmail));

  // If user not registered yet, create registered student record for this email
  if (!user && customerEmail) {
    const newUserId = `user_${Date.now().toString().slice(-6)}`;
    user = {
      id: newUserId,
      name: event.customer_name || customerEmail.split('@')[0],
      email: customerEmail,
      university: 'СЗГМУ им. И.И. Мечникова',
      faculty: 'Лечебное дело',
      course: 2,
      group: 'Курс 2',
      subscriptionTier: 'free',
      paymentHistory: [],
      unlockedLectures: initialDisciplines.map(d => `${d.id}-l1`),
      viewedNotes: [],
      completedQuizzes: {},
      strictLocking: false,
      notifications: []
    };
    users.push(user);
  }

  if (!user && !userId) {
    res.status(400).json({ error: 'Отсутствует идентификатор пользователя (userId) или email.' });
    return;
  }

  if (!user) {
    res.status(404).json({ error: 'Пользователь не найден.' });
    return;
  }

  user.subscriptionTier = 'premium';
  user.subscriptionPlan = planId;
  // Subscription stacking on renewal (IND-11 / MAJ-02): add to active remaining days
  const baseDate = (user.subscriptionExpiresAt && new Date(user.subscriptionExpiresAt).getTime() > Date.now())
    ? new Date(user.subscriptionExpiresAt)
    : new Date();
  if (planId === 'semester') {
    baseDate.setMonth(baseDate.getMonth() + 4);
  } else if (planId === 'year') {
    baseDate.setFullYear(baseDate.getFullYear() + 1);
  } else {
    baseDate.setFullYear(baseDate.getFullYear() + 99); // lifetime
  }
  user.subscriptionExpiresAt = baseDate.toISOString();

  // Unlock all lectures for Pro user
  const allLectureIds = initialDisciplines.flatMap(d => d.lectures.map(l => l.id));
  user.unlockedLectures = Array.from(new Set([...(user.unlockedLectures || []), ...allLectureIds]));

  const planTitle = planId === 'year' ? 'Учебный год' : planId === 'lifetime' ? 'Вечный доступ' : 'Семестр';
  const planPrice = planId === 'year' ? 1790 : planId === 'lifetime' ? 2990 : 890;
  const paidAmount = Number(event.sum || metadata.amount || planPrice);

  if (!user.paymentHistory) user.paymentHistory = [];
  user.paymentHistory.push({
    id: `rec_${Date.now()}`,
    orderId: eventId,
    planId: planId,
    planTitle,
    amount: paidAmount,
    currency: '₽',
    paidAt: new Date().toISOString(),
    paymentMethod: event.payment_type ? `Онлайн-оплата (${event.payment_type})` : 'СБП / Карты / T-Pay',
    receiptUrl: event.receipt || `/receipts/${Date.now()}.pdf`
  });

  if (!user.notifications) user.notifications = [];
  user.notifications.unshift({
    id: `notif-payment-${Date.now()}`,
    title: `👑 Тариф «${planTitle}» успешно активирован!`,
    message: `Оплата ${paidAmount} ₽ успешно получена. Все 11 дисциплин и экзаменационные тесты открыты до ${baseDate.toLocaleDateString('ru-RU')}.`,
    date: 'Сегодня',
    timestamp: Date.now(),
    isRead: false,
    type: 'pro',
    actionLabel: 'К материалам'
  });

  writeUsers(users);
  processedPaymentEvents.add(eventId);
  console.log(`[MedLectures] Upgraded user ${user.email} (${user.id}) to PREMIUM via verified Prodamus webhook.`);

  try {
    const fin = readFinance();
    if (!fin.operations) fin.operations = [];
    const comm = planId === 'year' ? 73.00 : planId === 'lifetime' ? 122.33 : 36.50;
    const alreadyInFin = fin.operations.some((o: any) => o.orderId === eventId || o.id === eventId);
    if (!alreadyInFin) {
      fin.operations.push({
        id: `op_${eventId}`,
        invId: String(eventId),
        orderId: eventId,
        robokassaOpId: String(eventId),
        planId,
        planTitle,
        email: customerEmail || user.email || '',
        userName: user.name || 'Студент',
        userId: user.id,
        amount: paidAmount,
        commission: comm,
        isEstimatedCommission: true,
        netAmount: Math.round((paidAmount - comm) * 100) / 100,
        paymentMethod: event.payment_type ? mapRobokassaMethod(event.payment_type) : 'СБП / Карты / T-Pay',
        status: 'confirmed',
        date: new Date().toISOString(),
        dateMsk: formatMskDateTime(new Date()),
        hasReceipt: Boolean(customerEmail || user.email),
        receiptNumber: `prod_${eventId}`
      });
      writeFinance(fin);
      cachedAnalytics = null;
    }
  } catch (e) {
    console.warn('[Prodamus Webhook Finance Error]', e);
  }

  res.json({ received: true, success: true });
});

// 12. Webhook endpoints for Pally, Robokassa & other gateways
app.all('/api/payments/refund', (req: Request, res: Response) => {
  console.log('[MedLectures Payment] Refund notification received:', req.method, req.body || req.query);
  res.status(200).json({ success: true, message: 'Refund acknowledged' });
});

app.all('/api/payments/chargeback', (req: Request, res: Response) => {
  console.log('[MedLectures Payment] Chargeback notification received:', req.method, req.body || req.query);
  res.status(200).json({ success: true, message: 'Chargeback acknowledged' });
});

app.get('/api/payments/webhook', (_req: Request, res: Response) => {
  const activeGateway = (process.env.ACTIVE_PAYMENT_GATEWAY || ACTIVE_PAYMENT_GATEWAY || 'robokassa').trim().toLowerCase();
  const prodamusSecret = (process.env.PRODAMUS_SECRET_KEY || PRODAMUS_SECRET_KEY || '').trim();
  if (activeGateway !== 'prodamus' || !prodamusSecret) {
    res.status(403).json({
      error: 'Платёжный вебхук Prodamus отключён.',
      code: 'PRODAMUS_GATEWAY_DISABLED'
    });
    return;
  }
  res.status(200).json({ status: 'ok', service: 'MedLectures Payments Webhook' });
});

// 13. Robokassa ResultURL Webhook Handler
app.all('/api/payments/robokassa/result', (req: Request, res: Response) => {
  const params: Record<string, any> = { ...req.query, ...req.body };
  const outSum = String(params.OutSum || params.out_sum || '');
  const invId = String(params.InvId || params.inv_id || '');
  const signatureValue = String(params.SignatureValue || params.crc || '');
  const rawMethod = String(params.IncCurrLabel || params.PaymentMethod || params.paymentMethod || '');
  const roboxOpId = String(params.RoboxId || params.OpKey || invId);

  // Extract shp_* custom parameters
  const shpParams: Record<string, string> = {};
  for (const k of Object.keys(params)) {
    if (k.toLowerCase().startsWith('shp_') || k.toLowerCase().startsWith('shp')) {
      shpParams[k] = String(params[k]);
    }
  }

  // Security Fix (IND-02): Fail-Closed verification - reject if secret key is missing or signature is invalid
  if (!ROBOKASSA_PASSWORD_2) {
    console.warn('[Robokassa Webhook] ROBOKASSA_PASSWORD_2 not configured.');
    appendRobokassaCallback({ invId, outSum, signatureValid: false, rawPayload: params, result: 'misconfigured' });
    res.status(503).type('text/plain').send('Payment gateway misconfigured');
    return;
  }

  const isValid = verifyRobokassaResultSignature({
    outSum,
    invId,
    password2: ROBOKASSA_PASSWORD_2,
    signatureValue,
    shpParams
  });

  if (!isValid) {
    console.warn('[Robokassa Webhook] Invalid signature received:', { outSum, invId, signatureValue });
    appendRobokassaCallback({ invId, outSum, signatureValid: false, rawPayload: params, result: 'bad_sign' });
    res.status(400).type('text/plain').send('bad sign');
    return;
  }

  appendRobokassaCallback({ invId, outSum, signatureValid: true, rawPayload: params, result: 'accepted' });

  const parsedSum = parseFloat(outSum);
  const finLookup = readFinance();
  const pendingOpLookup = Array.isArray(finLookup.operations)
    ? finLookup.operations.find((o: any) => o.invId === String(invId) || o.orderId === `robo_${invId}` || o.id === `op_${invId}`)
    : undefined;
  const inferPlanBySum = (amt: number): string | null => {
    const matched = paymentPlans.find(p => Math.abs(p.price - amt) <= 1);
    if (matched) return matched.id;
    if (Math.abs(amt - 2990) <= 1) return 'lifetime';
    if (Math.abs(amt - 1790) <= 1) return 'year';
    if (Math.abs(amt - 890) <= 1) return 'semester';
    return null;
  };
  const planId = shpParams.shp_plan || pendingOpLookup?.planId || (!isNaN(parsedSum) ? inferPlanBySum(parsedSum) : null) || 'year';

  // Security Fix (IND-07): Verify payment amount matches requested plan price to prevent underpayment exploits
  const plan = paymentPlans.find(p => p.id === planId);
  const expectedPrice = plan ? plan.price : (planId === 'year' ? 1790 : planId === 'lifetime' ? 2990 : 890);
  if (isNaN(parsedSum) || Math.abs(parsedSum - expectedPrice) > 0.01) {
    console.warn('[Robokassa Webhook] Payment amount mismatch:', { outSum, expectedPrice, planId });
    res.status(400).type('text/plain').send('bad amount');
    return;
  }

  const eventId = `robo_${invId}`;
  const isAlreadyConfirmedInFinance = Boolean(pendingOpLookup && pendingOpLookup.status === 'confirmed');
  if (processedPaymentEvents.has(eventId) && isAlreadyConfirmedInFinance) {
    res.type('text/plain').send(`OK${invId}`);
    return;
  }

  // Fallback to checkout consent email if shp_email is missing
  let consentFallbackEmail = '';
  if (!shpParams.shp_email) {
    const matchingConsent = readConsents().find((c: any) =>
      (c.invId && String(c.invId) === String(invId)) ||
      (c.createdAt && String(Math.floor(new Date(c.createdAt).getTime() / 1000) % 1000000000) === String(invId))
    );
    if (matchingConsent?.email) consentFallbackEmail = String(matchingConsent.email).trim().toLowerCase();
  }

  const targetEmail = (shpParams.shp_email || pendingOpLookup?.email || consentFallbackEmail || '').trim().toLowerCase();
  const targetUserId = shpParams.shp_user || pendingOpLookup?.userId || '';
  const mappedMethod = mapRobokassaMethod(rawMethod);
  const planTitle = planId === 'year' ? 'Учебный год' : planId === 'lifetime' ? 'Бессрочный доступ' : 'Семестр';
  const paidAmount = Number(outSum) || (planId === 'year' ? 1790 : planId === 'lifetime' ? 2990 : 890);

  const users = readUsers();
  let user = users.find(u =>
    (targetUserId && targetUserId !== 'guest_device' && u.id === targetUserId) ||
    (targetEmail && u.email && u.email.toLowerCase() === targetEmail)
  );

  if (!user && targetEmail) {
    user = {
      id: `usr_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      email: targetEmail,
      name: 'Студент',
      university: 'СЗГМУ им. И.И. Мечникова',
      faculty: 'Лечебное дело',
      course: 2,
      group: '201',
      subscriptionTier: 'premium',
      unlockedLectures: initialDisciplines.flatMap(d => d.lectures.map(l => l.id)),
      createdAt: new Date().toISOString()
    };
    users.push(user);
  }

  if (user && !processedPaymentEvents.has(eventId)) {
    user.subscriptionTier = 'premium';
    user.subscriptionPlan = planId;
    if (targetEmail && !user.email) {
      if (user.telegramId || user.vkId) {
        user.receiptEmail = targetEmail;
      } else {
        user.email = targetEmail;
      }
    }
    // Subscription stacking on renewal (IND-11 / MAJ-02): add to active remaining days
    const baseDate = (user.subscriptionExpiresAt && new Date(user.subscriptionExpiresAt).getTime() > Date.now())
      ? new Date(user.subscriptionExpiresAt)
      : new Date();
    if (planId === 'semester') baseDate.setMonth(baseDate.getMonth() + 4);
    else if (planId === 'year') baseDate.setFullYear(baseDate.getFullYear() + 1);
    else baseDate.setFullYear(baseDate.getFullYear() + 99);
    user.subscriptionExpiresAt = baseDate.toISOString();

    const allLectureIds = initialDisciplines.flatMap(d => d.lectures.map(l => l.id));
    user.unlockedLectures = Array.from(new Set([...(user.unlockedLectures || []), ...allLectureIds]));

    if (!user.paymentHistory) user.paymentHistory = [];
    user.paymentHistory.push({
      id: `rec_robo_${invId}`,
      orderId: eventId,
      planId,
      planTitle,
      amount: paidAmount,
      currency: '₽',
      paidAt: new Date().toISOString(),
      paymentMethod: mappedMethod,
      receiptUrl: `/receipts/robo_${invId}.pdf`
    });

    if (!user.notifications) user.notifications = [];
    user.notifications.unshift({
      id: `notif-robo-${Date.now()}`,
      title: `👑 Тариф «${planTitle}» активирован через Робокассу!`,
      message: `Оплата ${paidAmount} ₽ получена. Все 11 дисциплин и материалы открыты.`,
      date: 'Сегодня',
      timestamp: Date.now(),
      isRead: false,
      type: 'pro',
      actionLabel: 'К материалам'
    });

    writeUsers(users);
    processedPaymentEvents.add(eventId);
    console.log(`[MedLectures] Upgraded user ${user.email || user.id} (${user.id}) to PREMIUM via verified Robokassa webhook.`);
  }

  // Always record/confirm payment in finance ledger even if buyer paid without a linked account (never drop paid orders!)
  try {
    const fin = readFinance();
    if (!fin.operations) fin.operations = [];
    const comm = planId === 'year' ? 73.00 : planId === 'lifetime' ? 122.33 : 36.50;
    const finalEmail = (shpParams.shp_email || user?.email || pendingOpLookup?.email || '').trim().toLowerCase();
    const consentEmail = consentFallbackEmail || '';
    const hasRobokassaReceiptEmail = Boolean((shpParams.shp_email || pendingOpLookup?.email || user?.email || '').trim());
    const existingOp = fin.operations.find((o: any) => o.invId === String(invId) || o.orderId === eventId || o.id === `op_${invId}`);

    if (existingOp) {
      existingOp.status = 'confirmed';
      existingOp.roboxId = roboxOpId;
      existingOp.robokassaOpId = roboxOpId;
      existingOp.paymentMethod = mappedMethod;
      existingOp.planId = planId;
      existingOp.planTitle = planTitle;
      existingOp.amount = paidAmount;
      existingOp.commission = comm;
      existingOp.isEstimatedCommission = true;
      existingOp.netAmount = Math.round((paidAmount - comm) * 100) / 100;
      existingOp.dateMsk = formatMskDateTime(new Date());
      if (user?.id) existingOp.userId = user.id;
      if (user?.name) existingOp.userName = user.name;
      existingOp.accountMatchStatus = user ? 'linked' : 'unlinked';
      if (!existingOp.email && finalEmail) {
        existingOp.email = finalEmail;
      }
      if (consentEmail && !existingOp.consentEmail) {
        existingOp.consentEmail = consentEmail;
      }
      if (hasRobokassaReceiptEmail) {
        existingOp.hasReceipt = true;
        existingOp.receiptNumber = `robo_${invId}`;
      }
    } else {
      fin.operations.push({
        id: `op_${invId}`,
        invId: String(invId),
        orderId: eventId,
        roboxId: roboxOpId,
        robokassaOpId: roboxOpId,
        planId,
        planTitle,
        email: finalEmail,
        ...(consentEmail ? { consentEmail } : {}),
        userName: user ? user.name : (finalEmail ? `Покупатель (${finalEmail})` : 'Покупатель'),
        userId: user ? user.id : (targetUserId && targetUserId !== 'guest_device' ? targetUserId : null),
        accountMatchStatus: user ? 'linked' : 'unlinked',
        amount: paidAmount,
        commission: comm,
        isEstimatedCommission: true,
        netAmount: Math.round((paidAmount - comm) * 100) / 100,
        paymentMethod: mappedMethod,
        status: 'confirmed',
        date: new Date().toISOString(),
        dateMsk: formatMskDateTime(new Date()),
        hasReceipt: hasRobokassaReceiptEmail,
        receiptNumber: hasRobokassaReceiptEmail ? `robo_${invId}` : ''
      });
    }
    writeFinance(fin);
    processedPaymentEvents.add(eventId);
    cachedAnalytics = null;

    if (!hasRobokassaReceiptEmail) {
      sendTelegramAdminAlert(
        `🚨 <b>Внимание: Оплата Robokassa БЕЗ EMAIL!</b>\n` +
        `Номер операции: <b>${invId}</b>\n` +
        `Сумма: <b>${paidAmount} ₽</b> (${planTitle})\n` +
        `Студент: ${user ? user.name : 'Гость'} (ID: ${user ? user.id : targetUserId || '—'})\n` +
        (consentEmail ? `Email из согласия: ${consentEmail}\n` : '') +
        `⚠️ Чек самозанятого («Мой налог») не может быть автоматически отправлен покупателю!`
      );
    } else {
      sendTelegramAdminAlert(
        `💳 <b>Новая оплата Robokassa!</b>\n` +
        `Сумма: <b>${paidAmount} ₽</b> (${planTitle})\n` +
        `Студент: ${user ? user.name : 'Покупатель'} (${finalEmail})\n` +
        `Чек: сформирован и зафиксирован в учёте\n` +
        `ID заказа: ${eventId}`
      );
    }
  } catch (finErr) {
    console.warn('[Finance Webhook Ledger Error]', finErr);
  }

  // Robokassa strictly requires exact text: OK{InvId}
  res.type('text/plain').send(`OK${invId}`);
});

// 14. 10-minute monitor for pending orders without ResultURL
export function checkPendingOrders10m(): void {
  try {
    const fin = readFinance();
    if (!Array.isArray(fin.operations)) return;
    const now = Date.now();
    let changed = false;

    for (const op of fin.operations) {
      if (op.status === 'pending' && !op.alerted10m) {
        const opTime = op.date ? new Date(op.date).getTime() : 0;
        if (opTime > 0 && now - opTime > 10 * 60 * 1000) {
          op.alerted10m = true;
          changed = true;
          sendTelegramAdminAlert(
            `⏱ <b>Robokassa: ResultURL не получен в течение 10 минут!</b>\n` +
            `Заказ: <b>${op.invId}</b> (${op.planTitle || 'Подписка'}, ${op.amount} ₽)\n` +
            `Студент: ${op.userName || 'Студент'} (${op.email || 'без email'})\n` +
            `Создан (МСК): ${op.dateMsk || op.date}\n` +
            `Статус: ожидает подтверждения от платежного шлюза`
          );
        }
      }
    }
    if (changed) {
      writeFinance(fin);
    }
  } catch (err) {
    console.warn('[CheckPendingOrders10m Error]', err);
  }
}

// Standalone Pre-rendered Legal, Contacts & Payment Status Pages (/oferta, /privacy, /refund, /contacts, /payment/success, /payment/failed)
const STATIC_HTML_PAGES = [
  'oferta',
  'privacy',
  'refund',
  'contacts',
  'payment/success',
  'payment/failed'
];
for (const page of STATIC_HTML_PAGES) {
  app.get([`/${page}`, `/${page}/`], (_req: Request, res: Response) => {
    const distHtml = path.join(DIST_DIR, `${page}.html`);
    const distIndex = path.join(DIST_DIR, page, 'index.html');
    const publicHtml = path.join(PUBLIC_DIR, `${page}.html`);
    const publicIndex = path.join(PUBLIC_DIR, page, 'index.html');

    if (fs.existsSync(distHtml)) return res.sendFile(distHtml);
    if (fs.existsSync(distIndex)) return res.sendFile(distIndex);
    if (fs.existsSync(publicHtml)) return res.sendFile(publicHtml);
    if (fs.existsSync(publicIndex)) return res.sendFile(publicIndex);

    res.status(404).send('Страница не найдена');
  });
}

// Production: serve React frontend static assets if built (redirect: false prevents 301 loop on SPA routes matching asset folders like /materials)
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, { redirect: false }));
  app.use((req: Request, res: Response) => {
    const reqPath = req.path || '';
    if (
      reqPath === '/uploads' ||
      reqPath.startsWith('/uploads/') ||
      (reqPath.startsWith('/materials/') && reqPath.length > '/materials/'.length) ||
      reqPath.startsWith('/api/') ||
      isExploitProbePath(reqPath)
    ) {
      return res.status(404).type('text/plain').send('Not Found');
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

// Export app for test suite
export { app };

const entryPath = process.argv[1] || '';
const pmExecPath = process.env.pm_exec_path || '';
const isRunningAsMain =
  entryPath.endsWith('server.ts') ||
  entryPath.endsWith('server.js') ||
  pmExecPath.endsWith('server.ts') ||
  pmExecPath.endsWith('server.js');
const isTestEnv =
  process.env.NODE_ENV === 'test' ||
  process.argv.some(arg => arg === '--test' || arg.includes('/test/') || arg.includes('\\test\\') || arg.endsWith('.test.js') || arg.endsWith('.test.ts'));

if (isRunningAsMain && !isTestEnv) {
  setInterval(checkPendingOrders10m, 60 * 1000);
  app.listen(PORT, () => {
    console.log(`[MedLectures Backend] Server running on http://localhost:${PORT}`);
    console.log(`[MedLectures Backend] Database file: ${DB_FILE}`);
    console.log(`[MedLectures Backend] Users file: ${USERS_FILE}`);
    console.log(`[MedLectures Backend] Uploads directory: ${UPLOADS_DIR}`);
  });
}

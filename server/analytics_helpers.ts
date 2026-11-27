import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export const EXPLOIT_PROBE_PATH_REGEX =
  /(\/wp-admin|\/wp-login|\/wp-content|\/wp-includes|\/wp-json|\/boaform|\/bitrix\/|\/\.env|\/\.git|\/device\.rsp|\/xmlrpc\.php|\/admin\/config\.php|\/cgi-bin|\/phpmyadmin|\/pma\/|\.php\b|\.asp\b|\.aspx\b|\.jsp\b)/i;

export const SCANNER_PATH_REGEX =
  /(\/wp-admin|\/wp-login|\/wp-content|\/wp-includes|\/wp-json|\/boaform|\/bitrix\/|\/\.env|\/\.git|\/device\.rsp|\/xmlrpc\.php|\/admin\/config\.php|\/cgi-bin|\/phpmyadmin|\/pma\/|\.php\b|\.asp\b|\.aspx\b|\.jsp\b|^\/feed(\/|$)|^\/robots\.txt|^\/sitemap\.xml|^\/favicon|^\/(old|wordpress|wp|backup|blog|new|tmp)(\/|$))/i;

export function isExploitProbePath(rawPath: string): boolean {
  if (!rawPath) return false;
  const clean = String(rawPath).split('?')[0].trim();
  if (!clean) return false;
  return EXPLOIT_PROBE_PATH_REGEX.test(clean);
}

export function isStaticAssetOrInfraPath(rawPath: string): boolean {
  if (!rawPath) return false;
  const clean = String(rawPath).split('?')[0].trim();
  if (!clean) return false;
  return (
    clean.startsWith('/assets/') ||
    clean.startsWith('/images/') ||
    clean.startsWith('/favicon') ||
    clean.startsWith('/apple-touch-icon') ||
    clean.startsWith('/manifest') ||
    clean === '/robots.txt' ||
    clean === '/sitemap.xml' ||
    clean.startsWith('/api/health') ||
    clean.startsWith('/api/payments/robokassa/result') ||
    clean.startsWith('/api/payments/webhook') ||
    clean.startsWith('/api/telegram/webhook')
  );
}

export function isScannerOrNonAppPath(rawPath: string): boolean {
  if (!rawPath) return false;
  const clean = String(rawPath).split('?')[0].trim();
  if (!clean) return false;
  if (SCANNER_PATH_REGEX.test(clean)) return true;
  if (isStaticAssetOrInfraPath(clean)) return true;
  return false;
}

export function norm(value: unknown): string {
  return String(value ?? '').toLowerCase();
}

/**
 * Largest-remainder integer percentage allocation so percentages always sum to 100
 * when total > 0.
 */
export function allocatePercentages(values: number[]): number[] {
  const total = values.reduce((acc, v) => acc + Math.max(0, v), 0);
  if (total <= 0) return values.map(() => 0);

  const exact = values.map((v, idx) => {
    const share = (Math.max(0, v) / total) * 100;
    const floor = Math.floor(share);
    return { idx, floor, remainder: share - floor };
  });

  let remaining = 100 - exact.reduce((acc, x) => acc + x.floor, 0);
  const byRemainder = [...exact].sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < byRemainder.length && remaining > 0; i++) {
    byRemainder[i].floor += 1;
    remaining -= 1;
  }

  const out = new Array(values.length).fill(0);
  for (const item of exact) out[item.idx] = item.floor;
  return out;
}

export function mapRobokassaMethod(raw: unknown): string {
  const s = norm(raw).trim();
  if (!s) return 'Банковская карта';
  if (s.includes('sbp') || s.includes('сбп') || s.includes('qr')) return 'СБП';
  if (s.includes('sber')) return 'SberPay';
  if (s.includes('t-pay') || s.includes('tpay') || s.includes('tinkoff') || s.includes('тинькофф')) return 'T-Pay';
  if (s.includes('card') || s.includes('карт') || s.includes('bank') || s.includes('mir') || s.includes('visa') || s.includes('master')) {
    return 'Банковская карта';
  }
  if (s.includes('yandex') || s.includes('яндекс')) return 'Яндекс Пэй';
  return String(raw).trim();
}

export interface CatalogStats {
  totalDisciplines: number;
  activeDisciplines: number;
  comingSoonDisciplines: number;
  totalLectures: number;
  totalExamSections: number;
  totalTestBlocks: number;
  uniqueQuestions: number;
  rawQuestionsWithDuplicates: number;
  testBlockDefinition: string;
}

/**
 * Computes consistent public/admin catalog counters directly from database.json.
 * Test block = non-empty lecture quiz + non-empty exam section quiz + non-empty discipline finalCourseQuiz (excluding coming-soon stubs).
 * Questions are deduplicated by question id across all active test blocks.
 */
export function computeCatalogStats(disciplines: any[]): CatalogStats {
  const uniqueQuestionIds = new Set<string>();
  let totalLectures = 0;
  let totalExamSections = 0;
  let totalTestBlocks = 0;
  let rawQuestionsWithDuplicates = 0;
  let activeDisciplines = 0;
  let comingSoonDisciplines = 0;

  for (const d of disciplines || []) {
    if (!d) continue;
    const lectures = Array.isArray(d.lectures) ? d.lectures : [];
    const examSections = Array.isArray(d.examSections) ? d.examSections : [];
    const hasContent = lectures.length > 0 || examSections.length > 0;

    if (!hasContent || d.isComingSoon) {
      comingSoonDisciplines += 1;
      continue;
    }

    activeDisciplines += 1;
    totalLectures += lectures.length;
    totalExamSections += examSections.length;

    const collectQuiz = (quiz: any) => {
      if (!quiz || quiz.isPlaceholder) return;
      const qs = Array.isArray(quiz.questions) ? quiz.questions : (Array.isArray(quiz) ? quiz : []);
      if (qs.length === 0) return;
      totalTestBlocks += 1;
      rawQuestionsWithDuplicates += qs.length;
      for (const q of qs) {
        if (!q) continue;
        const key = q.id ? String(q.id) : norm(q.text || q.question).trim();
        if (key) uniqueQuestionIds.add(key);
      }
    };

    for (const l of lectures) collectQuiz(l?.quiz);
    for (const e of examSections) collectQuiz(e?.quiz);
    collectQuiz(d.finalCourseQuiz);
  }

  return {
    totalDisciplines: activeDisciplines + comingSoonDisciplines,
    activeDisciplines,
    comingSoonDisciplines,
    totalLectures,
    totalExamSections,
    totalTestBlocks,
    uniqueQuestions: uniqueQuestionIds.size,
    rawQuestionsWithDuplicates,
    testBlockDefinition: 'Тест лекции + тест экзаменационного раздела + итоговый тест дисциплины (без заглушек пустых дисциплин)'
  };
}

export function getMskMondayKey(dateInput: Date | string | number): string {
  const ms = typeof dateInput === 'number' ? dateInput : new Date(dateInput).getTime();
  if (isNaN(ms)) return '';
  const mskDate = new Date(ms + 3 * 3600 * 1000);
  const dow = mskDate.getUTCDay(); // 0=Sun..6=Sat
  const diffToMon = dow === 0 ? -6 : 1 - dow;
  const monMs = Date.UTC(mskDate.getUTCFullYear(), mskDate.getUTCMonth(), mskDate.getUTCDate() + diffToMon);
  return new Date(monMs).toISOString().slice(0, 10);
}

export function formatShortRuDate(isoYmd: string): string {
  if (!isoYmd || isoYmd.length < 10) return isoYmd;
  return `${isoYmd.slice(8, 10)}.${isoYmd.slice(5, 7)}`;
}

export interface RetentionCohortRow {
  cohort: string;
  weekStart: string;
  size: number;
  w1: number | null;
  w2: number | null;
  w3: number | null;
  w4: number | null;
}

/**
 * Computes honest weekly retention cohorts (Mon-Sun MSK) for non-internal registered users.
 * Future or incomplete weeks return null (displayed as "—").
 * Sum of cohort sizes always equals users.length.
 */
export function computeRetentionCohorts(users: any[], nowMs: number = Date.now()): RetentionCohortRow[] {
  const currentWeekStart = getMskMondayKey(nowMs);
  const currentWeekMs = new Date(`${currentWeekStart}T00:00:00.000Z`).getTime();
  const weekBuckets = new Map<string, any[]>();
  let unknownCount = 0;

  for (const u of users) {
    if (!u.createdAt) {
      unknownCount += 1;
      continue;
    }
    const wk = getMskMondayKey(u.createdAt);
    if (!wk) {
      unknownCount += 1;
      continue;
    }
    if (!weekBuckets.has(wk)) weekBuckets.set(wk, []);
    weekBuckets.get(wk)!.push(u);
  }

  const getUserActivityDates = (u: any): number[] => {
    const timestamps: number[] = [];
    if (u.createdAt) {
      const t = new Date(u.createdAt).getTime();
      if (!isNaN(t)) timestamps.push(t);
    }
    if (u.lastLogin) {
      const t = new Date(u.lastLogin).getTime();
      if (!isNaN(t)) timestamps.push(t);
    }
    for (const p of u.paymentHistory || []) {
      const t = (p?.paidAt || p?.timestamp) ? new Date(p.paidAt || p.timestamp).getTime() : NaN;
      if (!isNaN(t)) timestamps.push(t);
    }
    for (const v of u.viewedNotes || []) {
      if (v && typeof v === 'object' && v.viewedAt) {
        const t = new Date(v.viewedAt).getTime();
        if (!isNaN(t)) timestamps.push(t);
      }
    }
    for (const q of Object.values(u.completedQuizzes || {}) as any[]) {
      const raw = q?.completedAt || q?.updatedAt || q?.timestamp;
      if (raw) {
        const t = new Date(raw).getTime();
        if (!isNaN(t)) timestamps.push(t);
      }
    }
    return timestamps;
  };

  const rows: RetentionCohortRow[] = [];
  const sortedWeeks = Array.from(weekBuckets.keys()).sort();

  for (const wkStart of sortedWeeks) {
    const cohortUsers = weekBuckets.get(wkStart)!;
    const wkStartMs = new Date(`${wkStart}T00:00:00.000Z`).getTime();
    const wkEndIso = new Date(wkStartMs + 6 * 86400 * 1000).toISOString().slice(0, 10);

    const calcWeekRetention = (offsetWeeks: number): number | null => {
      const targetWeekStartMs = wkStartMs + offsetWeeks * 7 * 86400 * 1000;
      const targetWeekEndMs = targetWeekStartMs + 7 * 86400 * 1000;
      // Future weeks not yet started return null (displayed as "—")
      if (offsetWeeks > 0 && targetWeekStartMs > currentWeekMs) {
        return null;
      }
      if (offsetWeeks === 0) return 100;

      let active = 0;
      for (const u of cohortUsers) {
        const dates = getUserActivityDates(u);
        const hadTargetEvent = dates.some(ms => {
          const mskAdjusted = ms + 3 * 3600 * 1000;
          return mskAdjusted >= targetWeekStartMs && mskAdjusted < targetWeekEndMs;
        });
        if (hadTargetEvent) active += 1;
      }
      if (targetWeekStartMs === currentWeekMs && active === 0) {
        // Current week is still in progress; avoid showing misleading 0% before week closes unless returning activity already occurred
        return null;
      }
      return Math.round((active / Math.max(1, cohortUsers.length)) * 100);
    };

    rows.push({
      cohort: `${formatShortRuDate(wkStart)}–${formatShortRuDate(wkEndIso)}`,
      weekStart: wkStart,
      size: cohortUsers.length,
      w1: calcWeekRetention(0),
      w2: calcWeekRetention(1),
      w3: calcWeekRetention(2),
      w4: calcWeekRetention(3)
    });
  }

  if (unknownCount > 0) {
    rows.unshift({
      cohort: 'Дата неизвестна',
      weekStart: 'unknown',
      size: unknownCount,
      w1: 100,
      w2: null,
      w3: null,
      w4: null
    });
  }

  return rows;
}

export interface InvariantViolation {
  date: string;
  code: string;
  message: string;
  severity: 'error' | 'warning';
}

export function checkDailyInvariants(dailyHistory: any[]): InvariantViolation[] {
  const violations: InvariantViolation[] = [];
  for (const d of dailyHistory || []) {
    if (!d || d.isEstimated || d.date < '2026-11-10') continue;
    if ((d.peakOnline || 0) > (d.uniqueVisitors || 0)) {
      violations.push({
        date: d.date,
        code: 'PEAK_EXCEEDS_VISITORS',
        message: `${d.dayLabel}: пик онлайна (${d.peakOnline}) превышает число уникальных посетителей (${d.uniqueVisitors})`,
        severity: 'error'
      });
    }
    if ((d.newRegistrations || 0) > (d.uniqueVisitors || 0)) {
      violations.push({
        date: d.date,
        code: 'REGISTRATIONS_EXCEED_VISITORS',
        message: `${d.dayLabel}: число регистраций (${d.newRegistrations}) превышает уникальных посетителей (${d.uniqueVisitors})`,
        severity: 'error'
      });
    }
    if (!d.isAnomaly && (d.requestsPerVisitor || 0) > 30) {
      violations.push({
        date: d.date,
        code: 'HIGH_REQUESTS_PER_VISITOR',
        message: `${d.dayLabel}: ${d.requestsPerVisitor} запр./посетителя при отсутствии флага аномалии`,
        severity: 'warning'
      });
    }
  }
  return violations;
}

export interface ParsedRobokassaCsvRow {
  invId: string;
  roboxId: string;
  dateRaw: string;
  amount: number;
  commission?: number;
  netAmount?: number;
  status: 'confirmed' | 'refunded' | 'cancelled' | 'pending';
  paymentMethod: string;
  email: string;
}

export function parseRobokassaCsv(csvText: string): ParsedRobokassaCsvRow[] {
  const clean = String(csvText || '').replace(/^\uFEFF/, '').trim();
  if (!clean) return [];
  const lines = clean.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length < 2) return [];

  const delimiter = lines[0].includes(';') ? ';' : ',';
  const splitLine = (line: string) => {
    const cells: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    return cells;
  };

  const headers = splitLine(lines[0]).map(h => norm(h));
  const findCol = (...patterns: string[]) => headers.findIndex(h => patterns.some(p => h.includes(p)));

  const idxInv = findCol('invid', 'номер заказа', 'order', 'счет');
  const idxRobox = findCol('robox', 'id операции', 'номер операции', 'opid');
  const idxDate = findCol('дата', 'date');
  const idxSum = findCol('сумм', 'amount', 'outsum', 'оплач');
  const idxComm = findCol('комис', 'fee', 'commission');
  const idxNet = findCol('к зачисл', 'зачисл', 'net', 'получен');
  const idxStatus = findCol('статус', 'status', 'состояние');
  const idxMethod = findCol('способ', 'метод', 'curr', 'label');
  const idxEmail = findCol('email', 'почт', 'e-mail');

  const rows: ParsedRobokassaCsvRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitLine(lines[i]);
    const invId = idxInv >= 0 ? String(cells[idxInv] || '').replace(/\D/g, '') : '';
    const roboxId = idxRobox >= 0 ? String(cells[idxRobox] || '').trim() : '';
    const amountStr = idxSum >= 0 ? String(cells[idxSum] || '0').replace(/\s+/g, '').replace(',', '.') : '0';
    const amount = parseFloat(amountStr) || 0;
    const rawComm = idxComm >= 0 ? parseFloat(String(cells[idxComm] || '').replace(/\s+/g, '').replace(',', '.')) : NaN;
    const rawNet = idxNet >= 0 ? parseFloat(String(cells[idxNet] || '').replace(/\s+/g, '').replace(',', '.')) : NaN;
    const commission = !isNaN(rawComm) ? Math.abs(rawComm) : (!isNaN(rawNet) && amount > 0 ? Math.max(0, Math.round((amount - rawNet) * 100) / 100) : undefined);
    const netAmount = !isNaN(rawNet) ? rawNet : (commission !== undefined ? Math.round((amount - commission) * 100) / 100 : undefined);
    const statusRaw = idxStatus >= 0 ? norm(cells[idxStatus]) : 'confirmed';

    let status: ParsedRobokassaCsvRow['status'] = 'confirmed';
    if (statusRaw.includes('возврат') || statusRaw.includes('возвращ') || statusRaw.includes('refund')) status = 'refunded';
    else if (statusRaw.includes('отмен') || statusRaw.includes('cancel') || statusRaw.includes('fail')) status = 'cancelled';
    else if (statusRaw.includes('ожид') || statusRaw.includes('pend') || statusRaw.includes('init')) status = 'pending';

    if (!invId && !roboxId) continue;

    rows.push({
      invId: invId || roboxId,
      roboxId,
      dateRaw: idxDate >= 0 ? (cells[idxDate] || '') : '',
      amount,
      ...(commission !== undefined ? { commission } : {}),
      ...(netAmount !== undefined ? { netAmount } : {}),
      status,
      paymentMethod: idxMethod >= 0 ? mapRobokassaMethod(cells[idxMethod]) : 'Банковская карта',
      email: idxEmail >= 0 ? (cells[idxEmail] || '').trim().toLowerCase() : ''
    });
  }
  return rows;
}

export async function createArchiveBackup(opts: {
  dataDir: string;
  uploadsDir: string;
  backupsDir: string;
  retentionDays?: number;
}): Promise<{
  filename: string;
  fullPath: string;
  sizeBytes: number;
  createdAt: string;
  checksumSha256: string;
  criticalChecksums: Record<string, string>;
}> {
  fs.mkdirSync(opts.backupsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = `medlectures-auto-backup-${stamp}.tar.gz`;
  const fullPath = path.join(opts.backupsDir, filename);

  // Also save critical ledger snapshot with sha256 checksums
  const criticalFiles = ['finance.json', 'users.json', 'audit_log.json', 'robokassa_callbacks.json', 'consents.json', 'database.json'];
  const criticalChecksums: Record<string, string> = {};
  for (const cf of criticalFiles) {
    const p = path.join(opts.dataDir, cf);
    if (fs.existsSync(p)) {
      const buf = fs.readFileSync(p);
      criticalChecksums[cf] = crypto.createHash('sha256').update(buf).digest('hex');
    }
  }

  const tarTargets: string[] = [];
  if (fs.existsSync(opts.dataDir)) tarTargets.push('-C', path.dirname(opts.dataDir), path.basename(opts.dataDir));
  if (fs.existsSync(opts.uploadsDir)) tarTargets.push('-C', path.dirname(opts.uploadsDir), path.basename(opts.uploadsDir));

  await execFileAsync('tar', ['-czf', fullPath, ...tarTargets]);
  const stat = fs.statSync(fullPath);
  const checksumSha256 = crypto.createHash('sha256').update(fs.readFileSync(fullPath)).digest('hex');

  // Rotate backups older than retentionDays (default 14 days)
  const retentionMs = (opts.retentionDays ?? 14) * 86400 * 1000;
  const now = Date.now();
  for (const entry of fs.readdirSync(opts.backupsDir)) {
    if (!entry.startsWith('medlectures-auto-backup-') || !entry.endsWith('.tar.gz')) continue;
    const ep = path.join(opts.backupsDir, entry);
    try {
      const st = fs.statSync(ep);
      if (now - st.mtimeMs > retentionMs) fs.unlinkSync(ep);
    } catch {}
  }

  return {
    filename,
    fullPath,
    sizeBytes: stat.size,
    createdAt: new Date().toISOString(),
    checksumSha256,
    criticalChecksums
  };
}

export async function verifyBackupRestoreIntegrity(opts: {
  archivePath: string;
  liveDataDir: string;
}): Promise<{
  ok: boolean;
  checkedAt: string;
  archiveName: string;
  liveCounts: { users: number; operations: number; disciplines: number };
  restoredCounts: { users: number; operations: number; disciplines: number };
  error?: string;
}> {
  const checkedAt = new Date().toISOString();
  const archiveName = path.basename(opts.archivePath);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medlectures-restore-verify-'));
  try {
    // List full archive first to verify gzip/tar stream integrity without exhausting small /tmp tmpfs with large PDFs
    const { stdout: listOut } = await execFileAsync('tar', ['-tzf', opts.archivePath], { maxBuffer: 16 * 1024 * 1024 });
    const entries = listOut.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const dataEntries = entries.filter(e =>
      /(^|\/)(server\/)?data\/(users|finance|database)\.json$/.test(e) ||
      /^(users|finance|database)\.json$/.test(e)
    );
    if (dataEntries.length > 0) {
      await execFileAsync('tar', ['-xzf', opts.archivePath, '-C', tmpDir, ...dataEntries]);
    } else {
      await execFileAsync('tar', ['-xzf', opts.archivePath, '-C', tmpDir]);
    }
    const readCount = (dir: string) => {
      const readArr = (file: string, key?: string) => {
        const p = path.join(dir, file);
        if (!fs.existsSync(p)) return 0;
        const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
        const arr = key ? parsed?.[key] : parsed;
        return Array.isArray(arr) ? arr.length : 0;
      };
      return {
        users: readArr('users.json'),
        operations: readArr('finance.json', 'operations'),
        disciplines: readArr('database.json')
      };
    };

    const liveCounts = readCount(opts.liveDataDir);
    const candidateDirs = [
      ...(dataEntries.length > 0 ? [path.join(tmpDir, path.dirname(dataEntries[0]))] : []),
      path.join(tmpDir, 'server', 'data'),
      path.join(tmpDir, path.basename(opts.liveDataDir)),
      path.join(tmpDir, 'data'),
      tmpDir
    ];
    const restoredDataDir = candidateDirs.find(d => fs.existsSync(path.join(d, 'users.json'))) || tmpDir;
    const restoredCounts = readCount(restoredDataDir);

    const ok =
      restoredCounts.users === liveCounts.users &&
      restoredCounts.operations === liveCounts.operations &&
      restoredCounts.disciplines === liveCounts.disciplines;

    return { ok, checkedAt, archiveName, liveCounts, restoredCounts };
  } catch (err: any) {
    return {
      ok: false,
      checkedAt,
      archiveName,
      liveCounts: { users: 0, operations: 0, disciplines: 0 },
      restoredCounts: { users: 0, operations: 0, disciplines: 0 },
      error: err?.message || 'Restore verification failed'
    };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

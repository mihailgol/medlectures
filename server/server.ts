import express, { Request, Response } from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { initialDisciplines, initialAccounts, paymentPlans } from '../src/data/initialData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'medadmin2026';

// Directories setup
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const DIST_DIR = path.join(__dirname, '..', 'dist');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Initialize database with initialDisciplines if not exists
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify(initialDisciplines, null, 2), 'utf-8');
}

// Initialize users database with initialAccounts if not exists
if (!fs.existsSync(USERS_FILE)) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(initialAccounts, null, 2), 'utf-8');
}

// Helper for atomic database reads and writes
function readDatabase(): any[] {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading database file, using fallback:', err);
    return initialDisciplines;
  }
}

function writeDatabase(data: any[]): boolean {
  try {
    const tempFile = `${DB_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempFile, DB_FILE);
    return true;
  } catch (err) {
    console.error('Error writing database:', err);
    return false;
  }
}

function readUsers(): any[] {
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading users file:', err);
    return initialAccounts;
  }
}

function writeUsers(data: any[]): boolean {
  try {
    const tempFile = `${USERS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempFile, USERS_FILE);
    return true;
  } catch (err) {
    console.error('Error writing users:', err);
    return false;
  }
}

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Multer storage for uploaded lectures & materials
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

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50 MB limit for medical PDF atlases
});

// Middlewares
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Static uploads serving
app.use('/uploads', express.static(UPLOADS_DIR));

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

// 2. Get all disciplines (central server database)
app.get('/api/disciplines', (_req: Request, res: Response) => {
  const db = readDatabase();
  res.json(db);
});

// 3. Save / Update disciplines (real-time save from Admin Panel)
app.post('/api/disciplines', (req: Request, res: Response) => {
  const disciplines = req.body;
  if (!Array.isArray(disciplines) || disciplines.length === 0) {
    res.status(400).json({ error: 'Invalid data format. Expected non-empty array of disciplines.' });
    return;
  }

  const success = writeDatabase(disciplines);
  if (success) {
    res.json({ success: true, count: disciplines.length, updatedAt: new Date().toISOString() });
  } else {
    res.status(500).json({ error: 'Failed to write to database on server.' });
  }
});

// 4. File upload endpoint (PDFs, DOCX, Images directly from admin UI)
app.post('/api/upload', upload.single('file'), (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded.' });
    return;
  }

  const fileUrl = `/uploads/${req.file.filename}`;
  const sizeMb = (req.file.size / (1024 * 1024)).toFixed(1) + ' МБ';

  res.json({
    success: true,
    url: fileUrl,
    name: req.file.originalname,
    format: path.extname(req.file.originalname).slice(1).toUpperCase() || 'PDF',
    size: sizeMb
  });
});

// 5. Admin Authentication & Verification
app.post('/api/admin/login', (req: Request, res: Response) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    const adminToken = `admin_tok_${crypto.randomBytes(16).toString('hex')}`;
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
  if (authHeader && authHeader.includes('admin_tok_')) {
    res.json({ valid: true });
  } else {
    res.status(401).json({ valid: false });
  }
});

// 6. User Authentication: Register
app.post('/api/auth/register', (req: Request, res: Response) => {
  const { email, password, name, university, faculty, course, group } = req.body;
  if (!email || !password || !name) {
    res.status(400).json({ error: 'Заполните обязательные поля: имя, email и пароль.' });
    return;
  }

  const users = readUsers();
  const existing = users.find(u => u.email && u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    res.status(409).json({ error: 'Пользователь с таким email уже зарегистрирован.' });
    return;
  }

  const token = `session_${crypto.randomBytes(24).toString('hex')}`;
  const newUser = {
    id: `usr_${Date.now()}`,
    email: email.trim().toLowerCase(),
    passwordHash: hashPassword(password),
    name: name.trim(),
    university: university || 'СЗГМУ им. И.И. Мечникова',
    faculty: faculty || 'Лечебное дело',
    course: Number(course) || 2,
    group: group || 'Группа 201',
    subscriptionTier: 'free',
    paymentHistory: [],
    unlockedLectures: [],
    viewedNotes: [],
    completedQuizzes: {},
    strictLocking: true,
    token,
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  writeUsers(users);

  // Return user without passwordHash
  const { passwordHash: _, ...safeUser } = newUser;
  res.json({ success: true, token, user: safeUser });
});

// 7. User Authentication: Login
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: 'Укажите email и пароль.' });
    return;
  }

  const users = readUsers();
  const user = users.find(u => u.email && u.email.toLowerCase() === email.trim().toLowerCase());
  
  if (!user) {
    res.status(401).json({ error: 'Пользователь с таким email не найден.' });
    return;
  }

  const incomingHash = hashPassword(password);
  // Match password hash or default demo passwords
  const passwordMatches = user.passwordHash ? user.passwordHash === incomingHash : password === '123456';

  if (!passwordMatches) {
    res.status(401).json({ error: 'Неверный пароль.' });
    return;
  }

  const token = `session_${crypto.randomBytes(24).toString('hex')}`;
  user.token = token;
  writeUsers(users);

  const { passwordHash: _, ...safeUser } = user;
  res.json({ success: true, token, user: safeUser });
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
  const user = users.find(u => u.token === token);

  if (!user) {
    res.status(401).json({ error: 'Сессия истекла или недействительна.' });
    return;
  }

  const { passwordHash: _, ...safeUser } = user;
  res.json({ success: true, user: safeUser });
});

// 9. User Sync: update progress on server
app.post('/api/auth/sync', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Не авторизован.' });
    return;
  }

  const token = authHeader.split(' ')[1];
  const { viewedNotes, completedQuizzes, unlockedLectures } = req.body;
  const users = readUsers();
  const userIndex = users.findIndex(u => u.token === token);

  if (userIndex === -1) {
    res.status(401).json({ error: 'Пользователь не найден.' });
    return;
  }

  if (Array.isArray(viewedNotes)) users[userIndex].viewedNotes = viewedNotes;
  if (completedQuizzes) users[userIndex].completedQuizzes = completedQuizzes;
  if (Array.isArray(unlockedLectures)) users[userIndex].unlockedLectures = unlockedLectures;

  writeUsers(users);
  const { passwordHash: _, ...safeUser } = users[userIndex];
  res.json({ success: true, user: safeUser });
});

// 10. Payment Intent Creation (YooKassa / Prodamus / SBP)
app.post('/api/payments/create', (req: Request, res: Response) => {
  const { planId, paymentMethod, email, userId } = req.body;
  const plan = paymentPlans.find(p => p.id === planId) || paymentPlans[0];
  const paymentId = `pay_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  // If live YooKassa credentials are in process.env, forward to YooKassa API:
  const yooShopId = process.env.YOOKASSA_SHOP_ID;
  const yooSecret = process.env.YOOKASSA_SECRET_KEY;

  if (yooShopId && yooSecret) {
    // Real YooKassa API Call
    fetch('https://api.yookassa.ru/v3/payments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotence-Key': paymentId,
        'Authorization': 'Basic ' + Buffer.from(`${yooShopId}:${yooSecret}`).toString('base64')
      },
      body: JSON.stringify({
        amount: { value: `${plan.price}.00`, currency: 'RUB' },
        capture: true,
        confirmation: {
          type: 'redirect',
          return_url: `${req.protocol}://${req.get('host')}/?payment_status=success`
        },
        description: `Оплата тарифа «${plan.title}» на MedLectures`,
        metadata: { userId, planId, email }
      })
    })
      .then(r => r.json())
      .then(yooData => {
        res.json({
          success: true,
          paymentId: yooData.id,
          confirmationUrl: yooData.confirmation?.confirmation_url || '/?payment_status=success'
        });
      })
      .catch(err => {
        console.error('YooKassa error, falling back to simulated checkout:', err);
        res.json({
          success: true,
          paymentId,
          amount: plan.price,
          confirmationUrl: `/?payment_status=success&payment_id=${paymentId}`
        });
      });
    return;
  }

  // Instant sandbox / checkout activation
  res.json({
    success: true,
    paymentId,
    amount: plan.price,
    confirmationUrl: `/?payment_status=success&payment_id=${paymentId}`
  });
});

// 11. Payment Webhook handler (YooKassa / Prodamus confirmation)
app.post('/api/payments/webhook', (req: Request, res: Response) => {
  const event = req.body;
  console.log('Payment webhook received:', event);

  // Extract payment details
  const metadata = event?.object?.metadata || event?.metadata || req.body;
  const userId = metadata.userId || metadata.user_id;
  const planId = metadata.planId || metadata.plan_id;

  if (userId) {
    const users = readUsers();
    const user = users.find(u => u.id === userId || u.email === metadata.email);
    if (user) {
      user.subscriptionTier = 'premium';
      const now = new Date();
      if (planId === 'semester') {
        now.setMonth(now.getMonth() + 6);
      } else if (planId === 'year') {
        now.setFullYear(now.getFullYear() + 1);
      } else {
        now.setFullYear(now.getFullYear() + 99); // lifetime
      }
      user.subscriptionExpiresAt = now.toISOString();

      if (!user.paymentHistory) user.paymentHistory = [];
      user.paymentHistory.push({
        id: `rec_${Date.now()}`,
        planId: planId || 'semester',
        planName: planId === 'year' ? 'Учебный год' : planId === 'lifetime' ? 'Вечный доступ' : 'Семестр',
        amount: metadata.amount || 890,
        currency: '₽',
        paidAt: new Date().toISOString(),
        paymentMethod: metadata.paymentMethod || 'СБП (QR-код)',
        receiptUrl: `/receipts/${Date.now()}.pdf`
      });

      writeUsers(users);
      console.log(`[MedLectures] Upgraded user ${user.email} (${user.id}) to PREMIUM via webhook.`);
    }
  }

  res.json({ received: true });
});

// Production: serve React frontend static assets if built
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((_req: Request, res: Response) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[MedLectures Backend] Server running on http://localhost:${PORT}`);
  console.log(`[MedLectures Backend] Database file: ${DB_FILE}`);
  console.log(`[MedLectures Backend] Users file: ${USERS_FILE}`);
  console.log(`[MedLectures Backend] Uploads directory: ${UPLOADS_DIR}`);
});

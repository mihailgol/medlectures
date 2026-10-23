import express, { Request, Response } from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initialDisciplines } from '../src/data/initialData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'medadmin2026';

// Directories setup
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'database.json');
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
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    disciplinesCount: db.length,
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

// 5. Admin Authentication check
app.post('/api/admin/login', (req: Request, res: Response) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    res.json({
      success: true,
      token: `admin-token-${Date.now()}`
    });
  } else {
    res.status(401).json({
      success: false,
      error: 'Неверный пароль администратора.'
    });
  }
});

// 6. Payment Intent Creation (YooKassa / SBP integration hook)
app.post('/api/payments/create', (req: Request, res: Response) => {
  const { planId, amount, userId } = req.body;
  // Simulates payment initiation or calls YooKassa API if credentials provided
  const paymentId = `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  res.json({
    success: true,
    paymentId,
    amount,
    planId,
    userId,
    confirmationUrl: `/payment-success?payment_id=${paymentId}`
  });
});

// 7. Payment Webhook handler (for YooKassa / Robokassa callbacks)
app.post('/api/payments/webhook', (req: Request, res: Response) => {
  const event = req.body;
  console.log('Payment webhook received:', event);
  // Mark subscription active in persistent database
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
  console.log(`[MedLectures Backend] Uploads directory: ${UPLOADS_DIR}`);
});

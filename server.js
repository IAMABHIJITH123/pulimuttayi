// server.js
const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const bodyParser = require('body-parser');
const cors = require('cors');

const DB_FILE = path.join(__dirname, 'db.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR);

// very small memory-based auth for demo (change for production)
const ADMIN_USERNAME = process.env.ADMIN_USER || 'achu';
const ADMIN_PASSWORD = process.env.ADMIN_PASS || 'achu';

// multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.random().toString(36).slice(2,8);
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, unique + ext);
  }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));
app.use(express.static(path.join(__dirname, '/')));

// Helper: read/write DB file
function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const defaultData = {
        appName: "പുളിമുട്ടായി",
        aboutText: "Loading description...",
        footerText: "made by abhijith",
        members: []
      };
      fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2));
      return defaultData;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    console.error('readDB error', e);
    return null;
  }
}
function writeDB(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    return true;
  } catch (e) {
    console.error('writeDB error', e);
    return false;
  }
}

// Simple login endpoint (demo only)
app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    // return a simple token (not secure — for demo only)
    const token = Buffer.from(`${username}:${Date.now()}`).toString('base64');
    return res.json({ ok: true, token });
  } else {
    return res.status(401).json({ ok: false, message: 'Invalid credentials' });
  }
});

// Get data
app.get('/api/data', (req, res) => {
  const data = readDB();
  if (!data) return res.status(500).json({ ok: false, message: 'Failed to read data' });
  res.json({ ok: true, data });
});

// Save data (expects full data object)
app.post('/api/data', (req, res) => {
  const payload = req.body;
  if (!payload || typeof payload !== 'object') return res.status(400).json({ ok: false, message: 'Bad payload' });

  const current = readDB() || {};
  const merged = { ...current, ...payload };
  if (!Array.isArray(merged.members)) merged.members = current.members || [];
  const ok = writeDB(merged);
  if (!ok) return res.status(500).json({ ok: false, message: 'Write failed' });
  res.json({ ok: true, data: merged });
});

// Upload endpoint - returns file URL
app.post('/api/upload', upload.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ ok: false, message: 'No file' });
  const url = `/uploads/${req.file.filename}`;
  res.json({ ok: true, url });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API: GET /api/data  POST /api/data  POST /api/upload`);
});

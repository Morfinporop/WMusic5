import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'data');
const uploadsDir = path.join(rootDir, 'uploads');
const audioDir = path.join(uploadsDir, 'audio');
const coverDir = path.join(uploadsDir, 'covers');
const dbPath = path.join(dataDir, 'db.json');
const distDir = path.join(rootDir, 'dist');

for (const dir of [dataDir, uploadsDir, audioDir, coverDir]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

if (!fs.existsSync(dbPath)) {
  fs.writeFileSync(dbPath, JSON.stringify({ sounds: [] }, null, 2), 'utf-8');
}

const app = express();
const upload = multer({
  limits: {
    fileSize: 100 * 1024 * 1024,
  },
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const isCover = file.fieldname === 'cover';
      cb(null, isCover ? coverDir : audioDir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || (file.fieldname === 'cover' ? '.jpg' : '.mp3');
      const name = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
      cb(null, name);
    },
  }),
});

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(uploadsDir));

function readDb() {
  try {
    const raw = fs.readFileSync(dbPath, 'utf-8');
    const data = JSON.parse(raw);
    if (!Array.isArray(data.sounds)) data.sounds = [];
    return data;
  } catch {
    return { sounds: [] };
  }
}

function writeDb(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf-8');
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, timestamp: Date.now() });
});

app.get('/api/sounds', (_req, res) => {
  const db = readDb();
  res.json(db.sounds);
});

app.post('/api/sounds', upload.fields([{ name: 'audio', maxCount: 1 }, { name: 'cover', maxCount: 1 }]), (req, res) => {
  const db = readDb();
  const files = req.files || {};
  const audioFile = files.audio?.[0];
  const coverFile = files.cover?.[0];
  const title = String(req.body.title || '').trim();
  const genre = String(req.body.genre || 'other').trim();
  const description = String(req.body.description || '').trim();
  const duration = Number(req.body.duration || 0) || 0;
  const urlInput = String(req.body.urlInput || '').trim();

  let parsedTags = [];
  try {
    const rawTags = JSON.parse(req.body.tags || '[]');
    if (Array.isArray(rawTags)) parsedTags = rawTags.map((x) => String(x).trim()).filter(Boolean).slice(0, 10);
  } catch {
    parsedTags = [];
  }

  if (!title) {
    res.status(400).json({ error: 'Title is required' });
    return;
  }

  if (!audioFile && !urlInput) {
    res.status(400).json({ error: 'Audio file or URL is required' });
    return;
  }

  const sound = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    title,
    duration,
    tags: parsedTags.length ? parsedTags : [genre],
    genre,
    uploadedAt: new Date().toISOString(),
    plays: 0,
    downloads: 0,
    likes: 0,
    url: audioFile ? `/uploads/audio/${audioFile.filename}` : urlInput,
    coverUrl: coverFile ? `/uploads/covers/${coverFile.filename}` : undefined,
    description,
    isMine: true,
  };

  db.sounds.unshift(sound);
  writeDb(db);
  res.status(201).json(sound);
});

app.delete('/api/sounds/:id', (req, res) => {
  const db = readDb();
  const id = req.params.id;
  const found = db.sounds.find((s) => s.id === id);
  if (!found) {
    res.status(404).json({ error: 'Not found' });
    return;
  }

  db.sounds = db.sounds.filter((s) => s.id !== id);
  writeDb(db);

  if (typeof found.url === 'string' && found.url.startsWith('/uploads/')) {
    const audioPath = path.join(rootDir, found.url.replace(/^\//, ''));
    if (fs.existsSync(audioPath)) fs.unlinkSync(audioPath);
  }
  if (typeof found.coverUrl === 'string' && found.coverUrl.startsWith('/uploads/')) {
    const coverPath = path.join(rootDir, found.coverUrl.replace(/^\//, ''));
    if (fs.existsSync(coverPath)) fs.unlinkSync(coverPath);
  }

  res.status(204).end();
});

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      next();
      return;
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const port = Number(process.env.PORT || 8080);
app.listen(port, () => {
  console.log(`WMusic server is running on :${port}`);
});
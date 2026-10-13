import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { processCompressionEndpoint } from './routes/compress';
import { getJobStatus } from './routes/status';
import { downloadDocument, downloadJobFile } from './routes/download';
import { cleanupExpiredJobs } from './lib/jobs/queue';

const app = express();
const port = 8080;

app.use(cors());
app.use(express.json());

const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storageDir = path.join(process.cwd(), 'storage');
if (!fs.existsSync(storageDir)) {
  fs.mkdirSync(storageDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});
const upload = multer({ storage: storage });

app.post('/api/compress', upload.single('file'), processCompressionEndpoint);
app.get('/api/compress/:jobId/status', getJobStatus);
app.get('/api/compress/:jobId/download', downloadJobFile);
app.get('/api/documents/:id/download', downloadDocument);

// Auto-cleanup for short-TTL files (auto-delete files older than 1 hour)
const ONE_HOUR_MS = 60 * 60 * 1000;
async function cleanOldFilesFromDir(dirPath: string) {
  try {
    if (!fs.existsSync(dirPath)) return;
    const files = await fs.promises.readdir(dirPath);
    const now = Date.now();
    for (const file of files) {
      const fullPath = path.join(dirPath, file);
      try {
        const stats = await fs.promises.stat(fullPath);
        if (now - stats.mtimeMs > ONE_HOUR_MS) {
          await fs.promises.unlink(fullPath);
          console.log(`[Auto-Expiry] Purged expired temporary file: ${file}`);
        }
      } catch (err) {
        // file might have already been removed
      }
    }
  } catch (error) {
    console.error(`[Auto-Expiry] Cleanup error for ${dirPath}:`, error);
  }
}

// Run cleanup every 15 minutes
setInterval(() => {
  cleanOldFilesFromDir(uploadDir);
  cleanOldFilesFromDir(storageDir);
  cleanupExpiredJobs(ONE_HOUR_MS);
}, 15 * 60 * 1000);

// Run an initial quick cleanup check on startup
cleanOldFilesFromDir(uploadDir);
cleanOldFilesFromDir(storageDir);

app.listen(port, () => {
  console.log(`Compression backend listening on port ${port}`);
});

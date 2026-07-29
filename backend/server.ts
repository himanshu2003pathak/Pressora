import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { processCompressionEndpoint } from './routes/compress';
import { getJobStatus } from './routes/status';
import { downloadDocument } from './routes/download';

const app = express();
const port = 8080;

app.use(cors());
app.use(express.json());

const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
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
app.get('/api/documents/:id/download', downloadDocument);

app.listen(port, () => {
  console.log(`Compression backend listening on port ${port}`);
});

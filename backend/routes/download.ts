import { Request, Response } from 'express';
import { prisma } from 'database';
import fs from 'fs';
import path from 'path';
import { getJob } from '../lib/jobs/queue';

export async function downloadDocument(req: Request, res: Response) {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ error: 'Missing document id' });
    }

    const document = await prisma.document.findUnique({
      where: { id },
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (!document.filePath || !fs.existsSync(document.filePath)) {
      return res.status(404).json({ error: 'File not found on server disk' });
    }

    if (req.query.preview === 'true') {
      res.setHeader('Content-Type', document.mimeType || 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="compressed_${document.filename}"`);
      return fs.createReadStream(document.filePath).pipe(res);
    }

    // Set the proper content disposition to prompt a file download
    res.download(document.filePath, `compressed_${document.filename}`);
  } catch (error) {
    console.error('Download API error:', error);
    res.status(500).json({ error: 'Failed to download document' });
  }
}

export async function downloadJobFile(req: Request, res: Response) {
  try {
    const { jobId } = req.params;

    if (!jobId) {
      return res.status(400).json({ error: 'Missing jobId' });
    }

    const job = getJob(jobId);
    let targetFilePath = job?.filePath;
    let filename = job?.filename || 'document.pdf';

    // If job not in memory, check storage dir
    if (!targetFilePath || !fs.existsSync(targetFilePath)) {
      const storageDir = path.join(process.cwd(), 'storage');
      if (fs.existsSync(storageDir)) {
        const files = await fs.promises.readdir(storageDir);
        const match = files.find(f => f.startsWith(`${jobId}-`));
        if (match) {
          targetFilePath = path.join(storageDir, match);
          filename = match.substring(jobId.length + 1);
        }
      }
    }

    if (!targetFilePath || !fs.existsSync(targetFilePath)) {
      return res.status(404).json({ error: 'File not found or expired' });
    }

    if (req.query.preview === 'true') {
      res.setHeader('Content-Type', job?.outputType || 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="compressed_${filename}"`);
      return fs.createReadStream(targetFilePath).pipe(res);
    }

    res.download(targetFilePath, `compressed_${filename}`);
  } catch (error) {
    console.error('Download job error:', error);
    res.status(500).json({ error: 'Failed to download compressed file' });
  }
}

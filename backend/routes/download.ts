import { Request, Response } from 'express';
import { prisma } from 'database';
import fs from 'fs';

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

    // Set the proper content disposition to prompt a file download
    res.download(document.filePath, `compressed_${document.filename}`);
  } catch (error) {
    console.error('Download API error:', error);
    res.status(500).json({ error: 'Failed to download document' });
  }
}

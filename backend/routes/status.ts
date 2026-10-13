import { Request, Response } from 'express';
import { getJob } from '../lib/jobs/queue';

export function getJobStatus(req: Request, res: Response) {
  const { jobId } = req.params;

  if (!jobId) {
    return res.status(400).json({ error: 'Missing jobId' });
  }

  const job = getJob(jobId);

  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  return res.json({
    status: job.status,
    progress: job.progress,
    iterations: job.iterations,
    originalSize: job.originalSize,
    achievedSize: job.achievedSize,
    fileBase64: job.fileBase64,
    downloadUrl: job.downloadUrl || `/api/compress/${job.id}/download`,
    error: job.error,
    metTarget: job.metTarget,
    message: job.message,
  });
}

export type JobStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface Job {
  id: string;
  status: JobStatus;
  progress: number; // 0 to 100
  iterations: number;
  originalSize: number;
  achievedSize?: number;
  fileBase64?: string;
  filePath?: string;
  filename?: string;
  downloadUrl?: string;
  outputType?: string;
  error?: string;
  createdAt: number;
  metTarget?: boolean;
  message?: string;
}

// In-memory job store (Note: In a production app, use Redis or a DB for persistence across serverless edge functions. For this local Node app, memory is fine).
const jobs = new Map<string, Job>();

export function createJob(id: string, originalSize: number): Job {
  const job: Job = {
    id,
    status: 'PENDING',
    progress: 0,
    iterations: 0,
    originalSize,
    createdAt: Date.now(),
  };
  jobs.set(id, job);
  return job;
}

export function getJob(id: string): Job | undefined {
  return jobs.get(id);
}

export function updateJob(id: string, updates: Partial<Job>) {
  const job = jobs.get(id);
  if (job) {
    Object.assign(job, updates);
  }
}

export function cleanupExpiredJobs(maxAgeMs: number = 3600000) {
  const now = Date.now();
  for (const [id, job] of jobs.entries()) {
    if (now - job.createdAt > maxAgeMs) {
      jobs.delete(id);
    }
  }
}

import { Queue } from 'bullmq';
import type { QueueJobData } from '@/types';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

function parseRedisUrl(url: string) {
  try {
    const parsed = new URL(url);
    return {
      host: parsed.hostname || 'localhost',
      port: parseInt(parsed.port) || 6379,
      password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
      username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
      tls: parsed.protocol === 'rediss:' ? { rejectUnauthorized: false } : undefined,
      // Required by BullMQ — ioredis's own retry limit conflicts with BullMQ job retries
      maxRetriesPerRequest: null,
    };
  } catch {
    return { host: 'localhost', port: 6379, maxRetriesPerRequest: null };
  }
}

export const redisConnection = parseRedisUrl(redisUrl);

export const QUEUE_NAME = 'content-generation';

type JobName = 'generate-content';

export const contentQueue = new Queue<QueueJobData, void, JobName>(QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

export async function addContentJob(data: QueueJobData) {
  return contentQueue.add('generate-content', data, {
    jobId: data.jobId,
  });
}

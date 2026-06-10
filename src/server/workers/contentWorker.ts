import 'dotenv/config';
import { Worker } from 'bullmq';
import { QUEUE_NAME, redisConnection } from '@/lib/queue';
import { processProject } from '@/lib/processor';
import type { QueueJobData } from '@/types';

type JobName = 'generate-content';

const worker = new Worker<QueueJobData, void, JobName>(
  QUEUE_NAME,
  (job) => processProject(job.data),
  {
    connection: redisConnection,
    concurrency: 3,
  }
);

worker.on('completed', (job) => console.log(`[Worker] Job ${job.id} completed`));
worker.on('failed', (job, err) => console.error(`[Worker] Job ${job?.id} failed: ${err.message}`));
worker.on('error', (err) => console.error(`[Worker] Error: ${err.message}`));

console.log(`[Worker] Started — queue: ${QUEUE_NAME} | concurrency: 3`);

process.on('SIGTERM', async () => { await worker.close(); process.exit(0); });
process.on('SIGINT',  async () => { await worker.close(); process.exit(0); });

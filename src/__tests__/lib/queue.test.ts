import { describe, it, expect, beforeEach, vi } from 'vitest';

// bullmq is already mocked globally via setup.ts

describe('QUEUE_NAME', () => {
  it('is "content-generation"', async () => {
    const { QUEUE_NAME } = await import('@/lib/queue');
    expect(QUEUE_NAME).toBe('content-generation');
  });
});

describe('redisConnection — parseRedisUrl', () => {
  beforeEach(() => vi.resetModules());

  it('parses a plain redis:// URL', async () => {
    process.env.REDIS_URL = 'redis://myhost:1234';
    const { redisConnection } = await import('@/lib/queue');
    expect(redisConnection.host).toBe('myhost');
    expect(redisConnection.port).toBe(1234);
    expect(redisConnection.tls).toBeUndefined();
    expect(redisConnection.password).toBeUndefined();
  });

  it('parses a rediss:// URL and sets TLS', async () => {
    process.env.REDIS_URL = 'rediss://myhost:6380';
    const { redisConnection } = await import('@/lib/queue');
    expect(redisConnection.host).toBe('myhost');
    expect(redisConnection.port).toBe(6380);
    expect(redisConnection.tls).toBeDefined();
  });

  it('decodes a URL-encoded password', async () => {
    process.env.REDIS_URL = 'rediss://:p%40ssword@myhost:6380';
    const { redisConnection } = await import('@/lib/queue');
    expect(redisConnection.password).toBe('p@ssword');
  });

  it('falls back to localhost:6379 for an invalid URL', async () => {
    process.env.REDIS_URL = 'not-a-valid-url';
    const { redisConnection } = await import('@/lib/queue');
    expect(redisConnection.host).toBe('localhost');
    expect(redisConnection.port).toBe(6379);
  });

  it('uses localhost:6379 when REDIS_URL is not set', async () => {
    delete process.env.REDIS_URL;
    const { redisConnection } = await import('@/lib/queue');
    expect(redisConnection.host).toBe('localhost');
    expect(redisConnection.port).toBe(6379);
  });

  it('always sets maxRetriesPerRequest to null (BullMQ requirement)', async () => {
    process.env.REDIS_URL = 'redis://localhost:6379';
    const { redisConnection } = await import('@/lib/queue');
    expect(redisConnection.maxRetriesPerRequest).toBeNull();
  });

});

describe('addContentJob', () => {
  it('adds a job with the provided jobId', async () => {
    vi.resetModules();
    process.env.REDIS_URL = 'redis://localhost:6379';
    const { addContentJob, contentQueue } = await import('@/lib/queue');
    const jobData = {
      projectId: 'proj-1',
      youtubeUrl: 'https://youtu.be/abc',
      userId: 'user-1',
      jobId: 'job-42',
    };
    await addContentJob(jobData);
    expect(vi.mocked(contentQueue.add)).toHaveBeenCalledWith(
      'generate-content',
      jobData,
      { jobId: 'job-42' },
    );
  });
});

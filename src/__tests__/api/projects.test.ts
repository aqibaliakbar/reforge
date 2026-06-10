import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeChain, makeSupabase, mockRequest, MOCK_USER } from './helpers';

// ── Module mocks ──────────────────────────────────────────────────────────────

const mockCreateClient = vi.hoisted(() => vi.fn());
const mockCreateServiceClient = vi.hoisted(() => vi.fn());
const mockAddContentJob = vi.hoisted(() => vi.fn());

vi.mock('@/lib/supabase/server', () => ({
  createClient: mockCreateClient,
  createServiceClient: mockCreateServiceClient,
}));

vi.mock('@/lib/queue', () => ({
  addContentJob: mockAddContentJob,
  contentQueue: { add: vi.fn() },
  QUEUE_NAME: 'content-generation',
}));

import { GET, POST } from '@/app/api/projects/route';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const MOCK_PROJECTS = [
  { id: 'proj-1', user_id: MOCK_USER.id, youtube_url: 'https://youtu.be/abc', status: 'completed', jobs: [] },
];
const MOCK_PROJECT = { id: 'proj-2', user_id: MOCK_USER.id, youtube_url: 'https://youtu.be/xyz', status: 'pending' };
const MOCK_JOB     = { id: 'job-1', project_id: 'proj-2', status: 'pending', progress: 0 };

// ── GET /api/projects ─────────────────────────────────────────────────────────

describe('GET /api/projects', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockAddContentJob.mockResolvedValue({});
  });

  it('returns 401 when not authenticated', async () => {
    const supabase = {
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: new Error('no auth') }) },
      from: vi.fn(),
    };
    mockCreateClient.mockResolvedValue(supabase);

    const res = await GET();
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe('Unauthorized');
  });

  it('returns 200 with projects list', async () => {
    const chain = makeChain({ data: MOCK_PROJECTS, error: null });
    mockCreateClient.mockResolvedValue(makeSupabase(chain));

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.projects).toEqual(MOCK_PROJECTS);
  });

  it('returns 500 when the DB query fails', async () => {
    const chain = makeChain({ data: null, error: { message: 'DB error' } });
    mockCreateClient.mockResolvedValue(makeSupabase(chain));

    const res = await GET();
    expect(res.status).toBe(500);
  });
});

// ── POST /api/projects ────────────────────────────────────────────────────────

describe('POST /api/projects', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockAddContentJob.mockResolvedValue({});
  });

  it('returns 401 when not authenticated', async () => {
    const supabase = {
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }) },
      from: vi.fn(),
    };
    mockCreateClient.mockResolvedValue(supabase);

    const req = mockRequest('http://localhost/api/projects', {
      method: 'POST',
      body: JSON.stringify({ youtube_url: 'https://youtu.be/dQw4w9WgXcQ' }),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(401);
  });

  it('returns 400 for a non-YouTube URL', async () => {
    const chain = makeChain({ data: null, error: null });
    mockCreateClient.mockResolvedValue(makeSupabase(chain));

    const req = mockRequest('http://localhost/api/projects', {
      method: 'POST',
      body: JSON.stringify({ youtube_url: 'https://vimeo.com/12345' }),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/YouTube/i);
  });

  it('returns 400 for a completely invalid URL', async () => {
    const chain = makeChain({ data: null, error: null });
    mockCreateClient.mockResolvedValue(makeSupabase(chain));

    const req = mockRequest('http://localhost/api/projects', {
      method: 'POST',
      body: JSON.stringify({ youtube_url: 'not-a-url' }),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(400);
  });

  it('returns 400 when youtube_url is missing', async () => {
    const chain = makeChain({ data: null, error: null });
    mockCreateClient.mockResolvedValue(makeSupabase(chain));

    const req = mockRequest('http://localhost/api/projects', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(400);
  });

  it('returns 201 and creates project + job on valid input', async () => {
    const authClient = makeSupabase(makeChain({ data: null, error: null }));
    // Service client: first insert → project, second insert → job
    const projectChain = makeChain({ data: MOCK_PROJECT, error: null });
    const jobChain     = makeChain({ data: MOCK_JOB, error: null });
    const serviceClient = {
      from: vi.fn()
        .mockReturnValueOnce(projectChain)
        .mockReturnValueOnce(jobChain),
    };

    mockCreateClient.mockResolvedValue(authClient);
    mockCreateServiceClient.mockResolvedValue(serviceClient);

    const req = mockRequest('http://localhost/api/projects', {
      method: 'POST',
      body: JSON.stringify({ youtube_url: 'https://youtu.be/dQw4w9WgXcQ' }),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.project).toEqual(MOCK_PROJECT);
    expect(body.job).toEqual(MOCK_JOB);
    expect(mockAddContentJob).toHaveBeenCalledOnce();
  });

  it('returns 500 when project creation fails', async () => {
    const authClient = makeSupabase(makeChain({ data: null, error: null }));
    const serviceClient = {
      from: vi.fn().mockReturnValue(makeChain({ data: null, error: { message: 'insert failed' } })),
    };

    mockCreateClient.mockResolvedValue(authClient);
    mockCreateServiceClient.mockResolvedValue(serviceClient);

    const req = mockRequest('http://localhost/api/projects', {
      method: 'POST',
      body: JSON.stringify({ youtube_url: 'https://youtu.be/dQw4w9WgXcQ' }),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(500);
    expect(mockAddContentJob).not.toHaveBeenCalled();
  });

  it('returns 500 when job creation fails', async () => {
    const authClient = makeSupabase(makeChain({ data: null, error: null }));
    const serviceClient = {
      from: vi.fn()
        .mockReturnValueOnce(makeChain({ data: MOCK_PROJECT, error: null }))
        .mockReturnValueOnce(makeChain({ data: null, error: { message: 'job insert failed' } })),
    };

    mockCreateClient.mockResolvedValue(authClient);
    mockCreateServiceClient.mockResolvedValue(serviceClient);

    const req = mockRequest('http://localhost/api/projects', {
      method: 'POST',
      body: JSON.stringify({ youtube_url: 'https://youtu.be/dQw4w9WgXcQ' }),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(500);
    expect(mockAddContentJob).not.toHaveBeenCalled();
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeChain, makeSupabase, mockRequest, MOCK_USER } from './helpers';

// ── Module mocks ──────────────────────────────────────────────────────────────

const mockCreateClient = vi.hoisted(() => vi.fn());

vi.mock('@/lib/supabase/server', () => ({
  createClient: mockCreateClient,
  createServiceClient: vi.fn(),
}));

vi.mock('@/lib/queue', () => ({
  addContentJob: vi.fn(),
  contentQueue: { add: vi.fn() },
  QUEUE_NAME: 'content-generation',
}));

import { GET, DELETE } from '@/app/api/projects/[id]/route';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const MOCK_PROJECT = {
  id: 'proj-1',
  user_id: MOCK_USER.id,
  youtube_url: 'https://youtu.be/abc',
  status: 'completed',
  jobs: [],
  generated_posts: [],
};

const params = Promise.resolve({ id: 'proj-1' });

// ── GET /api/projects/[id] ────────────────────────────────────────────────────

describe('GET /api/projects/[id]', () => {
  beforeEach(() => vi.resetAllMocks());

  it('returns 401 when not authenticated', async () => {
    const supabase = {
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }) },
      from: vi.fn(),
    };
    mockCreateClient.mockResolvedValue(supabase);

    const req = mockRequest('http://localhost/api/projects/proj-1');
    const res = await GET(req as never, { params });
    expect(res.status).toBe(401);
  });

  it('returns 200 with the project', async () => {
    const chain = makeChain({ data: MOCK_PROJECT, error: null });
    mockCreateClient.mockResolvedValue(makeSupabase(chain));

    const req = mockRequest('http://localhost/api/projects/proj-1');
    const res = await GET(req as never, { params });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.project).toEqual(MOCK_PROJECT);
  });

  it('returns 404 when the project is not found (or belongs to another user)', async () => {
    const chain = makeChain({ data: null, error: { message: 'No rows' } });
    mockCreateClient.mockResolvedValue(makeSupabase(chain));

    const req = mockRequest('http://localhost/api/projects/proj-1');
    const res = await GET(req as never, { params });
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toBe('Project not found');
  });
});

// ── DELETE /api/projects/[id] ─────────────────────────────────────────────────

describe('DELETE /api/projects/[id]', () => {
  beforeEach(() => vi.resetAllMocks());

  it('returns 401 when not authenticated', async () => {
    const supabase = {
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }) },
      from: vi.fn(),
    };
    mockCreateClient.mockResolvedValue(supabase);

    const req = mockRequest('http://localhost/api/projects/proj-1', { method: 'DELETE' });
    const res = await DELETE(req as never, { params });
    expect(res.status).toBe(401);
  });

  it('returns 200 with { success: true } on successful deletion', async () => {
    const chain = makeChain({ data: null, error: null });
    mockCreateClient.mockResolvedValue(makeSupabase(chain));

    const req = mockRequest('http://localhost/api/projects/proj-1', { method: 'DELETE' });
    const res = await DELETE(req as never, { params });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  it('returns 500 when the DB delete fails', async () => {
    const chain = makeChain({ data: null, error: { message: 'FK violation' } });
    mockCreateClient.mockResolvedValue(makeSupabase(chain));

    const req = mockRequest('http://localhost/api/projects/proj-1', { method: 'DELETE' });
    const res = await DELETE(req as never, { params });
    expect(res.status).toBe(500);
  });
});

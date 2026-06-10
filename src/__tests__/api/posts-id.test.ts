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

import { PATCH } from '@/app/api/posts/[id]/route';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const MOCK_POST = {
  id: 'post-1',
  type: 'educational',
  hook: 'Original hook',
  content: 'Original content',
  cta: 'Original CTA',
  score: 85,
  is_edited: false,
  projects: { user_id: MOCK_USER.id },
};

const UPDATED_POST = { ...MOCK_POST, hook: 'New hook', is_edited: true };

const params = Promise.resolve({ id: 'post-1' });

function patchRequest(body: Record<string, unknown>) {
  return mockRequest('http://localhost/api/posts/post-1', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

// ── PATCH /api/posts/[id] ─────────────────────────────────────────────────────

describe('PATCH /api/posts/[id]', () => {
  beforeEach(() => vi.resetAllMocks());

  it('returns 401 when not authenticated', async () => {
    const supabase = {
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }) },
      from: vi.fn(),
    };
    mockCreateClient.mockResolvedValue(supabase);

    const res = await PATCH(patchRequest({ hook: 'New hook' }) as never, { params });
    expect(res.status).toBe(401);
  });

  it('returns 400 when content exceeds 3000 characters', async () => {
    const chain = makeChain({ data: null, error: null });
    mockCreateClient.mockResolvedValue(makeSupabase(chain));

    const res = await PATCH(
      patchRequest({ content: 'x'.repeat(3001) }) as never,
      { params },
    );
    expect(res.status).toBe(400);
  });

  it('returns 400 when hook exceeds 200 characters', async () => {
    const chain = makeChain({ data: null, error: null });
    mockCreateClient.mockResolvedValue(makeSupabase(chain));

    const res = await PATCH(
      patchRequest({ hook: 'x'.repeat(201) }) as never,
      { params },
    );
    expect(res.status).toBe(400);
  });

  it('returns 400 when cta exceeds 200 characters', async () => {
    const chain = makeChain({ data: null, error: null });
    mockCreateClient.mockResolvedValue(makeSupabase(chain));

    const res = await PATCH(
      patchRequest({ cta: 'x'.repeat(201) }) as never,
      { params },
    );
    expect(res.status).toBe(400);
  });

  it('returns 404 when the post does not exist', async () => {
    const supabase = makeSupabase(makeChain({ data: null, error: { message: 'Not found' } }));
    mockCreateClient.mockResolvedValue(supabase);

    const res = await PATCH(patchRequest({ hook: 'New hook' }) as never, { params });
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toBe('Post not found');
  });

  it('returns 403 when the post belongs to a different user', async () => {
    const otherUserPost = { ...MOCK_POST, projects: { user_id: 'other-user-999' } };
    const chain = makeChain({ data: otherUserPost, error: null });
    // Second call (update) should never be reached
    const supabase = makeSupabase(chain);
    mockCreateClient.mockResolvedValue(supabase);

    const res = await PATCH(patchRequest({ hook: 'New hook' }) as never, { params });
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toBe('Unauthorized');
  });

  it('returns 200 with the updated post on success', async () => {
    // First from() call: fetch post  →  second from() call: update post
    const fetchChain  = makeChain({ data: MOCK_POST, error: null });
    const updateChain = makeChain({ data: UPDATED_POST, error: null });
    const supabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: MOCK_USER }, error: null }),
      },
      from: vi.fn()
        .mockReturnValueOnce(fetchChain)
        .mockReturnValueOnce(updateChain),
    };
    mockCreateClient.mockResolvedValue(supabase);

    const res = await PATCH(patchRequest({ hook: 'New hook' }) as never, { params });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.post).toEqual(UPDATED_POST);
  });

  it('sets is_edited to true in the update payload', async () => {
    const fetchChain  = makeChain({ data: MOCK_POST, error: null });
    const updateChain = makeChain({ data: UPDATED_POST, error: null });
    const supabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: MOCK_USER }, error: null }),
      },
      from: vi.fn()
        .mockReturnValueOnce(fetchChain)
        .mockReturnValueOnce(updateChain),
    };
    mockCreateClient.mockResolvedValue(supabase);

    await PATCH(patchRequest({ hook: 'New hook' }) as never, { params });

    // The update chain's .update() should have been called with is_edited: true
    expect(updateChain.update).toHaveBeenCalledWith(
      expect.objectContaining({ is_edited: true }),
    );
  });

  it('returns 500 when the DB update fails', async () => {
    const fetchChain  = makeChain({ data: MOCK_POST, error: null });
    const updateChain = makeChain({ data: null, error: { message: 'update failed' } });
    const supabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: MOCK_USER }, error: null }),
      },
      from: vi.fn()
        .mockReturnValueOnce(fetchChain)
        .mockReturnValueOnce(updateChain),
    };
    mockCreateClient.mockResolvedValue(supabase);

    const res = await PATCH(patchRequest({ hook: 'New hook' }) as never, { params });
    expect(res.status).toBe(500);
  });
});

import { vi } from 'vitest';

type DbResult<T> = { data: T; error: { message: string } | null };

/**
 * Returns a Supabase-like query builder that is both chainable and awaitable.
 * Chained methods (select, insert, update, delete, eq, order …) return `this`.
 * `.single()` and a direct `await` both resolve to `resolved`.
 */
export function makeChain<T>(resolved: DbResult<T>) {
  const p = Promise.resolve(resolved);
  const chain = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq:     vi.fn().mockReturnThis(),
    order:  vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue(resolved),
    // Make the chain itself awaitable (for chains that don't end in .single())
    then: p.then.bind(p),
    catch: p.catch.bind(p),
    finally: p.finally.bind(p),
  };
  // Re-point each chainable method to return the same chain object
  for (const key of ['select', 'insert', 'update', 'delete', 'eq', 'order']) {
    (chain as Record<string, unknown>)[key] = vi.fn().mockReturnValue(chain);
  }
  return chain;
}

export const MOCK_USER = { id: 'user-123', email: 'test@example.com' };

/** Creates a minimal Supabase mock whose .from() always returns `chain`. */
export function makeSupabase(chain: ReturnType<typeof makeChain>) {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: MOCK_USER }, error: null }),
    },
    from: vi.fn().mockReturnValue(chain),
  };
}

/** Creates a NextRequest-compatible Request with optional JSON body. */
export function mockRequest(url: string, init?: RequestInit): Request {
  return new Request(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
}

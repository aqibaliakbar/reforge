import { describe, it, expect, vi, beforeEach } from 'vitest';

// vi.hoisted lets us reference the mock fn inside the vi.mock factory
const mockCreate = vi.hoisted(() => vi.fn());

vi.mock('groq-sdk', () => ({
  default: vi.fn(() => ({
    chat: { completions: { create: mockCreate } },
  })),
}));

import { generateLinkedInPosts, extractVideoTitle } from '@/lib/ai';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const FIVE_VALID_POSTS = [
  { type: 'educational', hook: 'Hook 1', content: 'Content 1', cta: 'CTA 1', score: 85 },
  { type: 'story',       hook: 'Hook 2', content: 'Content 2', cta: 'CTA 2', score: 75 },
  { type: 'contrarian',  hook: 'Hook 3', content: 'Content 3', cta: 'CTA 3', score: 70 },
  { type: 'listicle',    hook: 'Hook 4', content: 'Content 4', cta: 'CTA 4', score: 80 },
  { type: 'personal',    hook: 'Hook 5', content: 'Content 5', cta: 'CTA 5', score: 90 },
];

function mockResponse(content: string) {
  mockCreate.mockResolvedValueOnce({ choices: [{ message: { content } }] });
}

// ── generateLinkedInPosts ─────────────────────────────────────────────────────

describe('generateLinkedInPosts', () => {
  beforeEach(() => mockCreate.mockReset());

  it('returns exactly 5 posts on a valid JSON response', async () => {
    mockResponse(JSON.stringify(FIVE_VALID_POSTS));
    const posts = await generateLinkedInPosts('transcript text');
    expect(posts).toHaveLength(5);
    expect(posts[0].type).toBe('educational');
    expect(posts[4].type).toBe('personal');
  });

  it('clamps score above 100 down to 100', async () => {
    const posts = FIVE_VALID_POSTS.map((p, i) => ({ ...p, score: i === 0 ? 150 : p.score }));
    mockResponse(JSON.stringify(posts));
    const result = await generateLinkedInPosts('text');
    expect(result[0].score).toBe(100);
  });

  it('clamps score below 0 up to 0', async () => {
    const posts = FIVE_VALID_POSTS.map((p, i) => ({ ...p, score: i === 1 ? -5 : p.score }));
    mockResponse(JSON.stringify(posts));
    const result = await generateLinkedInPosts('text');
    expect(result[1].score).toBe(0);
  });

  it('defaults a missing score to 70', async () => {
    const posts = FIVE_VALID_POSTS.map(({ score: _s, ...p }) => p);
    mockResponse(JSON.stringify(posts));
    const result = await generateLinkedInPosts('text');
    result.forEach((p) => expect(p.score).toBe(70));
  });

  it('replaces an invalid post type with "educational"', async () => {
    const posts = FIVE_VALID_POSTS.map((p, i) =>
      i === 2 ? { ...p, type: 'unknown_type' } : p,
    );
    mockResponse(JSON.stringify(posts));
    const result = await generateLinkedInPosts('text');
    expect(result[2].type).toBe('educational');
  });

  it('throws when fewer than 5 posts are returned', async () => {
    mockResponse(JSON.stringify(FIVE_VALID_POSTS.slice(0, 3)));
    await expect(generateLinkedInPosts('text')).rejects.toThrow('AI returned unexpected post format');
  });

  it('throws when more than 5 posts are returned', async () => {
    mockResponse(JSON.stringify([...FIVE_VALID_POSTS, ...FIVE_VALID_POSTS]));
    await expect(generateLinkedInPosts('text')).rejects.toThrow('AI returned unexpected post format');
  });

  it('throws when the response is not an array', async () => {
    mockResponse(JSON.stringify({ error: 'oops' }));
    await expect(generateLinkedInPosts('text')).rejects.toThrow('AI returned unexpected post format');
  });

  it('strips a markdown ```json code block wrapper', async () => {
    mockResponse('```json\n' + JSON.stringify(FIVE_VALID_POSTS) + '\n```');
    const posts = await generateLinkedInPosts('text');
    expect(posts).toHaveLength(5);
  });

  it('strips a plain ``` code block wrapper', async () => {
    mockResponse('```\n' + JSON.stringify(FIVE_VALID_POSTS) + '\n```');
    const posts = await generateLinkedInPosts('text');
    expect(posts).toHaveLength(5);
  });

  it('handles JSON with literal newlines inside string values (invalid JSON the LLM emits)', async () => {
    // Use content that actually has \n so JSON.stringify emits \\n, then replace with literal
    const posts = FIVE_VALID_POSTS.map((p, i) =>
      i === 0 ? { ...p, content: 'Line 1\nLine 2\nLine 3' } : p,
    );
    const badJson = JSON.stringify(posts).replace(/\\n/g, '\n');
    // Confirm it's actually invalid JSON before sanitizeJSON is given a chance to fix it
    expect(() => JSON.parse(badJson)).toThrow();
    mockResponse(badJson);
    const result = await generateLinkedInPosts('text');
    expect(result).toHaveLength(5);
  });

  it('handles JSON with literal tabs inside string values', async () => {
    const withTab = FIVE_VALID_POSTS.map((p, i) =>
      i === 0 ? { ...p, content: 'col1\tcol2' } : p,
    );
    // JSON.stringify produces \\t; replace with literal tab to simulate bad LLM output
    const badJson = JSON.stringify(withTab).replace(/\\t/g, '\t');
    mockResponse(badJson);
    const posts = await generateLinkedInPosts('text');
    expect(posts).toHaveLength(5);
  });

  it('preserves already-escaped sequences inside strings', async () => {
    const posts = FIVE_VALID_POSTS.map((p, i) =>
      i === 0 ? { ...p, hook: 'before\\nafter' } : p,
    );
    mockResponse(JSON.stringify(posts));
    const result = await generateLinkedInPosts('text');
    expect(result[0].hook).toBe('before\\nafter');
  });
});

// ── extractVideoTitle ─────────────────────────────────────────────────────────

describe('extractVideoTitle', () => {
  beforeEach(() => mockCreate.mockReset());

  it('returns a trimmed title', async () => {
    mockResponse('  My Video Title  ');
    expect(await extractVideoTitle('transcript')).toBe('My Video Title');
  });

  it('truncates titles longer than 100 characters', async () => {
    mockResponse('A'.repeat(150));
    const title = await extractVideoTitle('transcript');
    expect(title.length).toBe(100);
  });

  it('returns "Untitled Video" when the model returns null content', async () => {
    mockCreate.mockResolvedValueOnce({ choices: [{ message: { content: null } }] });
    expect(await extractVideoTitle('transcript')).toBe('Untitled Video');
  });

  it('only passes the first 500 chars of the transcript to the model', async () => {
    mockResponse('Title');
    await extractVideoTitle('x'.repeat(1000));
    const callArg = mockCreate.mock.calls[0][0] as { messages: Array<{ content: string }> };
    const prompt = callArg.messages[0].content;
    expect(prompt).toContain('x'.repeat(500));
    expect(prompt).not.toContain('x'.repeat(501));
  });
});

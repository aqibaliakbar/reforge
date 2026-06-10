import { describe, it, expect, vi, beforeEach } from 'vitest';

// ── Module mocks ──────────────────────────────────────────────────────────────

// ws is passed into the Supabase realtime config; mock it so Node doesn't complain
vi.mock('ws', () => ({ default: {} }));

// Mock supabase-js directly — processor creates its own service client internally
const mockEq     = vi.hoisted(() => vi.fn());
const mockUpdate = vi.hoisted(() => vi.fn());
const mockInsert = vi.hoisted(() => vi.fn());
const mockFrom   = vi.hoisted(() => vi.fn());

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({ from: mockFrom })),
}));

vi.mock('@/lib/transcript', () => ({
  fetchTranscript: vi.fn(),
  cleanTranscript:  vi.fn((raw: string) => raw), // pass-through by default
}));

vi.mock('@/lib/ai', () => ({
  generateLinkedInPosts: vi.fn(),
  extractVideoTitle:     vi.fn(),
}));

import { processProject } from '@/lib/processor';
import { fetchTranscript, cleanTranscript } from '@/lib/transcript';
import { generateLinkedInPosts, extractVideoTitle } from '@/lib/ai';
import type { AIGeneratedPost } from '@/types';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const JOB_DATA = {
  projectId: 'proj-1',
  youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
  userId:     'user-1',
  jobId:      'job-1',
};

const MOCK_POSTS: AIGeneratedPost[] = [
  { type: 'educational', hook: 'H1', content: 'C1', cta: 'CTA1', score: 85 },
  { type: 'story',       hook: 'H2', content: 'C2', cta: 'CTA2', score: 75 },
  { type: 'contrarian',  hook: 'H3', content: 'C3', cta: 'CTA3', score: 70 },
  { type: 'listicle',    hook: 'H4', content: 'C4', cta: 'CTA4', score: 80 },
  { type: 'personal',    hook: 'H5', content: 'C5', cta: 'CTA5', score: 90 },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function setupHappyPath() {
  vi.mocked(fetchTranscript).mockResolvedValue('raw transcript');
  vi.mocked(cleanTranscript).mockReturnValue('cleaned transcript');
  vi.mocked(extractVideoTitle).mockResolvedValue('My Video Title');
  vi.mocked(generateLinkedInPosts).mockResolvedValue(MOCK_POSTS);

  mockEq.mockResolvedValue({ error: null });
  mockUpdate.mockReturnValue({ eq: mockEq });
  mockInsert.mockResolvedValue({ error: null });
  mockFrom.mockImplementation((table: string) =>
    table === 'generated_posts' ? { insert: mockInsert } : { update: mockUpdate },
  );
}

// ── Happy path ────────────────────────────────────────────────────────────────

describe('processProject — happy path', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupHappyPath();
  });

  it('completes without throwing', async () => {
    await expect(processProject(JOB_DATA)).resolves.toBeUndefined();
  });

  it('fetches the transcript with the YouTube URL', async () => {
    await processProject(JOB_DATA);
    expect(fetchTranscript).toHaveBeenCalledWith(JOB_DATA.youtubeUrl);
  });

  it('cleans the raw transcript', async () => {
    await processProject(JOB_DATA);
    expect(cleanTranscript).toHaveBeenCalledWith('raw transcript');
  });

  it('extracts the video title from the cleaned transcript', async () => {
    await processProject(JOB_DATA);
    expect(extractVideoTitle).toHaveBeenCalledWith('cleaned transcript');
  });

  it('generates posts from the cleaned transcript', async () => {
    await processProject(JOB_DATA);
    expect(generateLinkedInPosts).toHaveBeenCalledWith('cleaned transcript');
  });

  it('inserts all 5 posts into generated_posts', async () => {
    await processProject(JOB_DATA);
    expect(mockInsert).toHaveBeenCalledOnce();
    const insertedRows = mockInsert.mock.calls[0][0] as typeof MOCK_POSTS;
    expect(insertedRows).toHaveLength(5);
  });

  it('maps post fields correctly (project_id, type, hook, content, cta, score)', async () => {
    await processProject(JOB_DATA);
    const rows = mockInsert.mock.calls[0][0] as Array<Record<string, unknown>>;
    expect(rows[0]).toEqual({
      project_id: 'proj-1',
      type:    'educational',
      hook:    'H1',
      content: 'C1',
      cta:     'CTA1',
      score:   85,
    });
  });

  it('marks the job as completed with progress 100', async () => {
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'completed', progress: 100 }),
    );
  });

  it('marks the project as completed', async () => {
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'completed' }),
    );
  });

  it('sets the extracted title on the project during processing', async () => {
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'processing', title: 'My Video Title' }),
    );
  });
});

// ── Progress tracking ─────────────────────────────────────────────────────────

describe('processProject — progress tracking', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupHappyPath();
  });

  it('emits progress at 10% (transcript extraction)', async () => {
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ progress: 10 }),
    );
  });

  it('emits progress at 30% (transcript cleaning)', async () => {
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ progress: 30 }),
    );
  });

  it('emits progress at 45% (content analysis)', async () => {
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ progress: 45 }),
    );
  });

  it('emits progress at 60% (AI generation)', async () => {
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ progress: 60 }),
    );
  });

  it('emits progress at 85% (saving posts)', async () => {
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ progress: 85 }),
    );
  });

  it('emits all 5 progress steps (10 → 30 → 45 → 60 → 85) before completion', async () => {
    await processProject(JOB_DATA);
    const progressValues = (mockUpdate.mock.calls as Array<[Record<string, unknown>]>)
      .map(([arg]) => arg.progress)
      .filter((p) => p !== undefined && p !== 100);
    expect(progressValues).toEqual([10, 30, 45, 60, 85]);
  });
});

// ── Error handling ────────────────────────────────────────────────────────────

describe('processProject — error handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupHappyPath();
  });

  it('marks the job as failed when fetchTranscript throws', async () => {
    vi.mocked(fetchTranscript).mockRejectedValue(new Error('No transcript available'));
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'failed', error_message: 'No transcript available' }),
    );
  });

  it('marks the project as failed when fetchTranscript throws', async () => {
    vi.mocked(fetchTranscript).mockRejectedValue(new Error('No transcript available'));
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'failed' }),
    );
  });

  it('marks the job as failed when generateLinkedInPosts throws', async () => {
    vi.mocked(generateLinkedInPosts).mockRejectedValue(new Error('AI returned unexpected post format'));
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'failed',
        error_message: 'AI returned unexpected post format',
      }),
    );
  });

  it('marks the job as failed when the DB insert returns an error', async () => {
    mockInsert.mockResolvedValue({ error: { message: 'unique constraint violated' } });
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'failed',
        error_message: 'unique constraint violated',
      }),
    );
  });

  it('does not throw — errors are swallowed and written to DB', async () => {
    vi.mocked(fetchTranscript).mockRejectedValue(new Error('network timeout'));
    await expect(processProject(JOB_DATA)).resolves.toBeUndefined();
  });

  it('uses "Unknown error" message for non-Error throws', async () => {
    vi.mocked(fetchTranscript).mockRejectedValue('a plain string error');
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ error_message: 'Unknown error' }),
    );
  });

  it('sets current_step to "Failed" when an error occurs', async () => {
    vi.mocked(fetchTranscript).mockRejectedValue(new Error('oops'));
    await processProject(JOB_DATA);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ current_step: 'Failed' }),
    );
  });

  it('does not insert posts when transcript fetch fails', async () => {
    vi.mocked(fetchTranscript).mockRejectedValue(new Error('oops'));
    await processProject(JOB_DATA);
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('does not insert posts when AI generation fails', async () => {
    vi.mocked(generateLinkedInPosts).mockRejectedValue(new Error('oops'));
    await processProject(JOB_DATA);
    expect(mockInsert).not.toHaveBeenCalled();
  });
});

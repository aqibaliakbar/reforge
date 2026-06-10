import { describe, it, expect, vi, beforeEach } from 'vitest';
import { extractVideoId, cleanTranscript, fetchTranscript } from '@/lib/transcript';

vi.mock('youtube-transcript', () => ({
  YoutubeTranscript: {
    fetchTranscript: vi.fn(),
  },
}));

// ── extractVideoId ────────────────────────────────────────────────────────────

describe('extractVideoId', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtube.com/watch?v=abc_def-123', 'abc_def-123'],  // exactly 11 chars
  ])('extracts ID from %s', (url, expected) => {
    expect(extractVideoId(url)).toBe(expected);
  });

  it.each([
    'https://vimeo.com/12345',
    'https://www.youtube.com/channel/UCxxx',
    'https://youtube.com/',
    'not-a-url',
    '',
  ])('returns null for %s', (url) => {
    expect(extractVideoId(url)).toBeNull();
  });

  it('returns null for a URL with an ID shorter than 11 chars', () => {
    expect(extractVideoId('https://youtu.be/short')).toBeNull();
  });
});

// ── cleanTranscript ───────────────────────────────────────────────────────────

describe('cleanTranscript', () => {
  it('removes bracket annotations', () => {
    const result = cleanTranscript('[Music] Hello [Applause] world [Laughter]');
    expect(result).not.toMatch(/\[.*?\]/);
    expect(result).toContain('Hello');
    expect(result).toContain('world');
  });

  it('collapses multiple spaces into one', () => {
    expect(cleanTranscript('Hello   world   test')).toBe('Hello world test');
  });

  it('ensures a space after sentence-ending punctuation', () => {
    expect(cleanTranscript('Hello.World')).toBe('Hello. World');
    expect(cleanTranscript('Yes!No')).toBe('Yes! No');
    expect(cleanTranscript('Really?Yes')).toBe('Really? Yes');
  });

  it('caps the output at 12 000 characters', () => {
    const long = 'a'.repeat(15_000);
    expect(cleanTranscript(long).length).toBe(12_000);
  });

  it('trims leading and trailing whitespace', () => {
    expect(cleanTranscript('  hello world  ')).toBe('hello world');
  });

  it('handles an empty string', () => {
    expect(cleanTranscript('')).toBe('');
  });
});

// ── fetchTranscript ───────────────────────────────────────────────────────────

describe('fetchTranscript', () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const { YoutubeTranscript } = await import('youtube-transcript');
    mockFetch = vi.mocked(YoutubeTranscript.fetchTranscript);
    mockFetch.mockReset();
  });

  it('throws on an invalid YouTube URL', async () => {
    await expect(fetchTranscript('https://vimeo.com/123')).rejects.toThrow('Invalid YouTube URL');
  });

  it('throws when the transcript is empty', async () => {
    mockFetch.mockResolvedValueOnce([]);
    await expect(fetchTranscript('https://youtu.be/dQw4w9WgXcQ')).rejects.toThrow(
      'No transcript available',
    );
  });

  it('throws when the transcript API returns null/undefined', async () => {
    mockFetch.mockResolvedValueOnce(null as unknown as []);
    await expect(fetchTranscript('https://youtu.be/dQw4w9WgXcQ')).rejects.toThrow(
      'No transcript available',
    );
  });

  it('joins transcript items with spaces', async () => {
    mockFetch.mockResolvedValueOnce([
      { text: 'Hello', duration: 1, offset: 0 },
      { text: 'world', duration: 1, offset: 1 },
    ]);
    const result = await fetchTranscript('https://youtu.be/dQw4w9WgXcQ');
    expect(result).toBe('Hello world');
  });

  it('calls the YouTube API with the extracted video ID', async () => {
    mockFetch.mockResolvedValueOnce([{ text: 'Hi', duration: 1, offset: 0 }]);
    await fetchTranscript('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(mockFetch).toHaveBeenCalledWith('dQw4w9WgXcQ');
  });
});

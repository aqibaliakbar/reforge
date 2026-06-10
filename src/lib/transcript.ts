import { YoutubeTranscript } from 'youtube-transcript';

export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export async function fetchTranscript(youtubeUrl: string): Promise<string> {
  const videoId = extractVideoId(youtubeUrl);
  if (!videoId) throw new Error('Invalid YouTube URL');

  const transcriptItems = await YoutubeTranscript.fetchTranscript(videoId);

  if (!transcriptItems || transcriptItems.length === 0) {
    throw new Error('No transcript available for this video');
  }

  return transcriptItems.map((item) => item.text).join(' ');
}

export function cleanTranscript(raw: string): string {
  return raw
    .replace(/\[.*?\]/g, '')          // remove [Music], [Applause] etc
    .replace(/\s+/g, ' ')             // normalize whitespace
    .replace(/([.!?])\s*/g, '$1 ')    // ensure space after punctuation
    .trim()
    .slice(0, 12000);                  // cap at ~12k chars to fit AI context
}

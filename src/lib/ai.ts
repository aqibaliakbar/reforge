
import Groq from 'groq-sdk';
import type { AIGeneratedPost, PostType } from '@/types';

const VALID_TYPES: PostType[] = ['educational', 'story', 'contrarian', 'listicle', 'personal'];

const POST_PROMPT = (transcript: string) => `
You are a senior LinkedIn content strategist. Based on the YouTube transcript below, write 5 distinct LinkedIn posts that perform well on the platform.

LinkedIn context you must respect:
- The feed shows only the first ~210 characters before a "see more" break — the hook IS the entire first impression
- Posts with more than 3 hashtags are penalised by the algorithm — use zero hashtags
- Native, conversational writing outperforms polished corporate copy
- One non-obvious insight beats five obvious summaries every time
- No emojis — they undermine credibility in professional, insight-driven content

Create exactly one post per format:
1. educational — Opens with a precise number or counterintuitive fact. Teaches one specific, non-obvious insight from the content.
2. story — Starts in the middle of a real moment (not "I want to tell you a story"). Has tension, a turning point, and a resolution.
3. contrarian — Names a belief most professionals in this space hold, then dismantles it with evidence from the transcript.
4. listicle — "N things about [topic]" where every numbered item is a complete, standalone insight — not a vague one-liner.
5. personal — First-person, vulnerable or strongly opinionated. Says something most people think but won't say out loud.

Rules for every post:
- Hook: one complete sentence, under 12 words, works without any context
- Content: 180–300 words, single-topic, line break every 2–3 sentences
- CTA: a specific question or direct action — never "follow me for more" or "like if you agree"
- No emojis anywhere
- No hashtags anywhere

TRANSCRIPT:
${transcript}

Respond with a JSON array of exactly 5 objects (no markdown, no code blocks):
[
  {
    "type": "educational",
    "hook": "Opening line — max 12 words, self-contained sentence",
    "content": "Full post body — 180-300 words, line breaks every 2-3 sentences",
    "cta": "Specific question or action — max 20 words",
    "score": 85
  }
]

Score 1–100 based on predicted LinkedIn engagement. Types must be exactly: educational, story, contrarian, listicle, personal.
`.trim();

const TITLE_PROMPT = (excerpt: string) =>
  `Based on this transcript excerpt, suggest a short descriptive title (max 8 words) for the video. Reply with only the title, no quotes:\n\n${excerpt}`;

// LLMs sometimes emit literal newlines/tabs inside JSON string values, which is invalid. This walks the raw text and escapes control chars only while inside a JSON string, leaving structural whitespace untouched.
function sanitizeJSON(raw: string): string {
  const text = raw.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');

  let result = '';
  let inString = false;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];

    if (ch === '\\' && inString) {
      result += ch + (text[++i] ?? '');
      i++;
      continue;
    }

    if (ch === '"') {
      inString = !inString;
      result += ch;
      i++;
      continue;
    }

    if (inString) {
      const code = ch.charCodeAt(0);
      if (ch === '\n')      { result += '\\n'; }
      else if (ch === '\r') { result += '\\r'; }
      else if (ch === '\t') { result += '\\t'; }
      else if (code < 32)   { /* drop other control chars */ }
      else                  { result += ch; }
    } else {
      result += ch;
    }

    i++;
  }

  return result;
}

function getGroq() {
  return new Groq({ apiKey: process.env.GROQ_API_KEY });
}

function normalise(posts: AIGeneratedPost[]): AIGeneratedPost[] {
  if (!Array.isArray(posts) || posts.length !== 5) {
    throw new Error('AI returned unexpected post format');
  }
  return posts.map((p) => ({
    ...p,
    type: VALID_TYPES.includes(p.type) ? p.type : VALID_TYPES[0],
    score: Math.min(100, Math.max(0, p.score || 70)),
  }));
}

export async function generateLinkedInPosts(transcript: string): Promise<AIGeneratedPost[]> {
  const groq = getGroq();

  const response = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      { role: 'system', content: 'You are an expert LinkedIn content creator. Respond only with valid JSON — no markdown, no code blocks.' },
      { role: 'user', content: POST_PROMPT(transcript) },
    ],
    temperature: 0.8,
    max_tokens: 4000,
  });

  const text = response.choices[0].message.content ?? '';
  return normalise(JSON.parse(sanitizeJSON(text)));
}

export async function extractVideoTitle(transcript: string): Promise<string> {
  const groq = getGroq();

  const response = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [{ role: 'user', content: TITLE_PROMPT(transcript.slice(0, 500)) }],
    max_tokens: 30,
  });

  return response.choices[0].message.content?.trim().slice(0, 100) ?? 'Untitled Video';
}

import { createClient } from '@supabase/supabase-js';
import ws from 'ws';
import { fetchTranscript, cleanTranscript } from '@/lib/transcript';
import { generateLinkedInPosts, extractVideoTitle } from '@/lib/ai';
import type { QueueJobData } from '@/types';

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { autoRefreshToken: false, persistSession: false },
      realtime: { transport: ws as unknown as typeof WebSocket },
    }
  );
}

async function setProgress(jobId: string, progress: number, step: string) {
  const db = getServiceClient();
  await db
    .from('jobs')
    .update({ progress, current_step: step, status: 'processing' })
    .eq('id', jobId);
}

async function setProjectStatus(projectId: string, status: string, title?: string) {
  const db = getServiceClient();
  const update: Record<string, string> = { status };
  if (title) update.title = title;
  await db.from('projects').update(update).eq('id', projectId);
}

export async function processProject(data: QueueJobData) {
  const { projectId, youtubeUrl, jobId } = data;
  const db = getServiceClient();

  try {
    await setProgress(jobId, 10, 'Extracting YouTube transcript...');
    const rawTranscript = await fetchTranscript(youtubeUrl);

    await setProgress(jobId, 30, 'Cleaning and processing transcript...');
    const cleanedTranscript = cleanTranscript(rawTranscript);

    await setProgress(jobId, 45, 'Analyzing content...');
    const title = await extractVideoTitle(cleanedTranscript);
    await setProjectStatus(projectId, 'processing', title);

    await setProgress(jobId, 60, 'Generating LinkedIn posts with AI...');
    const posts = await generateLinkedInPosts(cleanedTranscript);

    await setProgress(jobId, 85, 'Saving generated posts...');
    const { error } = await db.from('generated_posts').insert(
      posts.map((p) => ({
        project_id: projectId,
        type: p.type,
        content: p.content,
        hook: p.hook,
        cta: p.cta,
        score: p.score,
      }))
    );
    if (error) throw new Error(error.message);

    await db
      .from('jobs')
      .update({ status: 'completed', progress: 100, current_step: 'Complete!' })
      .eq('id', jobId);
    await setProjectStatus(projectId, 'completed');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    await db
      .from('jobs')
      .update({ status: 'failed', error_message: message, current_step: 'Failed' })
      .eq('id', jobId);
    await setProjectStatus(projectId, 'failed');
    console.error('[Processor] Failed:', message);
  }
}

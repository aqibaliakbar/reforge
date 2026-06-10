import { NextRequest, NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { addContentJob } from '@/lib/queue';
import { extractVideoId } from '@/lib/transcript';
import { z } from 'zod';

const createProjectSchema = z.object({
  youtube_url: z
    .string()
    .url('Invalid URL')
    .refine(
      (url) => extractVideoId(url) !== null,
      'Must be a valid YouTube URL'
    ),
});

export async function GET() {
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: projects, error } = await supabase
    .from('projects')
    .select(`*, jobs (id, status, progress, current_step, error_message)`)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ projects });
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0].message },
      { status: 400 }
    );
  }

  const { youtube_url } = parsed.data;
  const serviceClient = await createServiceClient();

  const { data: project, error: projectError } = await serviceClient
    .from('projects')
    .insert({ user_id: user.id, youtube_url, status: 'pending' })
    .select()
    .single();

  if (projectError || !project) {
    return NextResponse.json({ error: 'Failed to create project' }, { status: 500 });
  }

  const { data: job, error: jobError } = await serviceClient
    .from('jobs')
    .insert({ project_id: project.id, status: 'pending', progress: 0 })
    .select()
    .single();

  if (jobError || !job) {
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
  }

  await addContentJob({
    projectId: project.id,
    youtubeUrl: youtube_url,
    userId: user.id,
    jobId: job.id,
  });

  return NextResponse.json({ project, job }, { status: 201 });
}

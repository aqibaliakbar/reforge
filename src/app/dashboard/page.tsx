import { redirect } from 'next/navigation';
import { Sparkles, FolderOpen } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/layout/Navbar';
import { CreateProjectForm } from '@/components/dashboard/CreateProjectForm';
import { DashboardPoller } from '@/components/dashboard/DashboardPoller';
import { VirtualProjectList } from '@/components/dashboard/VirtualProjectList';
import type { ProjectWithJob } from '@/types';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth');

  const { data: projects } = await supabase
    .from('projects')
    .select(`
      *,
      jobs (
        id,
        status,
        progress,
        current_step,
        error_message
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const hasActiveJobs = (projects ?? []).some(
    (p) => p.status === 'pending' || p.status === 'processing'
  );

  return (
    <div className="flex min-h-[100dvh] flex-col lg:h-[100dvh] lg:overflow-hidden">
      <DashboardPoller hasActiveJobs={hasActiveJobs} />
      <Navbar />

      <main className="flex-1 lg:min-h-0 lg:overflow-hidden">
        <div className="mx-auto flex max-w-7xl flex-col px-4 py-6 sm:px-6 lg:h-full lg:px-8">

          {/* Header */}
          <div className="mb-6 shrink-0">
            <h1 className="text-3xl font-bold tracking-tight">
              Your <span className="text-gradient">Projects</span>
            </h1>
            <p className="mt-1 text-muted-foreground">
              Transform YouTube videos into LinkedIn posts with AI
            </p>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-1 gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-3">

            {/* Sidebar */}
            <div className="lg:col-span-1">
              <div className="lg:sticky lg:top-[5rem]">
                <CreateProjectForm />
                {projects && projects.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-border bg-card p-4">
                      <p className="text-2xl font-bold text-foreground">{projects.length}</p>
                      <p className="text-xs text-muted-foreground">Total projects</p>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-4">
                      <p className="text-2xl font-bold text-success">
                        {projects.filter((p) => p.status === 'completed').length}
                      </p>
                      <p className="text-xs text-muted-foreground">Completed</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Project list */}
            <div className="lg:min-h-0 lg:col-span-2 lg:h-full">
              {!projects || projects.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/30 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                    <FolderOpen className="h-8 w-8 text-primary/60" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">No projects yet</h3>
                  <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                    Paste a YouTube URL to get started. AI will generate 5 LinkedIn posts from the video transcript.
                  </p>
                  <div className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    Powered by Groq AI
                  </div>
                </div>
              ) : (
                <VirtualProjectList projects={projects as ProjectWithJob[]} />
              )}
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}

import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Video, ExternalLink } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/layout/Navbar';
import { PostCard } from '@/components/projects/PostCard';
import { ExportAllButton } from '@/components/projects/ExportAllButton';
import { ProgressTracker } from '@/components/projects/ProgressTracker';
import { Button } from '@/components/ui/button';
import { formatRelativeTime } from '@/lib/utils';
import { POST_TYPE_LABELS } from '@/types';
import { ProjectDetailClient } from './client';
import type { ProjectWithPosts } from '@/types';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth');

  const { data: project, error } = await supabase
    .from('projects')
    .select(`
      *,
      jobs (
        id,
        status,
        progress,
        current_step,
        error_message,
        created_at,
        updated_at
      ),
      generated_posts (
        id,
        type,
        content,
        hook,
        cta,
        score,
        is_edited,
        created_at,
        updated_at
      )
    `)
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (error || !project) notFound();

  const typedProject = project as unknown as ProjectWithPosts;
  const job = typedProject.jobs?.[0] ?? null;
  const posts = typedProject.generated_posts ?? [];

  const sortedPosts = [...posts].sort((a, b) => b.score - a.score);

  const isProcessing = typedProject.status === 'pending' || typedProject.status === 'processing';

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Back + Header */}
        <div className="mb-6">
          <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2 text-muted-foreground">
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </Button>

          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight truncate">
                {typedProject.title || 'Processing...'}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <a
                  href={typedProject.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Video className="h-3.5 w-3.5" />
                  <span className="max-w-xs truncate">{typedProject.youtube_url}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
                <span className="text-muted-foreground/50">·</span>
                <span className="text-sm text-muted-foreground">
                  {formatRelativeTime(typedProject.created_at)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Progress or Posts */}
        {isProcessing ? (
          <ProjectDetailClient
            projectId={typedProject.id}
            initialJob={job}
            initialStatus={typedProject.status}
          />
        ) : typedProject.status === 'failed' ? (
          <ProgressTracker
            projectId={typedProject.id}
            initialJob={job}
            initialStatus={typedProject.status}
          />
        ) : (() => {
          const avgScore  = sortedPosts.length ? Math.round(sortedPosts.reduce((s, p) => s + p.score, 0) / sortedPosts.length) : 0;
          const topPost   = sortedPosts[0];
          const restPosts = sortedPosts.slice(1);
          return (
            <div className="space-y-6">
              {/* Stats bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border/60 bg-card/60 px-5 py-3">
                <div className="flex items-center gap-6">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Posts</p>
                    <p className="text-xl font-bold">{sortedPosts.length}</p>
                  </div>
                  <div className="h-8 w-px bg-border" />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Avg Score</p>
                    <p className="text-xl font-bold">
                      {avgScore}
                      <span className="ml-0.5 text-sm font-normal text-muted-foreground">/100</span>
                    </p>
                  </div>
                  {topPost && (
                    <>
                      <div className="h-8 w-px bg-border" />
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Top Format</p>
                        <p className="text-sm font-semibold">{POST_TYPE_LABELS[topPost.type]}</p>
                      </div>
                    </>
                  )}
                </div>
                <ExportAllButton posts={sortedPosts} projectTitle={typedProject.title ?? 'posts'} />
              </div>

              {/* Top performer — full width */}
              {topPost && <PostCard post={topPost} index={0} featured />}

              {/* Remaining posts */}
              {restPosts.length > 0 && (
                <>
                  <div className="flex items-center gap-3">
                    <p className="shrink-0 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Other formats</p>
                    <div className="h-px flex-1 bg-border/60" />
                  </div>
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    {restPosts.map((post, i) => (
                      <PostCard key={post.id} post={post} index={i + 1} />
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })()}
      </main>
    </div>
  );
}

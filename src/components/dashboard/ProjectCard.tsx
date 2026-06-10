'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Video, Clock, CheckCircle2, XCircle, Loader2, ChevronRight, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { formatRelativeTime } from '@/lib/utils';
import type { ProjectWithJob } from '@/types';

const STATUS_CONFIG = {
  pending: {
    label: 'Pending',
    variant: 'secondary' as const,
    icon: Clock,
    iconClass: 'text-muted-foreground',
  },
  processing: {
    label: 'Processing',
    variant: 'warning' as const,
    icon: Loader2,
    iconClass: 'text-warning animate-spin',
  },
  completed: {
    label: 'Completed',
    variant: 'success' as const,
    icon: CheckCircle2,
    iconClass: 'text-success',
  },
  failed: {
    label: 'Failed',
    variant: 'destructive' as const,
    icon: XCircle,
    iconClass: 'text-destructive',
  },
};

interface ProjectCardProps {
  project: ProjectWithJob;
  onDelete?: (id: string) => void;
}

export function ProjectCard({ project, onDelete }: ProjectCardProps) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting]     = useState(false);

  const config    = STATUS_CONFIG[project.status];
  const StatusIcon = config.icon;
  const job       = project.jobs?.[0];

  const displayTitle =
    project.title ||
    new URL(project.youtube_url).searchParams.get('v') ||
    'YouTube Video';

  async function handleDelete(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 3000);
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      toast.success('Project deleted');
      onDelete?.(project.id);
    } catch {
      toast.error('Failed to delete project');
      setConfirming(false);
    } finally {
      setDeleting(false);
    }
  }

  function handleDeleteMouseLeave() {
    if (!deleting) setConfirming(false);
  }

  return (
    <div className="group relative">
      {/* Delete button — outside <Link> to avoid nested interactive elements */}
      <button
        type="button"
        onClick={handleDelete}
        onMouseLeave={handleDeleteMouseLeave}
        disabled={deleting}
        aria-label={confirming ? 'Confirm delete' : 'Delete project'}
        className={`absolute right-8 top-5 z-10 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs transition-all duration-200
          ${confirming
            ? 'bg-destructive/15 text-destructive opacity-100'
            : 'text-muted-foreground/40 opacity-0 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive'
          } disabled:cursor-not-allowed`}
      >
        <Trash2 className="h-3 w-3" aria-hidden="true" />
        {confirming && <span>Sure?</span>}
      </button>

      <Link href={`/projects/${project.id}`} className="block">
        <Card className="transition-all duration-200 hover:border-primary/20 hover:shadow-card-hover">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                <Video className="h-5 w-5 text-muted-foreground" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium text-foreground">{displayTitle}</p>
                  <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </div>

                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {project.youtube_url}
                </p>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <StatusIcon aria-hidden="true" className={`h-3.5 w-3.5 ${config.iconClass}`} />
                    <Badge variant={config.variant} className="text-xs">
                      {config.label}
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground" suppressHydrationWarning>
                    {formatRelativeTime(project.created_at)}
                  </span>
                </div>

                {project.status === 'processing' && job && (
                  <div className="mt-2 space-y-1">
                    <Progress value={job.progress} className="h-1" />
                    {job.current_step && (
                      <p className="text-xs text-muted-foreground">{job.current_step}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    </div>
  );
}

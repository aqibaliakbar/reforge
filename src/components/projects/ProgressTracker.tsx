'use client';

import { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, Circle, AlertCircle } from 'lucide-react';
import type { Job, ProjectStatus } from '@/types';

interface ProgressTrackerProps {
  projectId: string;
  initialJob: Job | null;
  initialStatus: ProjectStatus;
  onComplete?: () => void;
}

const STEPS = [
  { label: 'Extracting transcript',      detail: 'Fetching captions from YouTube',             min: 0,  max: 30  },
  { label: 'Processing content',         detail: 'Cleaning and structuring the transcript',     min: 30, max: 45  },
  { label: 'Analysing key themes',       detail: 'Identifying insights worth writing about',    min: 45, max: 60  },
  { label: 'Generating LinkedIn posts',  detail: 'AI is writing 5 tailored post formats',       min: 60, max: 85  },
  { label: 'Saving results',            detail: 'Persisting posts to your project',            min: 85, max: 100 },
];

// Progress values emitted by processor.ts: 0, 10, 30, 45, 60, 85, 100
// Literal strings so Tailwind's scanner generates these classes at build time.
const PROGRESS_WIDTH: Record<number, string> = {
  0:   'w-0',
  10:  'w-[10%]',
  30:  'w-[30%]',
  45:  'w-[45%]',
  60:  'w-[60%]',
  85:  'w-[85%]',
  100: 'w-full',
};

export function ProgressTracker({
  projectId,
  initialJob,
  initialStatus,
  onComplete,
}: ProgressTrackerProps) {
  const [job, setJob]       = useState<Job | null>(initialJob);
  const [status, setStatus] = useState<ProjectStatus>(initialStatus);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data    = await res.json();
      const project = data.project;
      setJob(project.jobs?.[0] ?? null);
      setStatus(project.status);
      if (project.status === 'completed' || project.status === 'failed') {
        onComplete?.();
      }
    } catch {
      // retry silently
    }
  }, [projectId, onComplete]);

  useEffect(() => {
    if (status === 'completed' || status === 'failed') return;
    const id = setInterval(poll, 2000);
    return () => clearInterval(id);
  }, [status, poll]);

  if (status === 'completed') return null;

  /* ── Failed state ────────────────────────────────────────── */
  if (status === 'failed') {
    return (
      <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-destructive/25 bg-destructive/10">
            <AlertCircle className="h-5 w-5 text-destructive" />
          </div>
          <div>
            <p className="font-semibold text-foreground">Generation failed</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {job?.error_message ?? 'An unexpected error occurred. Please try again from the dashboard.'}
            </p>
          </div>
        </div>

        <div className="mt-6">
          {STEPS.map((step, i) => (
            <div key={step.label} className="flex items-start gap-3">
              <div className="flex w-5 shrink-0 flex-col items-center">
                <XCircle className="h-4 w-4 text-destructive/40" />
                {i < STEPS.length - 1 && <div className="mt-0.5 min-h-5 w-px flex-1 bg-border/40" />}
              </div>
              <p className="pb-4 text-sm text-muted-foreground/50 line-through">{step.label}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* ── In-progress state ───────────────────────────────────── */
  const progress       = job?.progress ?? 0;
  const activeIndex    = STEPS.findIndex((s) => progress >= s.min && progress < s.max);
  const effectiveIndex = activeIndex === -1 ? STEPS.length - 1 : activeIndex;
  const activeStep     = STEPS[effectiveIndex];
  const widthClass     = PROGRESS_WIDTH[progress] ?? 'w-0';

  return (
    <div className="rounded-xl border border-primary/15 bg-card">
      {/* Header */}
      <div className="border-b border-border/50 px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-foreground">AI Generation in Progress</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{activeStep?.detail ?? 'Starting...'}</p>
          </div>
          <p className="shrink-0 text-2xl font-bold tabular-nums text-primary">
            {progress}<span className="text-sm font-normal text-muted-foreground">%</span>
          </p>
        </div>

        {/* Progress bar */}
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
          <div className={`h-full rounded-full bg-primary transition-all duration-700 ease-out ${widthClass}`} />
        </div>
      </div>

      {/* Step timeline */}
      <div className="px-6 py-5">
        {STEPS.map((step, i) => {
          const isDone    = progress >= step.max;
          const isActive  = i === effectiveIndex;
          const isPending = !isDone && !isActive;

          return (
            <div key={step.label} className="flex items-start gap-4">
              {/* Icon + vertical connector */}
              <div className="flex w-5 shrink-0 flex-col items-center">
                {isDone ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                ) : isActive ? (
                  <span className="relative flex h-5 w-5 items-center justify-center">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-30" />
                    <span className="relative inline-flex h-3 w-3 rounded-full bg-primary" />
                  </span>
                ) : (
                  <Circle className="h-5 w-5 shrink-0 text-border" />
                )}
                {i < STEPS.length - 1 && (
                  <div className={`mt-1 min-h-7 w-px flex-1 transition-colors duration-500 ${isDone ? 'bg-emerald-500/40' : 'bg-border/40'}`} />
                )}
              </div>

              {/* Label + detail */}
              <div className={`${i === STEPS.length - 1 ? 'pb-0' : 'pb-6'}`}>
                <p className={`text-sm font-medium transition-colors ${
                  isDone    ? 'text-muted-foreground' :
                  isActive  ? 'text-foreground'        :
                              'text-muted-foreground/50'
                }`}>
                  {step.label}
                </p>
                {isDone   && <p className="mt-0.5 text-xs text-emerald-600/70">Complete</p>}
                {isActive && <p className="mt-0.5 text-xs text-muted-foreground">{step.detail}</p>}
                {isPending && <p className="mt-0.5 text-xs text-muted-foreground/40">Waiting</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

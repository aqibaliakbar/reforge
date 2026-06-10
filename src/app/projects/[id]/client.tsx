'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { ProgressTracker } from '@/components/projects/ProgressTracker';
import type { Job, ProjectStatus } from '@/types';

interface ProjectDetailClientProps {
  projectId: string;
  initialJob: Job | null;
  initialStatus: ProjectStatus;
}

export function ProjectDetailClient({
  projectId,
  initialJob,
  initialStatus,
}: ProjectDetailClientProps) {
  const router = useRouter();
  const [isComplete, setIsComplete] = useState(false);

  const handleComplete = useCallback(() => {
    setIsComplete(true);
    // Refresh to get the server-rendered posts
    setTimeout(() => router.refresh(), 500);
  }, [router]);

  if (isComplete) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="relative">
          <div className="absolute -inset-3 rounded-full bg-[#E53935]/20 animate-ping" />
          <Image
            src="/assets/android-chrome-192x192.png"
            alt="Loading"
            width={48}
            height={48}
            className="relative rounded-full"
          />
        </div>
      </div>
    );
  }

  return (
    <ProgressTracker
      projectId={projectId}
      initialJob={initialJob}
      initialStatus={initialStatus}
      onComplete={handleComplete}
    />
  );
}

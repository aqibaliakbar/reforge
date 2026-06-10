'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface DashboardPollerProps {
  hasActiveJobs: boolean;
}

const POLL_INTERVAL_MS = 3000;
const MAX_POLLS        = 100; // 5 minutes before giving up on stuck jobs

export function DashboardPoller({ hasActiveJobs }: DashboardPollerProps) {
  const router     = useRouter();
  const routerRef  = useRef(router);
  const pollCount  = useRef(0);
  routerRef.current = router;

  useEffect(() => {
    if (!hasActiveJobs) {
      pollCount.current = 0;
      return;
    }

    const interval = setInterval(() => {
      if (pollCount.current >= MAX_POLLS) {
        clearInterval(interval);
        return;
      }
      pollCount.current += 1;
      routerRef.current.refresh();
    }, POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [hasActiveJobs]);

  return null;
}

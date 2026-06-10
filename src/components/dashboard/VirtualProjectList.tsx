'use client';

import { useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ProjectCard } from './ProjectCard';
import type { ProjectWithJob } from '@/types';

interface VirtualProjectListProps {
  projects: ProjectWithJob[];
}

export function VirtualProjectList({ projects: initialProjects }: VirtualProjectListProps) {
  const [projects, setProjects] = useState(initialProjects);
  const router    = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleDelete = useCallback((id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    router.refresh(); 
  }, [router]);

  const virtualizer = useVirtualizer({
    count: projects.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 104,
    measureElement: (el) => el.getBoundingClientRect().height,
    overscan: 4,
    paddingStart: 4,  // breathing room for top card shadow
    paddingEnd: 20,   // prevents last card from being flush-cut
  });

  const virtualItems = virtualizer.getVirtualItems();

  return (
    <div
      ref={scrollRef}
      className="h-[65vh] overflow-y-auto lg:h-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <div className="relative" style={{ height: virtualizer.getTotalSize() }}>
        {virtualItems.map((vItem) => (
          <div
            key={vItem.key}
            data-index={vItem.index}
            ref={virtualizer.measureElement}
            className="absolute inset-x-0 top-0 pb-3"
            style={{ transform: `translateY(${vItem.start}px)` }}
          >
            <ProjectCard
              project={projects[vItem.index]}
              onDelete={handleDelete}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

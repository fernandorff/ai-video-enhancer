'use client';

import type { VideoEnhancementJobSplitPart, GpuActiveProcessInfo } from '@/types/video-enhancement-types';
import { EnhancementJobSplitPartCard } from '@/components/job-queue/enhancement-job-split-part-card';

interface EnhancementJobSplitPartsListProps {
  splitParts: VideoEnhancementJobSplitPart[];
  activeGpuProcesses: Record<string, GpuActiveProcessInfo> | undefined;
  onPauseSplitPartProcessing: (jobId: number) => void;
  onResumeSplitPartProcessing: (jobId: number) => void;
}

export function EnhancementJobSplitPartsList({
  splitParts,
  activeGpuProcesses,
  onPauseSplitPartProcessing,
  onResumeSplitPartProcessing,
}: EnhancementJobSplitPartsListProps) {
  if (!splitParts || splitParts.length === 0) return null;

  return (
    <div className="mt-2 ml-4 border-l-2 border-border pl-3 space-y-1">
      {splitParts.map((part) => (
        <EnhancementJobSplitPartCard
          key={part.enhancementJobId}
          splitPart={part}
          activeGpuProcesses={activeGpuProcesses}
          onPauseSplitPartProcessing={onPauseSplitPartProcessing}
          onResumeSplitPartProcessing={onResumeSplitPartProcessing}
        />
      ))}
    </div>
  );
}

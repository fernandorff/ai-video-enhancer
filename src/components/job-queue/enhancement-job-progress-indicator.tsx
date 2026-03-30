'use client';

import type { VideoEnhancementJob, GpuActiveProcessInfo } from '@/types/video-enhancement-types';
import { Progress } from '@/components/ui/progress';
import { HardwareResourceUsageBadge } from '@/components/job-queue/hardware-resource-usage-badge';

interface EnhancementJobProgressIndicatorProps {
  enhancementJob: VideoEnhancementJob;
  activeGpuProcesses: Record<string, GpuActiveProcessInfo> | undefined;
}

export function EnhancementJobProgressIndicator({
  enhancementJob,
  activeGpuProcesses,
}: EnhancementJobProgressIndicatorProps) {
  const progressPercent = enhancementJob.processingProgressPercent ?? 0;

  return (
    <div className="space-y-1">
      <Progress value={progressPercent} />
      <div className="flex gap-3 text-xs text-muted-foreground">
        <span>
          <span className="font-bold text-foreground">{progressPercent.toFixed(1)}%</span>
        </span>
        {enhancementJob.currentProcessingFramesPerSecond > 0 && (
          <span>
            FPS: <span className="font-bold text-foreground">{enhancementJob.currentProcessingFramesPerSecond}</span>
          </span>
        )}
        {enhancementJob.currentProcessedFrameNumber > 0 && (
          <span>
            Frame: <span className="font-bold text-foreground">{enhancementJob.currentProcessedFrameNumber}</span>
            {enhancementJob.totalFrameCountToProcess > 0 ? `/${enhancementJob.totalFrameCountToProcess}` : ''}
          </span>
        )}
        {enhancementJob.elapsedProcessingTimeDisplay && (
          <span>
            Decorrido: <span className="font-bold text-foreground">{enhancementJob.elapsedProcessingTimeDisplay}</span>
          </span>
        )}
        {enhancementJob.estimatedTimeRemainingDisplay && (
          <span>
            Restante: <span className="font-bold text-foreground">{enhancementJob.estimatedTimeRemainingDisplay}</span>
          </span>
        )}
      </div>
      <HardwareResourceUsageBadge
        activeProcessId={enhancementJob.activeProcessId}
        activeGpuProcesses={activeGpuProcesses}
      />
    </div>
  );
}

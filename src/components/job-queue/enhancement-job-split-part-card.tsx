'use client';

import type { VideoEnhancementJobSplitPart, GpuActiveProcessInfo } from '@/types/video-enhancement-types';
import {
  ENHANCEMENT_JOB_STATUS_STYLE_MAP,
  ENHANCEMENT_JOB_STATUS_DISPLAY_LABELS,
} from '@/lib/enhancement-configuration-constants';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Pause, RotateCcw } from 'lucide-react';
import { HardwareResourceUsageBadge } from '@/components/job-queue/hardware-resource-usage-badge';

interface EnhancementJobSplitPartCardProps {
  splitPart: VideoEnhancementJobSplitPart;
  activeGpuProcesses: Record<string, GpuActiveProcessInfo> | undefined;
  onPauseSplitPartProcessing: (jobId: number) => void;
  onResumeSplitPartProcessing: (jobId: number) => void;
}

export function EnhancementJobSplitPartCard({
  splitPart,
  activeGpuProcesses,
  onPauseSplitPartProcessing,
  onResumeSplitPartProcessing,
}: EnhancementJobSplitPartCardProps) {
  const statusStyle = ENHANCEMENT_JOB_STATUS_STYLE_MAP[splitPart.enhancementJobStatus];
  const statusLabel = ENHANCEMENT_JOB_STATUS_DISPLAY_LABELS[splitPart.enhancementJobStatus];
  const isActive = splitPart.enhancementJobStatus === 'actively_processing' || splitPart.enhancementJobStatus === 'paused_by_user';
  const isCompleted = splitPart.enhancementJobStatus === 'completed_successfully';
  const isError = splitPart.enhancementJobStatus === 'failed_with_error';
  const progressPercent = splitPart.processingProgressPercent ?? 0;

  return (
    <div className="py-1">
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground truncate flex-1">
          {splitPart.inputVideoFileName || `Parte ${splitPart.splitPartIndex + 1}`}
        </span>
        <Badge
          variant="outline"
          className={`${statusStyle.statusBackgroundColorClass} ${statusStyle.statusTextColorClass} text-[10px] border-0`}
        >
          {statusLabel}
        </Badge>
      </div>

      {isActive && (
        <div className="mt-1 space-y-1">
          <Progress value={progressPercent} />
          <div className="flex gap-3 text-[11px] text-muted-foreground">
            <span>
              <span className="font-bold text-foreground">{progressPercent.toFixed(1)}%</span>
            </span>
            {splitPart.currentProcessingFramesPerSecond > 0 && (
              <span>
                FPS: <span className="font-bold text-foreground">{splitPart.currentProcessingFramesPerSecond}</span>
              </span>
            )}
            {splitPart.currentProcessedFrameNumber > 0 && (
              <span>
                Frame: <span className="font-bold text-foreground">{splitPart.currentProcessedFrameNumber}</span>
                {splitPart.totalFrameCountToProcess > 0 ? `/${splitPart.totalFrameCountToProcess}` : ''}
              </span>
            )}
            {splitPart.estimatedTimeRemainingDisplay && (
              <span>
                Restante: <span className="font-bold text-foreground">{splitPart.estimatedTimeRemainingDisplay}</span>
              </span>
            )}
          </div>
          <HardwareResourceUsageBadge
            activeProcessId={splitPart.activeProcessId}
            activeGpuProcesses={activeGpuProcesses}
          />
          <div className="mt-0.5">
            {splitPart.enhancementJobStatus === 'actively_processing' && !splitPart.isProcessingPaused && (
              <Button variant="outline" size="xs" onClick={() => onPauseSplitPartProcessing(splitPart.enhancementJobId)} title="Pausar parte">
                <Pause className="size-3 mr-1" />
                Pausar
              </Button>
            )}
            {splitPart.isProcessingPaused && (
              <Button variant="default" size="xs" onClick={() => onResumeSplitPartProcessing(splitPart.enhancementJobId)} title="Retomar parte">
                <RotateCcw className="size-3 mr-1" />
                Retomar
              </Button>
            )}
          </div>
        </div>
      )}

      {isCompleted && (
        <div className="mt-1">
          <Progress value={100} />
        </div>
      )}

      {isError && splitPart.processingErrorMessage && (
        <div className="mt-1 text-[11px] text-destructive">{splitPart.processingErrorMessage}</div>
      )}
    </div>
  );
}

'use client';

import type { VideoEnhancementJob, GpuActiveProcessInfo } from '@/types/video-enhancement-types';
import {
  ENHANCEMENT_JOB_STATUS_STYLE_MAP,
  ENHANCEMENT_JOB_STATUS_DISPLAY_LABELS,
} from '@/lib/enhancement-configuration-constants';
import { formatJobSourceToTargetTransformation } from '@/lib/display-formatting-utilities';
import { Badge } from '@/components/ui/badge';
import { useVideoEnhancementJobsContext } from '@/context/video-enhancement-jobs-context';
import { EnhancementJobActionButtons } from '@/components/job-queue/enhancement-job-action-buttons';
import { EnhancementJobProgressIndicator } from '@/components/job-queue/enhancement-job-progress-indicator';
import { EnhancementJobReadyConfiguration } from '@/components/job-queue/enhancement-job-ready-configuration';
import { EnhancementJobSplitPartsList } from '@/components/job-queue/enhancement-job-split-parts-list';

interface EnhancementJobCardProps {
  enhancementJob: VideoEnhancementJob;
  activeGpuProcesses: Record<string, GpuActiveProcessInfo> | undefined;
}

export function EnhancementJobCard({
  enhancementJob,
  activeGpuProcesses,
}: EnhancementJobCardProps) {
  const {
    startSingleJobProcessing,
    pauseSingleJobProcessing,
    resumeSingleJobProcessing,
    cancelSingleJobProcessing,
    removeSingleJobFromQueue,
    reorderJobQueuePosition,
    updateSingleJobConfiguration,
  } = useVideoEnhancementJobsContext();

  const isReadyForProcessing = enhancementJob.enhancementJobStatus === 'ready_for_processing';
  const hasSplitParts =
    (enhancementJob.videoSplitPartCount || 1) > 1 &&
    enhancementJob.videoSplitParts &&
    enhancementJob.videoSplitParts.length > 0;
  const transformationInfo = formatJobSourceToTargetTransformation(enhancementJob);
  const statusStyle = ENHANCEMENT_JOB_STATUS_STYLE_MAP[enhancementJob.enhancementJobStatus];
  const statusLabel = ENHANCEMENT_JOB_STATUS_DISPLAY_LABELS[
    enhancementJob.isProcessingPaused ? 'paused_by_user' : enhancementJob.enhancementJobStatus
  ];

  return (
    <div className="rounded-lg border border-border p-3 hover:bg-accent/[0.02] transition-colors">
      {/* Row 1: filename + split badge + status */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-foreground font-medium truncate flex-1" title={enhancementJob.inputVideoFileName}>
          {enhancementJob.inputVideoFileName}
        </span>
        {(enhancementJob.videoSplitPartCount || 1) > 1 && (
          <Badge variant="secondary" className="text-[10px]">
            {enhancementJob.videoSplitPartCount} partes
          </Badge>
        )}
        <Badge
          variant="outline"
          className={`${statusStyle.statusBackgroundColorClass} ${statusStyle.statusTextColorClass} border-0`}
        >
          {statusLabel}
        </Badge>
      </div>

      {/* Row 2: info string */}
      {transformationInfo && (
        <div className="text-xs text-muted-foreground mt-0.5">{transformationInfo}</div>
      )}

      {/* Ready state: config + actions */}
      {isReadyForProcessing && (
        <div className="mt-2 space-y-1.5">
          <EnhancementJobReadyConfiguration
            enhancementJob={enhancementJob}
            onJobConfigurationChange={updateSingleJobConfiguration}
            onBrowseForOutputDirectory={() => {}}
          />
          <EnhancementJobActionButtons
            enhancementJob={enhancementJob}
            onStartProcessing={startSingleJobProcessing}
            onPauseProcessing={pauseSingleJobProcessing}
            onResumeProcessing={resumeSingleJobProcessing}
            onCancelProcessing={cancelSingleJobProcessing}
            onRemoveFromQueue={removeSingleJobFromQueue}
            onMoveQueuePositionUp={(id) => reorderJobQueuePosition(id, 'up')}
            onMoveQueuePositionDown={(id) => reorderJobQueuePosition(id, 'down')}
          />
        </div>
      )}

      {/* Non-ready states */}
      {!isReadyForProcessing && (
        <div className="mt-2 space-y-1.5">
          {/* Step info */}
          {enhancementJob.currentProcessingStepLabel && (
            <div className="text-xs text-muted-foreground">
              Etapa: <span className="text-foreground font-medium">{enhancementJob.currentProcessingStepLabel}</span>
              {enhancementJob.totalProcessingStepCount > 0 && (
                <span className="text-muted-foreground"> ({enhancementJob.currentProcessingStepNumber}/{enhancementJob.totalProcessingStepCount})</span>
              )}
            </div>
          )}

          {/* Progress for non-split jobs */}
          {!hasSplitParts && (enhancementJob.enhancementJobStatus === 'actively_processing' || enhancementJob.enhancementJobStatus === 'paused_by_user') && (
            <EnhancementJobProgressIndicator
              enhancementJob={enhancementJob}
              activeGpuProcesses={activeGpuProcesses}
            />
          )}

          {/* Parts for split jobs */}
          {hasSplitParts && (
            <EnhancementJobSplitPartsList
              splitParts={enhancementJob.videoSplitParts}
              activeGpuProcesses={activeGpuProcesses}
              onPauseSplitPartProcessing={pauseSingleJobProcessing}
              onResumeSplitPartProcessing={resumeSingleJobProcessing}
            />
          )}

          {/* Error message */}
          {enhancementJob.enhancementJobStatus === 'failed_with_error' && enhancementJob.processingErrorMessage && (
            <div className="text-xs text-destructive bg-destructive/10 rounded px-2 py-1">
              {enhancementJob.processingErrorMessage}
            </div>
          )}

          {/* Success message */}
          {enhancementJob.enhancementJobStatus === 'completed_successfully' && (
            <div className="text-xs text-emerald-400">
              Concluido com sucesso
            </div>
          )}

          <EnhancementJobActionButtons
            enhancementJob={enhancementJob}
            onStartProcessing={startSingleJobProcessing}
            onPauseProcessing={pauseSingleJobProcessing}
            onResumeProcessing={resumeSingleJobProcessing}
            onCancelProcessing={cancelSingleJobProcessing}
            onRemoveFromQueue={removeSingleJobFromQueue}
            onMoveQueuePositionUp={(id) => reorderJobQueuePosition(id, 'up')}
            onMoveQueuePositionDown={(id) => reorderJobQueuePosition(id, 'down')}
          />
        </div>
      )}
    </div>
  );
}

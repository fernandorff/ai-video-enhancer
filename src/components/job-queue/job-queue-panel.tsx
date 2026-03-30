'use client';

import { useVideoEnhancementJobsContext } from '@/context/video-enhancement-jobs-context';
import { useHardwareMonitoringContext } from '@/context/hardware-monitoring-context';
import { ScrollArea } from '@/components/ui/scroll-area';
import { EnhancementJobCard } from '@/components/job-queue/enhancement-job-card';
import { JobQueueBulkActionsMenu } from '@/components/job-queue/job-queue-bulk-actions-menu';

export function JobQueuePanel() {
  const { videoEnhancementJobs } = useVideoEnhancementJobsContext();
  const { currentHardwareStats } = useHardwareMonitoringContext();

  const activeJobCount = videoEnhancementJobs.filter(
    (job) =>
      job.enhancementJobStatus === 'actively_processing' ||
      job.enhancementJobStatus === 'starting_initialization' ||
      job.enhancementJobStatus === 'paused_by_user'
  ).length;
  const readyJobCount = videoEnhancementJobs.filter(
    (job) => job.enhancementJobStatus === 'ready_for_processing'
  ).length;
  const queuedJobCount = videoEnhancementJobs.filter(
    (job) => job.enhancementJobStatus === 'queued_waiting_to_start'
  ).length;

  return (
    <div className="flex flex-col rounded-xl border border-border bg-card mb-4">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-foreground">Fila de Processamento</h2>
          <span className="text-[11px] text-muted-foreground">
            {activeJobCount} ativo(s) | {readyJobCount} prontos | {queuedJobCount} na fila
          </span>
        </div>
        <JobQueueBulkActionsMenu />
      </div>

      {/* Content */}
      <ScrollArea className="max-h-[500px]">
        <div className="p-4 space-y-2">
          {videoEnhancementJobs.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              Selecione arquivos para adicionar na fila.
            </div>
          ) : (
            videoEnhancementJobs
              .filter((job) => !job.isChildSplitPart)
              .map((job) => (
                <EnhancementJobCard
                  key={job.enhancementJobId}
                  enhancementJob={job}
                  activeGpuProcesses={currentHardwareStats?.activeGpuProcesses}
                />
              ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

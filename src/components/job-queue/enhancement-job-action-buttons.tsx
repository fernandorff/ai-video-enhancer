'use client';

import type { VideoEnhancementJob } from '@/types/video-enhancement-types';
import { Play, Pause, RotateCcw, X, ArrowUp, ArrowDown, Ban } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EnhancementJobActionButtonsProps {
  enhancementJob: VideoEnhancementJob;
  onStartProcessing: (jobId: number) => void;
  onPauseProcessing: (jobId: number) => void;
  onResumeProcessing: (jobId: number) => void;
  onCancelProcessing: (jobId: number) => void;
  onRemoveFromQueue: (jobId: number) => void;
  onMoveQueuePositionUp: (jobId: number) => void;
  onMoveQueuePositionDown: (jobId: number) => void;
}

export function EnhancementJobActionButtons({
  enhancementJob,
  onStartProcessing,
  onPauseProcessing,
  onResumeProcessing,
  onCancelProcessing,
  onRemoveFromQueue,
  onMoveQueuePositionUp,
  onMoveQueuePositionDown,
}: EnhancementJobActionButtonsProps) {
  const jobId = enhancementJob.enhancementJobId;
  const jobStatus = enhancementJob.enhancementJobStatus;
  const isPaused = enhancementJob.isProcessingPaused;
  const splitCount = enhancementJob.videoSplitPartCount || 1;

  return (
    <div className="flex items-center gap-1 mt-1">
      {jobStatus === 'ready_for_processing' && (
        <>
          <Button variant="default" size="xs" onClick={() => onStartProcessing(jobId)} title="Iniciar">
            <Play className="size-3" />
          </Button>
          <Button variant="outline" size="xs" onClick={() => onMoveQueuePositionUp(jobId)} title="Mover para cima">
            <ArrowUp className="size-3" />
          </Button>
          <Button variant="outline" size="xs" onClick={() => onMoveQueuePositionDown(jobId)} title="Mover para baixo">
            <ArrowDown className="size-3" />
          </Button>
          <Button variant="destructive" size="xs" onClick={() => onRemoveFromQueue(jobId)} title="Remover">
            <X className="size-3" />
          </Button>
        </>
      )}

      {(jobStatus === 'queued_waiting_to_start' || jobStatus === 'starting_initialization') && (
        <Button variant="outline" size="xs" onClick={() => onCancelProcessing(jobId)} title="Cancelar">
          <Ban className="size-3 mr-1" />
          Cancelar
        </Button>
      )}

      {jobStatus === 'actively_processing' && !isPaused && splitCount <= 1 && (
        <>
          <Button variant="outline" size="xs" onClick={() => onPauseProcessing(jobId)} title="Pausar">
            <Pause className="size-3 mr-1" />
            Pausar
          </Button>
          <Button variant="destructive" size="xs" onClick={() => onCancelProcessing(jobId)} title="Cancelar">
            <Ban className="size-3 mr-1" />
            Cancelar
          </Button>
        </>
      )}

      {jobStatus === 'actively_processing' && splitCount > 1 && (
        <Button variant="destructive" size="xs" onClick={() => onCancelProcessing(jobId)} title="Cancelar tudo">
          <Ban className="size-3 mr-1" />
          Cancelar Tudo
        </Button>
      )}

      {jobStatus === 'paused_by_user' && splitCount <= 1 && (
        <>
          <Button variant="default" size="xs" onClick={() => onResumeProcessing(jobId)} title="Retomar">
            <RotateCcw className="size-3 mr-1" />
            Retomar
          </Button>
          <Button variant="destructive" size="xs" onClick={() => onCancelProcessing(jobId)} title="Cancelar">
            <Ban className="size-3 mr-1" />
            Cancelar
          </Button>
        </>
      )}

      {(jobStatus === 'completed_successfully' || jobStatus === 'failed_with_error' || jobStatus === 'cancelled_by_user') && (
        <Button variant="outline" size="xs" onClick={() => onRemoveFromQueue(jobId)} title="Remover">
          <X className="size-3" />
        </Button>
      )}
    </div>
  );
}

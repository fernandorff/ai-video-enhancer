import { NextRequest, NextResponse } from 'next/server';
import {
  findVideoEnhancementJobById,
  getVideoEnhancementJobQueue,
  throttledAutoSaveApplicationState,
} from '@/lib/application-state-persistence-manager';
import {
  cancelRunningVideoEnhancementProcess,
  buildEnhancementJobSummaryForClient,
} from '@/lib/video-enhancement-processor';
import { broadcastVideoEnhancementJobStateUpdated, broadcastProcessingLogEntryEmitted } from '@/lib/server-sent-events-broadcast-manager';
import path from 'node:path';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId: jobIdParam } = await params;
  const jobId = parseInt(jobIdParam, 10);
  const job = findVideoEnhancementJobById(jobId);
  if (!job) return NextResponse.json({ error: 'Nao encontrado' }, { status: 404 });

  const jobQueue = getVideoEnhancementJobQueue();
  const inputFileName = path.basename(job.inputVideoFilePath);

  // Cancel running processes
  if (job.videoSplitPartCount > 1) {
    const childJobs = jobQueue.filter((j) => j.parentJobId === jobId);
    for (const child of childJobs) {
      cancelRunningVideoEnhancementProcess(child.enhancementJobId);
      child.enhancementJobStatus = 'cancelled_by_user';
    }
    broadcastProcessingLogEntryEmitted('warning', `${inputFileName}: Cancelado (incluindo ${childJobs.length} partes)`, jobId);
  } else {
    broadcastProcessingLogEntryEmitted('warning', `${inputFileName}: Cancelado`, jobId);
  }

  cancelRunningVideoEnhancementProcess(jobId);
  job.enhancementJobStatus = 'cancelled_by_user';
  broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(job));
  throttledAutoSaveApplicationState();

  return NextResponse.json({ message: 'Cancelado' });
}

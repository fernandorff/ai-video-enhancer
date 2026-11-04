import { NextRequest, NextResponse } from 'next/server';
import { findVideoEnhancementJobById } from '@/lib/application-state-persistence-manager';
import { getActiveProcessForJob, buildEnhancementJobSummaryForClient } from '@/lib/video-enhancement-processor';
import { broadcastVideoEnhancementJobStateUpdated, broadcastProcessingLogEntryEmitted } from '@/lib/server-sent-events-broadcast-manager';
import { setProcessSuspended } from '@/lib/process-suspension-service';
import path from 'node:path';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId: jobIdParam } = await params;
  const jobId = parseInt(jobIdParam, 10);
  const job = findVideoEnhancementJobById(jobId);

  if (!job || job.enhancementJobStatus !== 'actively_processing') {
    return NextResponse.json({ error: 'Nao pausavel' }, { status: 404 });
  }

  const activeProcess = getActiveProcessForJob(jobId);
  if (!activeProcess?.pid) {
    return NextResponse.json({ error: 'Nao pausavel' }, { status: 404 });
  }

  try {
    await setProcessSuspended(activeProcess.pid, true);
    job.isProcessingPaused = true;
    const inputFileName = path.basename(job.inputVideoFilePath);
    broadcastProcessingLogEntryEmitted('warning', `${inputFileName}: Pausado (PID ${activeProcess.pid})`, jobId);
    broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(job));
    return NextResponse.json({ message: 'Pausado' });
  } catch (error) {
    broadcastProcessingLogEntryEmitted('error', `Falha ao pausar processo PID ${activeProcess.pid}: ${error}`, jobId);
    return NextResponse.json({ error: 'Falha ao pausar' }, { status: 500 });
  }
}

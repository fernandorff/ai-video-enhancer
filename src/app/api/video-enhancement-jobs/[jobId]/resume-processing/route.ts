import { NextRequest, NextResponse } from 'next/server';
import { findVideoEnhancementJobById } from '@/lib/application-state-persistence-manager';
import { getActiveProcessForJob, buildEnhancementJobSummaryForClient } from '@/lib/video-enhancement-processor';
import { broadcastVideoEnhancementJobStateUpdated, broadcastProcessingLogEntryEmitted } from '@/lib/server-sent-events-broadcast-manager';
import { execFile } from 'node:child_process';
import path from 'node:path';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId: jobIdParam } = await params;
  const jobId = parseInt(jobIdParam, 10);
  const job = findVideoEnhancementJobById(jobId);

  if (!job || !job.isProcessingPaused) {
    return NextResponse.json({ error: 'Nao retomavel' }, { status: 404 });
  }

  const activeProcess = getActiveProcessForJob(jobId);
  if (!activeProcess?.pid) {
    return NextResponse.json({ error: 'Nao retomavel' }, { status: 404 });
  }

  try {
    if (process.platform === 'win32') {
      execFile('powershell', ['-Command', `(Get-Process -Id ${activeProcess.pid}).Resume()`], { timeout: 5000 }, () => {});
    } else {
      process.kill(activeProcess.pid, 'SIGCONT');
    }
    job.isProcessingPaused = false;
    const inputFileName = path.basename(job.inputVideoFilePath);
    broadcastProcessingLogEntryEmitted('info', `${inputFileName}: Retomado (PID ${activeProcess.pid})`, jobId);
    broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(job));
    return NextResponse.json({ message: 'Retomado' });
  } catch (error) {
    broadcastProcessingLogEntryEmitted('error', `Falha ao retomar processo PID ${activeProcess.pid}: ${error}`, jobId);
    return NextResponse.json({ error: 'Falha ao retomar' }, { status: 500 });
  }
}

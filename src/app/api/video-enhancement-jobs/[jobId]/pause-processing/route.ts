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

  if (!job || job.enhancementJobStatus !== 'actively_processing') {
    return NextResponse.json({ error: 'Nao pausavel' }, { status: 404 });
  }

  const activeProcess = getActiveProcessForJob(jobId);
  if (!activeProcess?.pid) {
    return NextResponse.json({ error: 'Nao pausavel' }, { status: 404 });
  }

  // On Windows, use pssuspend or nircmd; on Linux, use SIGSTOP
  // Simplified: use process kill with SIGSTOP on Linux
  try {
    if (process.platform === 'win32') {
      // Windows: suspend the process using PowerShell
      execFile('powershell', ['-Command', `(Get-Process -Id ${activeProcess.pid}).Suspend()`], { timeout: 5000 }, () => {});
    } else {
      process.kill(activeProcess.pid, 'SIGSTOP');
    }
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

import { NextRequest, NextResponse } from 'next/server';
import { findVideoEnhancementJobById } from '@/lib/application-state-persistence-manager';
import { startVideoEnhancementJobProcessing } from '@/lib/video-enhancement-processor';
import { broadcastProcessingLogEntryEmitted } from '@/lib/server-sent-events-broadcast-manager';
import path from 'node:path';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId: jobIdParam } = await params;
  const jobId = parseInt(jobIdParam, 10);
  const job = findVideoEnhancementJobById(jobId);

  if (!job || job.enhancementJobStatus !== 'ready_for_processing') {
    return NextResponse.json({ error: 'Job nao encontrado ou ja iniciado' }, { status: 404 });
  }

  const inputFileName = path.basename(job.inputVideoFilePath);
  broadcastProcessingLogEntryEmitted('info', `${inputFileName}: Iniciando processamento`, jobId);
  startVideoEnhancementJobProcessing(job);

  return NextResponse.json({ message: 'Iniciado' });
}

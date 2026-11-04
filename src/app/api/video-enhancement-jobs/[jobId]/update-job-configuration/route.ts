import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
import {
  findVideoEnhancementJobById,
  getDefaultOutputDirectoryPath,
  throttledAutoSaveApplicationState,
} from '@/lib/application-state-persistence-manager';
import { buildEnhancementJobSummaryForClient } from '@/lib/video-enhancement-processor';
import { broadcastVideoEnhancementJobStateUpdated } from '@/lib/server-sent-events-broadcast-manager';
import type { UpdateJobConfigurationRequestBody } from '@/types/video-enhancement-types';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId: jobIdParam } = await params;
  const jobId = parseInt(jobIdParam, 10);
  const job = findVideoEnhancementJobById(jobId);

  if (!job || job.enhancementJobStatus !== 'ready_for_processing') {
    return NextResponse.json({ error: 'Job nao encontrado ou ja iniciado' }, { status: 404 });
  }

  const updates: UpdateJobConfigurationRequestBody = await request.json();

  if (updates.targetOutputWidthPixels !== undefined) job.targetOutputWidthPixels = updates.targetOutputWidthPixels;
  if (updates.targetOutputHeightPixels !== undefined) job.targetOutputHeightPixels = updates.targetOutputHeightPixels;
  if (updates.targetOutputFramesPerSecond !== undefined) job.targetOutputFramesPerSecond = updates.targetOutputFramesPerSecond;
  if (updates.selectedUpscalingModelName !== undefined) job.selectedUpscalingModelName = updates.selectedUpscalingModelName;
  if (updates.videoSplitPartCount !== undefined) job.videoSplitPartCount = updates.videoSplitPartCount;
  if (updates.resolutionSelectionMode !== undefined) job.resolutionSelectionMode = updates.resolutionSelectionMode;
  if (updates.framerateSelectionMode !== undefined) job.framerateSelectionMode = updates.framerateSelectionMode;

  if (updates.outputVideoFilePath) {
    job.outputVideoFilePath = updates.outputVideoFilePath;
  } else {
    // Rebuild output name from updated config
    const parsedInput = path.parse(job.inputVideoFilePath);
    const labelParts: string[] = [];
    if (job.resolutionSelectionMode === 'multiplier' && job.targetOutputWidthPixels) {
      labelParts.push(`${job.targetOutputWidthPixels}x`);
    } else if (job.targetOutputWidthPixels && job.targetOutputHeightPixels) {
      labelParts.push(`${job.targetOutputWidthPixels}x${job.targetOutputHeightPixels}`);
    }
    if (job.framerateSelectionMode === 'multiplier' && job.targetOutputFramesPerSecond) {
      labelParts.push(`${job.targetOutputFramesPerSecond}xfps`);
    } else if (job.targetOutputFramesPerSecond) {
      labelParts.push(`${job.targetOutputFramesPerSecond}fps`);
    }
    const suffix = labelParts.length > 0 ? labelParts.join('_') : 'processed';
    const outputDir = getDefaultOutputDirectoryPath() || parsedInput.dir;
    job.outputVideoFilePath = path.join(outputDir, `${parsedInput.name} - ${suffix}${parsedInput.ext}`);
  }

  broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(job));
  throttledAutoSaveApplicationState();
  return NextResponse.json({ message: 'Atualizado' });
}

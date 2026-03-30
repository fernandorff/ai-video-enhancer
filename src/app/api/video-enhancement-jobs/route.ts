import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
import fs from 'node:fs';
import type { CreateVideoEnhancementJobsRequestBody, VideoEnhancementJob } from '@/types/video-enhancement-types';
import {
  getVideoEnhancementJobQueue,
  getNextAutoIncrementedJobId,
  addNewVideoEnhancementJobToQueue,
  getDefaultOutputDirectoryPath,
  throttledAutoSaveApplicationState,
} from '@/lib/application-state-persistence-manager';
import { extractVideoMetadataWithFfprobe } from '@/lib/video-metadata-analyzer';
import { buildEnhancementJobSummaryForClient } from '@/lib/video-enhancement-processor';

export async function GET() {
  const jobQueue = getVideoEnhancementJobQueue();
  const visibleJobs = jobQueue.filter((job) => !job.isChildSplitPart);
  const activeProcessingCount = jobQueue.filter(
    (job) => job.enhancementJobStatus === 'actively_processing' && !job.isProcessingPaused
  ).length;

  return NextResponse.json({
    jobs: visibleJobs.map(buildEnhancementJobSummaryForClient),
    activeProcessingCount,
    defaultOutputDirectoryPath: getDefaultOutputDirectoryPath(),
  });
}

export async function POST(request: NextRequest) {
  const body: CreateVideoEnhancementJobsRequestBody = await request.json();
  const createdJobs: VideoEnhancementJob[] = [];
  const defaultOutputDir = body.outputDirectoryPath || getDefaultOutputDirectoryPath();

  for (const videoFilePath of body.selectedVideoFilePaths) {
    if (!fs.existsSync(videoFilePath)) continue;

    const parsedPath = path.parse(videoFilePath);
    const videoMetadata = await extractVideoMetadataWithFfprobe(videoFilePath);

    // Build output filename with config label
    const fileNameLabelParts: string[] = [];
    if (body.resolutionSelectionMode === 'multiplier' && body.targetOutputWidthPixels) {
      fileNameLabelParts.push(`${body.targetOutputWidthPixels}x`);
    } else if (body.targetOutputWidthPixels && body.targetOutputHeightPixels) {
      fileNameLabelParts.push(`${body.targetOutputWidthPixels}x${body.targetOutputHeightPixels}`);
    }
    if (body.framerateSelectionMode === 'multiplier' && body.targetOutputFramesPerSecond) {
      fileNameLabelParts.push(`${body.targetOutputFramesPerSecond}xfps`);
    } else if (body.targetOutputFramesPerSecond) {
      fileNameLabelParts.push(`${body.targetOutputFramesPerSecond}fps`);
    }
    const outputSuffix = fileNameLabelParts.length > 0 ? fileNameLabelParts.join('_') : 'processed';
    const outputDirectory = defaultOutputDir || parsedPath.dir;
    const outputFilePath = path.join(outputDirectory, `${parsedPath.name} - ${outputSuffix}${parsedPath.ext}`);

    const newJobId = getNextAutoIncrementedJobId();
    const newJob: VideoEnhancementJob = {
      enhancementJobId: newJobId,
      inputVideoFilePath: videoFilePath,
      outputVideoFilePath: outputFilePath,
      enhancementJobStatus: 'ready_for_processing',
      inputVideoFileName: parsedPath.base,
      originalVideoWidthPixels: videoMetadata?.videoWidthPixels ?? 0,
      originalVideoHeightPixels: videoMetadata?.videoHeightPixels ?? 0,
      originalVideoFramesPerSecond: videoMetadata?.videoFramesPerSecond ?? 0,
      originalVideoDurationSeconds: videoMetadata?.videoDurationSeconds ?? 0,
      originalVideoCodecName: videoMetadata?.videoCodecName ?? '',
      targetOutputWidthPixels: body.targetOutputWidthPixels,
      targetOutputHeightPixels: body.targetOutputHeightPixels,
      targetOutputFramesPerSecond: body.targetOutputFramesPerSecond,
      resolutionSelectionMode: body.resolutionSelectionMode,
      framerateSelectionMode: body.framerateSelectionMode,
      selectedUpscalingModelName: body.selectedUpscalingModelName,
      videoSplitPartCount: Math.max(1, Math.min(4, body.videoSplitPartCount)),
      processingProgressPercent: 0,
      currentProcessedFrameNumber: 0,
      totalFrameCountToProcess: 0,
      currentProcessingFramesPerSecond: 0,
      estimatedTimeRemainingDisplay: '',
      elapsedProcessingTimeDisplay: '',
      currentProcessingStepLabel: '',
      currentProcessingStepNumber: 0,
      totalProcessingStepCount: 0,
      processingErrorMessage: '',
      videoSplitParts: [],
      outputVideoFileInfo: null,
      inputVideoFileInfo: videoMetadata,
      activeProcessId: null,
      isProcessingPaused: false,
      queuePositionIndex: getVideoEnhancementJobQueue().length,
      isChildSplitPart: false,
      splitPartIndex: 0,
      parentJobId: null,
      jobCreatedAtTimestamp: new Date().toISOString(),
      jobProcessingStartedAtTimestamp: '',
      jobCompletedAtTimestamp: '',
    };

    addNewVideoEnhancementJobToQueue(newJob);
    createdJobs.push(newJob);
  }

  throttledAutoSaveApplicationState();
  return NextResponse.json(createdJobs.map(buildEnhancementJobSummaryForClient), { status: 201 });
}

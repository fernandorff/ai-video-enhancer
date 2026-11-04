import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type {
  VideoEnhancementJob,
  VideoProcessingStep,
  VideoFileMetadata,
} from '@/types/video-enhancement-types';
import {
  VIDEO2X_EXECUTABLE_PATH,
  TEMPORARY_PROCESSING_DIRECTORY_NAME,
} from './enhancement-configuration-constants';
import {
  chooseVideo2xScaleFactor,
  didVideo2xStepSucceed,
  VIDEO2X_OUTPUT_LINE_SEPARATOR,
  VIDEO2X_OUTPUT_WRITTEN_MARKER,
} from './video2x-output-rules';
import { extractVideoMetadataWithFfprobe } from './video-metadata-analyzer';
import {
  mergeAudioAndSubtitlesFromOriginalVideo,
  splitVideoIntoEqualParts,
  concatenateProcessedVideoParts,
  cleanupTemporaryProcessingFiles,
} from './video-splitting-and-merging-service';
import {
  broadcastVideoEnhancementJobStateUpdated,
  broadcastProcessingLogEntryEmitted,
} from './server-sent-events-broadcast-manager';
import {
  findVideoEnhancementJobById,
  getVideoEnhancementJobQueue,
  getNextAutoIncrementedJobId,
  addNewVideoEnhancementJobToQueue,
  throttledAutoSaveApplicationState,
} from './application-state-persistence-manager';

const temporaryProcessingDirectoryPath = path.join(process.env.APPLICATION_DATA_DIRECTORY ?? process.cwd(), TEMPORARY_PROCESSING_DIRECTORY_NAME);

// Ensure temp directory exists
fs.mkdirSync(temporaryProcessingDirectoryPath, { recursive: true });

// ── Progress Parsing ────────────────────────────────────────────────────

const VIDEO2X_PROGRESS_OUTPUT_REGEX = /frame=(\d+)\/(\d+)\s+\((\d+\.\d+)%\);\s+fps=(\d+\.\d+);\s+elapsed=([^;]+);\s+remaining=(.*)/;

export function parseVideo2xProgressOutputLine(outputLine: string): {
  currentFrameNumber: number;
  totalFrameCount: number;
  progressPercent: number;
  processingFps: number;
  elapsedTimeDisplay: string;
  remainingTimeDisplay: string;
} | null {
  const progressMatch = VIDEO2X_PROGRESS_OUTPUT_REGEX.exec(outputLine);
  if (!progressMatch) return null;
  return {
    currentFrameNumber: parseInt(progressMatch[1], 10),
    totalFrameCount: parseInt(progressMatch[2], 10),
    progressPercent: parseFloat(progressMatch[3]),
    processingFps: parseFloat(progressMatch[4]),
    elapsedTimeDisplay: progressMatch[5].trim(),
    remainingTimeDisplay: progressMatch[6].trim(),
  };
}

// ── Processing Step Builder ─────────────────────────────────────────────

export function buildVideoProcessingStepsForJob(
  enhancementJob: VideoEnhancementJob,
  inputFilePath: string,
  jobUniqueIdentifier: string,
  videoMetadata: VideoFileMetadata
): VideoProcessingStep[] {
  const processingSteps: VideoProcessingStep[] = [];
  let currentInputFilePath = inputFilePath;

  // ── Resolve upscaling ──
  const targetWidth = enhancementJob.targetOutputWidthPixels;
  const targetHeight = enhancementJob.targetOutputHeightPixels;
  const resolutionMode = enhancementJob.resolutionSelectionMode;

  let resolvedTargetWidth = targetWidth;
  let resolvedTargetHeight = targetHeight;

  if (resolutionMode === 'multiplier' && targetWidth) {
    const scaleMultiplier = targetWidth;
    resolvedTargetWidth = videoMetadata.videoWidthPixels * scaleMultiplier;
    resolvedTargetHeight = videoMetadata.videoHeightPixels * scaleMultiplier;
  }

  const needsUpscaling = !!(
    resolvedTargetWidth && resolvedTargetHeight &&
    (videoMetadata.videoWidthPixels < resolvedTargetWidth || videoMetadata.videoHeightPixels < resolvedTargetHeight)
  );

  if (needsUpscaling && resolvedTargetWidth && resolvedTargetHeight) {
    const widthScaleRatio = resolvedTargetWidth / videoMetadata.videoWidthPixels;
    const video2xScaleFactor = chooseVideo2xScaleFactor(widthScaleRatio);

    let selectedModelName = enhancementJob.selectedUpscalingModelName;
    // realesrgan-plus and realesrgan-plus-anime only support 4x
    if ((selectedModelName === 'realesrgan-plus' || selectedModelName === 'realesrgan-plus-anime') && video2xScaleFactor !== 4) {
      selectedModelName = 'realesr-animevideov3';
    }

    const upscaledOutputFilePath = path.join(temporaryProcessingDirectoryPath, `${jobUniqueIdentifier}_upscaled.mkv`);

    processingSteps.push({
      processingStepLabel: `Upscale ${video2xScaleFactor}x (${selectedModelName})`,
      processingStepCommand: [
        VIDEO2X_EXECUTABLE_PATH,
        '-i', currentInputFilePath,
        '-o', upscaledOutputFilePath,
        '-p', 'realesrgan',
        '--realesrgan-model', selectedModelName,
        '-s', String(video2xScaleFactor),
        '-c', 'hevc_nvenc',
        '-e', 'preset=p4',
        '-e', 'cq=20',
        '-e', 'rc=vbr',
      ],
      processingStepOutputFilePath: upscaledOutputFilePath,
    });
    currentInputFilePath = upscaledOutputFilePath;
  }

  // ── Resolve frame interpolation ──
  const targetFps = enhancementJob.targetOutputFramesPerSecond;
  const fpsMode = enhancementJob.framerateSelectionMode;
  const currentFps = videoMetadata.videoFramesPerSecond || 24;

  let interpolationMultiplier = 0;

  if (fpsMode === 'multiplier' && targetFps) {
    interpolationMultiplier = targetFps;
  } else if (targetFps && targetFps > 0) {
    interpolationMultiplier = Math.max(2, Math.round(targetFps / currentFps));
  }

  if (interpolationMultiplier >= 2) {
    const interpolatedOutputFilePath = path.join(temporaryProcessingDirectoryPath, `${jobUniqueIdentifier}_interpolated.mkv`);
    const resultingFps = currentFps * interpolationMultiplier;

    processingSteps.push({
      processingStepLabel: `Interpolacao ${interpolationMultiplier}x -> ${resultingFps.toFixed(0)}fps (RIFE)`,
      processingStepCommand: [
        VIDEO2X_EXECUTABLE_PATH,
        '-i', currentInputFilePath,
        '-o', interpolatedOutputFilePath,
        '-p', 'rife',
        '--rife-model', 'rife-v4.6',
        '-m', String(interpolationMultiplier),
        '-c', 'hevc_nvenc',
        '-e', 'preset=p4',
        '-e', 'cq=20',
        '-e', 'rc=vbr',
      ],
      processingStepOutputFilePath: interpolatedOutputFilePath,
    });
  }

  return processingSteps;
}

// ── Job Summary Builder ─────────────────────────────────────────────────

export function buildEnhancementJobSummaryForClient(enhancementJob: VideoEnhancementJob): VideoEnhancementJob {
  const jobQueue = getVideoEnhancementJobQueue();
  const childSplitParts = enhancementJob.videoSplitPartCount > 1
    ? jobQueue
        .filter((j) => j.parentJobId === enhancementJob.enhancementJobId)
        .map((childJob) => ({
          enhancementJobId: childJob.enhancementJobId,
          inputVideoFileName: `Parte ${childJob.splitPartIndex + 1}`,
          enhancementJobStatus: childJob.enhancementJobStatus,
          currentProcessingStepLabel: childJob.currentProcessingStepLabel,
          currentProcessingStepNumber: childJob.currentProcessingStepNumber,
          totalProcessingStepCount: childJob.totalProcessingStepCount,
          processingProgressPercent: childJob.processingProgressPercent,
          currentProcessedFrameNumber: childJob.currentProcessedFrameNumber,
          totalFrameCountToProcess: childJob.totalFrameCountToProcess,
          currentProcessingFramesPerSecond: childJob.currentProcessingFramesPerSecond,
          elapsedProcessingTimeDisplay: childJob.elapsedProcessingTimeDisplay,
          estimatedTimeRemainingDisplay: childJob.estimatedTimeRemainingDisplay,
          processingErrorMessage: childJob.processingErrorMessage,
          activeProcessId: childJob.activeProcessId,
          isProcessingPaused: childJob.isProcessingPaused,
          isChildSplitPart: true as const,
          splitPartIndex: childJob.splitPartIndex,
        }))
    : [];

  return {
    ...enhancementJob,
    videoSplitParts: childSplitParts,
  };
}

// ── Job Execution Engine ────────────────────────────────────────────────

const activeProcessesByJobId = new Map<number, ChildProcess>();

export function startVideoEnhancementJobProcessing(enhancementJob: VideoEnhancementJob): void {
  enhancementJob.enhancementJobStatus = 'starting_initialization';
  broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(enhancementJob));

  if (enhancementJob.videoSplitPartCount > 1) {
    startSplitVideoEnhancementJob(enhancementJob);
  } else {
    runSingleVideoEnhancementJob(enhancementJob);
  }
}

async function runSingleVideoEnhancementJob(enhancementJob: VideoEnhancementJob): Promise<void> {
  const inputFileName = path.basename(enhancementJob.inputVideoFilePath);
  const jobUniqueId = `job${enhancementJob.enhancementJobId}`;

  try {
    broadcastProcessingLogEntryEmitted('info', `Analisando arquivo: ${inputFileName}`, enhancementJob.enhancementJobId);

    const videoMetadata = await extractVideoMetadataWithFfprobe(enhancementJob.inputVideoFilePath);
    if (!videoMetadata) {
      updateJobStatusWithError(enhancementJob, 'Falha ao analisar video com ffprobe');
      return;
    }

    const processingSteps = buildVideoProcessingStepsForJob(enhancementJob, enhancementJob.inputVideoFilePath, jobUniqueId, videoMetadata);

    if (processingSteps.length === 0) {
      broadcastProcessingLogEntryEmitted('warning', `${inputFileName}: Nada a processar (resolucao e fps ja atendem o alvo)`, enhancementJob.enhancementJobId);
      updateJobStatusWithError(enhancementJob, 'Nada a processar');
      return;
    }

    broadcastProcessingLogEntryEmitted('info', `${inputFileName}: Iniciando processamento (${processingSteps.length} etapa(s))`, enhancementJob.enhancementJobId);

    const totalStepCount = processingSteps.length;

    for (let stepIndex = 0; stepIndex < processingSteps.length; stepIndex++) {
      const currentStep = processingSteps[stepIndex];
      const stepNumber = stepIndex + 1;

      broadcastProcessingLogEntryEmitted('info', `${inputFileName}: Etapa ${stepNumber}/${totalStepCount} - ${currentStep.processingStepLabel}`, enhancementJob.enhancementJobId);

      const stepSucceeded = await executeVideoProcessingStep(enhancementJob, currentStep, stepNumber, totalStepCount);
      if (!stepSucceeded) return;

      const outputFileSizeBytes = fs.existsSync(currentStep.processingStepOutputFilePath) ? fs.statSync(currentStep.processingStepOutputFilePath).size : 0;
      const outputFileSizeMb = Math.round(outputFileSizeBytes / (1024 * 1024));
      broadcastProcessingLogEntryEmitted('success', `${inputFileName}: Etapa ${stepNumber}/${totalStepCount} concluida (${outputFileSizeMb} MB)`, enhancementJob.enhancementJobId);
    }

    // Merge audio/subtitles from original
    broadcastProcessingLogEntryEmitted('info', `${inputFileName}: Fazendo merge de audio e legendas do original...`, enhancementJob.enhancementJobId);
    enhancementJob.currentProcessingStepLabel = 'Merge audio/legendas';
    enhancementJob.processingProgressPercent = 95;
    broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(enhancementJob));

    const lastStepOutputPath = processingSteps[processingSteps.length - 1].processingStepOutputFilePath;
    const tempFinalPath = path.join(temporaryProcessingDirectoryPath, `${jobUniqueId}_final${path.extname(enhancementJob.outputVideoFilePath) || '.mkv'}`);
    let finalOutputPath = await mergeAudioAndSubtitlesFromOriginalVideo(lastStepOutputPath, enhancementJob.inputVideoFilePath, tempFinalPath);

    if (!finalOutputPath) {
      broadcastProcessingLogEntryEmitted('warning', `${inputFileName}: Merge de audio falhou, usando video sem audio`, enhancementJob.enhancementJobId);
      finalOutputPath = lastStepOutputPath;
    }

    // Move to final destination
    const destinationPath = enhancementJob.outputVideoFilePath;
    if (destinationPath && destinationPath !== finalOutputPath) {
      fs.mkdirSync(path.dirname(destinationPath), { recursive: true });
      if (fs.existsSync(destinationPath)) fs.unlinkSync(destinationPath);
      fs.renameSync(finalOutputPath, destinationPath);
      finalOutputPath = destinationPath;
    }

    // Cleanup temp files
    const tempFilesToCleanup = processingSteps
      .map((step) => step.processingStepOutputFilePath)
      .filter((p) => p !== finalOutputPath && fs.existsSync(p));
    cleanupTemporaryProcessingFiles(tempFilesToCleanup);

    // Mark completed
    const outputVideoMetadata = await extractVideoMetadataWithFfprobe(finalOutputPath);
    const fileSizeMb = fs.existsSync(finalOutputPath) ? Math.round(fs.statSync(finalOutputPath).size / (1024 * 1024)) : 0;
    const resolutionDisplay = outputVideoMetadata
      ? `${outputVideoMetadata.videoWidthPixels}x${outputVideoMetadata.videoHeightPixels} ${outputVideoMetadata.videoFramesPerSecond}fps`
      : '';

    broadcastProcessingLogEntryEmitted('success', `${inputFileName}: Concluido! ${resolutionDisplay} (${fileSizeMb} MB) -> ${finalOutputPath}`, enhancementJob.enhancementJobId);

    enhancementJob.enhancementJobStatus = 'completed_successfully';
    enhancementJob.processingProgressPercent = 100;
    enhancementJob.outputVideoFilePath = finalOutputPath;
    enhancementJob.outputVideoFileInfo = outputVideoMetadata;
    enhancementJob.jobCompletedAtTimestamp = new Date().toISOString();
    broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(enhancementJob));
    throttledAutoSaveApplicationState();

  } catch (unexpectedError) {
    broadcastProcessingLogEntryEmitted('error', `${inputFileName}: Erro inesperado: ${unexpectedError}`, enhancementJob.enhancementJobId);
    updateJobStatusWithError(enhancementJob, String(unexpectedError));
  }
}

function executeVideoProcessingStep(
  enhancementJob: VideoEnhancementJob,
  processingStep: VideoProcessingStep,
  stepNumber: number,
  totalStepCount: number
): Promise<boolean> {
  return new Promise((resolve) => {
    const inputFileName = path.basename(enhancementJob.inputVideoFilePath);

    enhancementJob.enhancementJobStatus = 'actively_processing';
    enhancementJob.currentProcessingStepLabel = processingStep.processingStepLabel;
    enhancementJob.currentProcessingStepNumber = stepNumber;
    enhancementJob.totalProcessingStepCount = totalStepCount;
    enhancementJob.processingProgressPercent = 0;
    broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(enhancementJob));

    const [executable, ...args] = processingStep.processingStepCommand;
    const spawnedProcess = spawn(executable, args, { stdio: ['ignore', 'pipe', 'pipe'] });

    activeProcessesByJobId.set(enhancementJob.enhancementJobId, spawnedProcess);
    enhancementJob.activeProcessId = spawnedProcess.pid ?? null;

    broadcastProcessingLogEntryEmitted('info', `${inputFileName}: Video2X iniciado (PID ${spawnedProcess.pid})`, enhancementJob.enhancementJobId);

    let lastProgressUpdateTimestamp = 0;
    let outputWasWritten = false;
    let processFailedToStart = false;

    // Without this listener a missing executable crashes the server and the job stays "processing" forever.
    spawnedProcess.on('error', (spawnError) => {
      processFailedToStart = true;
      activeProcessesByJobId.delete(enhancementJob.enhancementJobId);
      enhancementJob.activeProcessId = null;
      const errorMessage = `Nao foi possivel iniciar o Video2X em ${executable}: ${spawnError.message}`;
      broadcastProcessingLogEntryEmitted('error', `${inputFileName}: ${errorMessage}`, enhancementJob.enhancementJobId);
      updateJobStatusWithError(enhancementJob, errorMessage);
      resolve(false);
    });

    const handleOutputLine = (line: string) => {
      if (line.includes(VIDEO2X_OUTPUT_WRITTEN_MARKER)) outputWasWritten = true;
      const progressData = parseVideo2xProgressOutputLine(line.trim());
      if (progressData && Date.now() - lastProgressUpdateTimestamp > 500) {
        enhancementJob.processingProgressPercent = progressData.progressPercent;
        enhancementJob.currentProcessedFrameNumber = progressData.currentFrameNumber;
        enhancementJob.totalFrameCountToProcess = progressData.totalFrameCount;
        enhancementJob.currentProcessingFramesPerSecond = progressData.processingFps;
        enhancementJob.elapsedProcessingTimeDisplay = progressData.elapsedTimeDisplay;
        enhancementJob.estimatedTimeRemainingDisplay = progressData.remainingTimeDisplay;
        broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(enhancementJob));
        throttledAutoSaveApplicationState();
        lastProgressUpdateTimestamp = Date.now();
      }
    };

    // Read stdout line by line
    let stdoutBuffer = '';
    spawnedProcess.stdout?.on('data', (chunk: Buffer) => {
      stdoutBuffer += chunk.toString();
      const lines = stdoutBuffer.split(VIDEO2X_OUTPUT_LINE_SEPARATOR);
      stdoutBuffer = lines.pop() ?? '';
      for (const line of lines) handleOutputLine(line);
    });

    let stderrBuffer = '';
    spawnedProcess.stderr?.on('data', (chunk: Buffer) => {
      stderrBuffer += chunk.toString();
      const lines = stderrBuffer.split(VIDEO2X_OUTPUT_LINE_SEPARATOR);
      stderrBuffer = lines.pop() ?? '';
      for (const line of lines) handleOutputLine(line);
    });

    spawnedProcess.on('close', (exitCode) => {
      if (processFailedToStart) return;
      handleOutputLine(stdoutBuffer);
      handleOutputLine(stderrBuffer);
      activeProcessesByJobId.delete(enhancementJob.enhancementJobId);
      enhancementJob.activeProcessId = null;

      if (enhancementJob.enhancementJobStatus === 'cancelled_by_user') {
        broadcastProcessingLogEntryEmitted('warning', `${inputFileName}: Cancelado pelo usuario`, enhancementJob.enhancementJobId);
        resolve(false);
        return;
      }

      if (!didVideo2xStepSucceed(exitCode, outputWasWritten)) {
        broadcastProcessingLogEntryEmitted('error', `${inputFileName}: Video2X falhou com codigo ${exitCode}`, enhancementJob.enhancementJobId);
        updateJobStatusWithError(enhancementJob, `Video2X falhou (codigo ${exitCode})`);
        resolve(false);
        return;
      }

      if (!fs.existsSync(processingStep.processingStepOutputFilePath) || fs.statSync(processingStep.processingStepOutputFilePath).size < 1024) {
        broadcastProcessingLogEntryEmitted('error', `${inputFileName}: Arquivo de saida invalido ou vazio`, enhancementJob.enhancementJobId);
        updateJobStatusWithError(enhancementJob, 'Saida invalida');
        resolve(false);
        return;
      }

      resolve(true);
    });
  });
}

async function startSplitVideoEnhancementJob(parentJob: VideoEnhancementJob): Promise<void> {
  const inputFileName = path.basename(parentJob.inputVideoFilePath);
  const splitCount = parentJob.videoSplitPartCount;
  const jobUniqueId = `job${parentJob.enhancementJobId}`;

  parentJob.enhancementJobStatus = 'actively_processing';
  parentJob.currentProcessingStepLabel = `Dividindo em ${splitCount} partes...`;
  broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(parentJob));

  broadcastProcessingLogEntryEmitted('info', `${inputFileName}: Dividindo video em ${splitCount} partes...`, parentJob.enhancementJobId);

  const splitPartDirectory = path.join(temporaryProcessingDirectoryPath, jobUniqueId);
  const splitPartFilePaths = await splitVideoIntoEqualParts(parentJob.inputVideoFilePath, splitCount, splitPartDirectory);

  if (splitPartFilePaths.length !== splitCount) {
    broadcastProcessingLogEntryEmitted('error', `${inputFileName}: Falha ao dividir video com ffmpeg`, parentJob.enhancementJobId);
    updateJobStatusWithError(parentJob, 'Falha ao dividir video');
    return;
  }

  broadcastProcessingLogEntryEmitted('success', `${inputFileName}: Video dividido em ${splitCount} partes com sucesso`, parentJob.enhancementJobId);

  parentJob.currentProcessingStepLabel = `Processando ${splitCount} partes...`;

  // Create child jobs for each part
  const childJobs: VideoEnhancementJob[] = [];
  for (let partIndex = 0; partIndex < splitPartFilePaths.length; partIndex++) {
    const partVideoMetadata = await extractVideoMetadataWithFfprobe(splitPartFilePaths[partIndex]);
    const childJobId = getNextAutoIncrementedJobId();

    const childJob: VideoEnhancementJob = {
      enhancementJobId: childJobId,
      inputVideoFilePath: splitPartFilePaths[partIndex],
      outputVideoFilePath: '',
      enhancementJobStatus: 'queued_waiting_to_start',
      inputVideoFileName: `Parte ${partIndex + 1}`,
      originalVideoWidthPixels: partVideoMetadata?.videoWidthPixels ?? 0,
      originalVideoHeightPixels: partVideoMetadata?.videoHeightPixels ?? 0,
      originalVideoFramesPerSecond: partVideoMetadata?.videoFramesPerSecond ?? 0,
      originalVideoDurationSeconds: partVideoMetadata?.videoDurationSeconds ?? 0,
      originalVideoCodecName: partVideoMetadata?.videoCodecName ?? '',
      targetOutputWidthPixels: parentJob.targetOutputWidthPixels,
      targetOutputHeightPixels: parentJob.targetOutputHeightPixels,
      targetOutputFramesPerSecond: parentJob.targetOutputFramesPerSecond,
      resolutionSelectionMode: parentJob.resolutionSelectionMode,
      framerateSelectionMode: parentJob.framerateSelectionMode,
      selectedUpscalingModelName: parentJob.selectedUpscalingModelName,
      videoSplitPartCount: 1,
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
      inputVideoFileInfo: partVideoMetadata,
      activeProcessId: null,
      isProcessingPaused: false,
      queuePositionIndex: 0,
      isChildSplitPart: true,
      splitPartIndex: partIndex,
      parentJobId: parentJob.enhancementJobId,
      jobCreatedAtTimestamp: new Date().toISOString(),
      jobProcessingStartedAtTimestamp: '',
      jobCompletedAtTimestamp: '',
    };

    addNewVideoEnhancementJobToQueue(childJob);
    childJobs.push(childJob);
  }

  broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(parentJob));

  // Start all child parts
  for (const childJob of childJobs) {
    runChildSplitPartJob(childJob, parentJob.enhancementJobId);
  }
}

async function runChildSplitPartJob(childJob: VideoEnhancementJob, parentJobId: number): Promise<void> {
  const partLabel = `Parte ${childJob.splitPartIndex + 1}`;

  try {
    const videoMetadata = await extractVideoMetadataWithFfprobe(childJob.inputVideoFilePath);
    if (!videoMetadata) {
      updateJobStatusWithError(childJob, 'Falha ao analisar parte');
      checkAndHandleParentJobCompletion(parentJobId);
      return;
    }

    const jobUniqueId = `job${childJob.enhancementJobId}`;
    const processingSteps = buildVideoProcessingStepsForJob(childJob, childJob.inputVideoFilePath, jobUniqueId, videoMetadata);

    if (processingSteps.length === 0) {
      broadcastProcessingLogEntryEmitted('warning', `${partLabel}: Nada a processar`, parentJobId);
      updateJobStatusWithError(childJob, 'Nada a processar');
      checkAndHandleParentJobCompletion(parentJobId);
      return;
    }

    broadcastProcessingLogEntryEmitted('info', `${partLabel}: Iniciando processamento (${processingSteps.length} etapa(s))`, parentJobId);

    for (let stepIndex = 0; stepIndex < processingSteps.length; stepIndex++) {
      const stepSucceeded = await executeVideoProcessingStep(childJob, processingSteps[stepIndex], stepIndex + 1, processingSteps.length);
      if (!stepSucceeded) {
        checkAndHandleParentJobCompletion(parentJobId);
        return;
      }

      const outputSizeMb = fs.existsSync(processingSteps[stepIndex].processingStepOutputFilePath)
        ? Math.round(fs.statSync(processingSteps[stepIndex].processingStepOutputFilePath).size / (1024 * 1024))
        : 0;
      broadcastProcessingLogEntryEmitted('success', `${partLabel}: Etapa ${stepIndex + 1}/${processingSteps.length} concluida (${outputSizeMb} MB)`, parentJobId);
    }

    // Part completed
    childJob.outputVideoFilePath = processingSteps[processingSteps.length - 1].processingStepOutputFilePath;
    childJob.enhancementJobStatus = 'completed_successfully';
    childJob.processingProgressPercent = 100;
    childJob.jobCompletedAtTimestamp = new Date().toISOString();

    broadcastProcessingLogEntryEmitted('success', `${partLabel}: Processamento completo!`, parentJobId);
    broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(childJob));
    throttledAutoSaveApplicationState();

    checkAndHandleParentJobCompletion(parentJobId);
  } catch (error) {
    broadcastProcessingLogEntryEmitted('error', `${partLabel}: Erro inesperado: ${error}`, parentJobId);
    updateJobStatusWithError(childJob, String(error));
    checkAndHandleParentJobCompletion(parentJobId);
  }
}

async function checkAndHandleParentJobCompletion(parentJobId: number): Promise<void> {
  const parentJob = findVideoEnhancementJobById(parentJobId);
  if (!parentJob || parentJob.enhancementJobStatus === 'completed_successfully') return;

  const jobQueue = getVideoEnhancementJobQueue();
  const childJobs = jobQueue.filter((j) => j.parentJobId === parentJobId);
  if (childJobs.length === 0) return;

  const allChildrenCompleted = childJobs.every((c) => c.enhancementJobStatus === 'completed_successfully');
  const anyChildFailed = childJobs.some((c) => c.enhancementJobStatus === 'failed_with_error');

  if (anyChildFailed) {
    updateJobStatusWithError(parentJob, 'Uma ou mais partes falharam');
    return;
  }

  if (!allChildrenCompleted) return;

  // All parts complete — join them
  const inputFileName = path.basename(parentJob.inputVideoFilePath);
  broadcastProcessingLogEntryEmitted('success', `${inputFileName}: Todas as ${childJobs.length} partes concluidas! Iniciando juncao...`, parentJobId);

  parentJob.currentProcessingStepLabel = 'Juntando partes...';
  parentJob.processingProgressPercent = 95;
  broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(parentJob));

  const sortedChildJobs = childJobs.sort((a, b) => a.splitPartIndex - b.splitPartIndex);
  const partOutputPaths = sortedChildJobs.map((c) => c.outputVideoFilePath).filter((p) => p && fs.existsSync(p));

  if (partOutputPaths.length !== childJobs.length) {
    updateJobStatusWithError(parentJob, `Arquivos de partes nao encontrados (${partOutputPaths.length}/${childJobs.length})`);
    return;
  }

  const splitPartDirectory = path.join(temporaryProcessingDirectoryPath, `job${parentJobId}`);
  const concatenatedPath = await concatenateProcessedVideoParts(partOutputPaths, splitPartDirectory);

  if (!concatenatedPath) {
    updateJobStatusWithError(parentJob, 'Falha ao juntar partes');
    return;
  }

  // Merge audio from original
  const finalDestination = parentJob.outputVideoFilePath || path.join(temporaryProcessingDirectoryPath, `job${parentJobId}_joined.mkv`);
  const mergedPath = await mergeAudioAndSubtitlesFromOriginalVideo(concatenatedPath, parentJob.inputVideoFilePath, finalDestination);
  const finalPath = mergedPath ?? concatenatedPath;

  // Cleanup part files
  const filesToCleanup: string[] = [];
  for (const childJob of childJobs) {
    if (childJob.inputVideoFilePath && childJob.inputVideoFilePath.includes(temporaryProcessingDirectoryPath)) {
      filesToCleanup.push(childJob.inputVideoFilePath);
    }
    if (childJob.outputVideoFilePath) {
      filesToCleanup.push(childJob.outputVideoFilePath);
    }
    const childUid = `job${childJob.enhancementJobId}`;
    filesToCleanup.push(path.join(temporaryProcessingDirectoryPath, `${childUid}_upscaled.mkv`));
    filesToCleanup.push(path.join(temporaryProcessingDirectoryPath, `${childUid}_interpolated.mkv`));
  }
  if (concatenatedPath !== finalPath) filesToCleanup.push(concatenatedPath);
  cleanupTemporaryProcessingFiles(filesToCleanup.filter((f) => f !== finalPath));

  const outputMetadata = await extractVideoMetadataWithFfprobe(finalPath);
  const fileSizeMb = fs.existsSync(finalPath) ? Math.round(fs.statSync(finalPath).size / (1024 * 1024)) : 0;
  const resDisplay = outputMetadata ? `${outputMetadata.videoWidthPixels}x${outputMetadata.videoHeightPixels} ${outputMetadata.videoFramesPerSecond}fps` : '';

  broadcastProcessingLogEntryEmitted('success', `${inputFileName}: Concluido! ${resDisplay} (${fileSizeMb} MB) -> ${finalPath}`, parentJobId);

  parentJob.enhancementJobStatus = 'completed_successfully';
  parentJob.processingProgressPercent = 100;
  parentJob.outputVideoFilePath = finalPath;
  parentJob.outputVideoFileInfo = outputMetadata;
  parentJob.jobCompletedAtTimestamp = new Date().toISOString();
  broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(parentJob));
  throttledAutoSaveApplicationState();
}

function updateJobStatusWithError(enhancementJob: VideoEnhancementJob, errorMessage: string): void {
  enhancementJob.enhancementJobStatus = 'failed_with_error';
  enhancementJob.processingErrorMessage = errorMessage;
  broadcastVideoEnhancementJobStateUpdated(buildEnhancementJobSummaryForClient(enhancementJob));
  throttledAutoSaveApplicationState();
}

export function cancelRunningVideoEnhancementProcess(jobId: number): boolean {
  const runningProcess = activeProcessesByJobId.get(jobId);
  if (runningProcess) {
    try {
      runningProcess.kill('SIGKILL');
    } catch {
      try { runningProcess.kill(); } catch { /* ignore */ }
    }
    activeProcessesByJobId.delete(jobId);
    return true;
  }
  return false;
}

export function getActiveProcessForJob(jobId: number): ChildProcess | undefined {
  return activeProcessesByJobId.get(jobId);
}

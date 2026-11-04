import type { VideoFileMetadata, VideoEnhancementJob } from '@/types/video-enhancement-types';

export function formatFileSizeBytesToHumanReadable(fileSizeInBytes: number): string {
  if (!fileSizeInBytes || fileSizeInBytes === 0) return '0 B';
  if (fileSizeInBytes >= 1024 * 1024 * 1024) {
    return (fileSizeInBytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
  }
  if (fileSizeInBytes >= 1024 * 1024) {
    return Math.round(fileSizeInBytes / (1024 * 1024)) + ' MB';
  }
  if (fileSizeInBytes >= 1024) {
    return Math.round(fileSizeInBytes / 1024) + ' KB';
  }
  return fileSizeInBytes + ' B';
}

export function formatDurationSecondsToTimestamp(durationInSeconds: number): string {
  if (!durationInSeconds || durationInSeconds < 0) return '00:00:00';
  const hoursComponent = Math.floor(durationInSeconds / 3600);
  const minutesComponent = Math.floor((durationInSeconds % 3600) / 60);
  const secondsComponent = Math.floor(durationInSeconds % 60);
  return [hoursComponent, minutesComponent, secondsComponent]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
}

export function formatVideoResolutionInfoDisplay(videoMetadata: VideoFileMetadata | null): string {
  if (!videoMetadata) return '';
  const displayParts: string[] = [];
  if (videoMetadata.videoWidthPixels && videoMetadata.videoHeightPixels) {
    displayParts.push(`${videoMetadata.videoWidthPixels}x${videoMetadata.videoHeightPixels}`);
  }
  if (videoMetadata.videoFramesPerSecond) {
    displayParts.push(`${videoMetadata.videoFramesPerSecond}fps`);
  }
  if (videoMetadata.videoCodecName) {
    displayParts.push(videoMetadata.videoCodecName);
  }
  return displayParts.join(' ');
}

export function formatJobSourceToTargetTransformation(enhancementJob: VideoEnhancementJob): string {
  const sourceDisplayParts: string[] = [];
  const targetDisplayParts: string[] = [];

  if (enhancementJob.inputVideoFileInfo) {
    const sourceInfo = enhancementJob.inputVideoFileInfo;
    if (sourceInfo.videoWidthPixels && sourceInfo.videoHeightPixels) {
      sourceDisplayParts.push(`${sourceInfo.videoWidthPixels}x${sourceInfo.videoHeightPixels}`);
    }
    if (sourceInfo.videoFramesPerSecond) {
      sourceDisplayParts.push(`${sourceInfo.videoFramesPerSecond}fps`);
    }
  }

  if (enhancementJob.resolutionSelectionMode === 'multiplier' && enhancementJob.targetOutputWidthPixels) {
    targetDisplayParts.push(`${enhancementJob.targetOutputWidthPixels}x`);
  } else if (enhancementJob.targetOutputWidthPixels && enhancementJob.targetOutputHeightPixels) {
    targetDisplayParts.push(`${enhancementJob.targetOutputWidthPixels}x${enhancementJob.targetOutputHeightPixels}`);
  }
  if (enhancementJob.framerateSelectionMode === 'multiplier' && enhancementJob.targetOutputFramesPerSecond) {
    targetDisplayParts.push(`${enhancementJob.targetOutputFramesPerSecond}x fps`);
  } else if (enhancementJob.targetOutputFramesPerSecond) {
    targetDisplayParts.push(`${enhancementJob.targetOutputFramesPerSecond}fps`);
  }

  if (sourceDisplayParts.length && targetDisplayParts.length) {
    return `${sourceDisplayParts.join(' ')} \u2192 ${targetDisplayParts.join(' ')}`;
  }
  return targetDisplayParts.join(' ') || sourceDisplayParts.join(' ');
}

export function formatGpuProcessResourceUsageDisplay(processInfo: {
  gpuSmUtilization: string;
  gpuMemoryUtilization: string;
  gpuEncoderUtilization: string;
  cpuUtilizationPercent: string;
  ramUsedMegabytesDisplay: string;
}): string {
  const gpuDisplay = processInfo.gpuSmUtilization ?? '-%';
  const memDisplay = processInfo.gpuMemoryUtilization ?? '-%';
  const encDisplay = processInfo.gpuEncoderUtilization ?? '-%';
  const cpuDisplay = processInfo.cpuUtilizationPercent ?? '-%';
  const ramDisplay = processInfo.ramUsedMegabytesDisplay ?? '- MB';
  return `GPU: ${gpuDisplay} | Mem: ${memDisplay} | Enc: ${encDisplay} | CPU: ${cpuDisplay} | RAM: ${ramDisplay}`;
}

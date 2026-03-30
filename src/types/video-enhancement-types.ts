// ─── Enhancement Job Types ──────────────────────────────────────────────

export interface VideoEnhancementJob {
  enhancementJobId: number;
  inputVideoFilePath: string;
  outputVideoFilePath: string;
  enhancementJobStatus: VideoEnhancementJobStatus;
  inputVideoFileName: string;
  originalVideoWidthPixels: number;
  originalVideoHeightPixels: number;
  originalVideoFramesPerSecond: number;
  originalVideoDurationSeconds: number;
  originalVideoCodecName: string;
  targetOutputWidthPixels: number | null;
  targetOutputHeightPixels: number | null;
  targetOutputFramesPerSecond: number | null;
  resolutionSelectionMode: ResolutionSelectionMode;
  framerateSelectionMode: FramerateSelectionMode;
  selectedUpscalingModelName: string;
  videoSplitPartCount: number;
  processingProgressPercent: number;
  currentProcessedFrameNumber: number;
  totalFrameCountToProcess: number;
  currentProcessingFramesPerSecond: number;
  estimatedTimeRemainingDisplay: string;
  elapsedProcessingTimeDisplay: string;
  currentProcessingStepLabel: string;
  currentProcessingStepNumber: number;
  totalProcessingStepCount: number;
  processingErrorMessage: string;
  videoSplitParts: VideoEnhancementJobSplitPart[];
  outputVideoFileInfo: VideoFileMetadata | null;
  inputVideoFileInfo: VideoFileMetadata | null;
  activeProcessId: number | null;
  isProcessingPaused: boolean;
  queuePositionIndex: number;
  isChildSplitPart: boolean;
  splitPartIndex: number;
  parentJobId: number | null;
  jobCreatedAtTimestamp: string;
  jobProcessingStartedAtTimestamp: string;
  jobCompletedAtTimestamp: string;
}

export type VideoEnhancementJobStatus =
  | 'ready_for_processing'
  | 'queued_waiting_to_start'
  | 'starting_initialization'
  | 'actively_processing'
  | 'completed_successfully'
  | 'failed_with_error'
  | 'cancelled_by_user'
  | 'paused_by_user';

export interface VideoEnhancementJobSplitPart {
  enhancementJobId: number;
  inputVideoFileName: string;
  enhancementJobStatus: VideoEnhancementJobStatus;
  currentProcessingStepLabel: string;
  currentProcessingStepNumber: number;
  totalProcessingStepCount: number;
  processingProgressPercent: number;
  currentProcessedFrameNumber: number;
  totalFrameCountToProcess: number;
  currentProcessingFramesPerSecond: number;
  elapsedProcessingTimeDisplay: string;
  estimatedTimeRemainingDisplay: string;
  processingErrorMessage: string;
  activeProcessId: number | null;
  isProcessingPaused: boolean;
  isChildSplitPart: true;
  splitPartIndex: number;
}

// ─── Hardware Monitoring Types ──────────────────────────────────────────

export interface HardwareResourceStats {
  gpuDeviceName: string;
  gpuUtilizationPercent: string;
  gpuMemoryUsedDisplay: string;
  gpuMemoryTotalDisplay: string;
  gpuTemperatureCelsius: string;
  gpuPowerDrawWatts: string;
  cpuUtilizationPercent: string;
  systemRamUsedDisplay: string;
  systemRamTotalDisplay: string;
  systemRamUtilizationPercent: string;
  activeGpuProcesses: Record<string, GpuActiveProcessInfo>;
}

export interface GpuActiveProcessInfo {
  gpuSmUtilization: string;
  gpuMemoryUtilization: string;
  gpuEncoderUtilization: string;
  cpuUtilizationPercent: string;
  ramUsedMegabytesDisplay: string;
}

// ─── Application Settings Types ─────────────────────────────────────────

export interface ApplicationSettings {
  defaultOutputDirectoryPath: string;
  lastBrowsedDirectoryPath: string;
  maximumParallelProcessingJobs: number;
  applicationThemePreference: 'dark' | 'light';
}

// ─── Video Metadata Types ───────────────────────────────────────────────

export interface VideoFileMetadata {
  videoWidthPixels: number;
  videoHeightPixels: number;
  videoFramesPerSecond: number;
  videoCodecName: string;
  videoDurationSeconds: number;
  videoFileSizeBytes: number;
  audioCodecName: string;
  subtitleTrackCount: number;
}

// ─── File System Types ──────────────────────────────────────────────────

export interface FileSystemDirectoryEntry {
  entryName: string;
  entryFullPath: string;
  entryIsDirectory: boolean;
  entryIsVideoFile: boolean;
  entryFileSizeBytes: number;
}

export interface DirectoryBrowseResult {
  currentDirectoryPath: string;
  parentDirectoryPath: string;
  directoryEntries: FileSystemDirectoryEntry[];
}

export interface SystemDriveInfo {
  driveLetter: string;
  driveRootPath: string;
}

export interface ScannedVideoFileEntry {
  videoFilePath: string;
  videoFileName: string;
  videoFileInfo: VideoFileMetadata | null;
}

// ─── SSE Event Types ────────────────────────────────────────────────────

export interface ServerSentEventJobStateUpdated {
  eventType: 'video_enhancement_job_state_updated';
  updatedJobData: VideoEnhancementJob;
}

export interface ServerSentEventLogEntryEmitted {
  eventType: 'processing_log_entry_emitted';
  logEntryTimestamp: string;
  logEntryLevel: 'info' | 'success' | 'warning' | 'error';
  logEntryMessage: string;
  relatedEnhancementJobId: number | null;
}

export interface ServerSentEventHardwareStatsUpdated {
  eventType: 'hardware_resource_stats_updated';
  hardwareStats: HardwareResourceStats;
}

export interface ServerSentEventHeartbeat {
  eventType: 'connection_heartbeat_ping';
  serverTimestamp: string;
}

export type ServerSentEventPayload =
  | ServerSentEventJobStateUpdated
  | ServerSentEventLogEntryEmitted
  | ServerSentEventHardwareStatsUpdated
  | ServerSentEventHeartbeat;

// ─── Configuration Types ────────────────────────────────────────────────

export type ResolutionSelectionMode = 'keep_original' | 'multiplier' | 'preset' | 'custom_dimensions';
export type FramerateSelectionMode = 'keep_original' | 'multiplier' | 'preset' | 'custom_framerate';

export interface ResolutionPresetOption {
  presetValue: string;
  presetDisplayLabel: string;
  presetWidthPixels: number;
  presetHeightPixels: number;
}

export interface FrameratePresetOption {
  presetFramesPerSecond: number;
  presetDisplayLabel: string;
}

export interface ResolutionMultiplierOption {
  multiplierValue: number;
  multiplierDisplayLabel: string;
}

export interface FramerateMultiplierOption {
  multiplierValue: number;
  multiplierDisplayLabel: string;
}

export interface UpscalingModelConfiguration {
  modelIdentifierValue: string;
  modelDisplayName: string;
  modelDescriptionTooltip: string;
  supportedScaleFactors: number[];
  estimatedRelativeSpeed: 'fast' | 'medium' | 'slow';
}

export interface VideoSplitCountOption {
  splitCountValue: number;
  splitCountDisplayLabel: string;
  splitCountDescriptionTooltip: string;
}

export interface EnhancementJobStatusStyleConfiguration {
  statusBackgroundColorClass: string;
  statusTextColorClass: string;
}

// ─── Processing Step Types (internal, server-side) ──────────────────────

export interface VideoProcessingStep {
  processingStepLabel: string;
  processingStepCommand: string[];
  processingStepOutputFilePath: string;
}

// ─── Job Creation Request Types ─────────────────────────────────────────

export interface CreateVideoEnhancementJobsRequestBody {
  selectedVideoFilePaths: string[];
  targetOutputWidthPixels: number | null;
  targetOutputHeightPixels: number | null;
  targetOutputFramesPerSecond: number | null;
  resolutionSelectionMode: ResolutionSelectionMode;
  framerateSelectionMode: FramerateSelectionMode;
  selectedUpscalingModelName: string;
  videoSplitPartCount: number;
  outputDirectoryPath: string;
}

export interface UpdateJobConfigurationRequestBody {
  targetOutputWidthPixels?: number | null;
  targetOutputHeightPixels?: number | null;
  targetOutputFramesPerSecond?: number | null;
  resolutionSelectionMode?: ResolutionSelectionMode;
  framerateSelectionMode?: FramerateSelectionMode;
  selectedUpscalingModelName?: string;
  videoSplitPartCount?: number;
  outputVideoFilePath?: string;
}

// ─── Application State Persistence Types ────────────────────────────────

export interface PersistedApplicationState {
  currentAutoIncrementJobId: number;
  maximumParallelProcessingJobs: number;
  defaultOutputDirectoryPath: string;
  lastBrowsedDirectoryPath: string;
  applicationThemePreference: 'dark' | 'light';
  videoEnhancementJobQueue: PersistedVideoEnhancementJob[];
}

export type PersistedVideoEnhancementJob = Omit<VideoEnhancementJob, 'activeProcessId'>;

// ─── Default Configuration State (client-side) ─────────────────────────

export interface DefaultEnhancementConfigurationState {
  resolutionSelectionMode: ResolutionSelectionMode;
  resolutionMultiplierValue: string;
  resolutionPresetValue: string;
  customResolutionWidthPixels: number;
  customResolutionHeightPixels: number;
  framerateSelectionMode: FramerateSelectionMode;
  framerateMultiplierValue: number;
  frameratePresetValue: number;
  customFramerateValue: number;
  selectedUpscalingModelName: string;
  videoSplitPartCount: number;
  outputDirectoryPath: string;
}

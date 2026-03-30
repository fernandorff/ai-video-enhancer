# AI Video Enhancer — Next.js + Electron Migration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate the AI Video Enhancer from Flask+React to Next.js 16 + Electron + shadcn/ui, preserving all features.

**Architecture:** Next.js standalone server running inside Electron. Route Handlers replace Flask endpoints. SSE replaces Socket.IO. shadcn/ui replaces custom React components. child_process replaces Python subprocess.

**Tech Stack:** Next.js 16, TypeScript, shadcn/ui, Tailwind CSS, Electron, electron-builder, SSE (Server-Sent Events)

**Spec:** `docs/superpowers/specs/2026-03-30-nextjs-electron-migration-design.md`

---

## Task 1: Scaffold Next.js Project with TypeScript, Tailwind, and shadcn/ui

**Files:**
- Create: `src/` directory structure
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `components.json`

- [ ] **Step 1: Create Next.js project inside a new `nextjs-app` folder**

Run from `ai-video-enhancer/`:
```bash
npx create-next-app@latest nextjs-app --typescript --tailwind --eslint --app --src-dir --no-import-alias --no-turbopack
```

When prompted:
- Would you like to use Tailwind CSS? **Yes**
- Would you like your code inside a `src/` directory? **Yes**
- Would you like to use App Router? **Yes**

- [ ] **Step 2: Move nextjs-app contents to project root**

```bash
# Move all contents from nextjs-app/ to project root, replacing old structure
# Keep backend/ and frontend/ intact for reference during migration
cp -r nextjs-app/* .
cp nextjs-app/.* . 2>/dev/null
rm -rf nextjs-app
```

- [ ] **Step 3: Configure Next.js for standalone output**

Update `next.config.ts`:
```typescript
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  // Needed for Electron - allow all file system operations server-side
  serverExternalPackages: [],
};

export default nextConfig;
```

- [ ] **Step 4: Initialize shadcn/ui**

```bash
npx shadcn@latest init
```

When prompted:
- Style: **Default**
- Base color: **Zinc**
- CSS variables: **Yes**

- [ ] **Step 5: Install shadcn/ui components needed for the app**

```bash
npx shadcn@latest add button card select dialog scroll-area badge progress separator tooltip dropdown-menu
```

- [ ] **Step 6: Verify build works**

```bash
npm run build
```
Expected: Build succeeds with standalone output in `.next/standalone/`

- [ ] **Step 7: Commit scaffold**

```bash
git add -A
git commit -m "feat: scaffold Next.js 16 project with TypeScript, Tailwind, and shadcn/ui"
```

---

## Task 2: Define All TypeScript Type Definitions

**Files:**
- Create: `src/types/video-enhancement-types.ts`

- [ ] **Step 1: Create the types file with all interfaces**

Create `src/types/video-enhancement-types.ts`:
```typescript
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
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```
Expected: No type errors.

- [ ] **Step 3: Commit types**

```bash
git add src/types/video-enhancement-types.ts
git commit -m "feat: define all TypeScript type definitions for video enhancement app"
```

---

## Task 3: Create Enhancement Configuration Constants

**Files:**
- Create: `src/lib/enhancement-configuration-constants.ts`

- [ ] **Step 1: Create the constants file**

Create `src/lib/enhancement-configuration-constants.ts`:
```typescript
import type {
  ResolutionPresetOption,
  ResolutionMultiplierOption,
  FrameratePresetOption,
  FramerateMultiplierOption,
  UpscalingModelConfiguration,
  VideoSplitCountOption,
  EnhancementJobStatusStyleConfiguration,
  VideoEnhancementJobStatus,
  DefaultEnhancementConfigurationState,
} from '@/types/video-enhancement-types';

export const SUPPORTED_VIDEO_FILE_EXTENSIONS: ReadonlySet<string> = new Set([
  '.mkv', '.mp4', '.avi', '.webm', '.mov', '.m4v',
]);

export const VIDEO2X_EXECUTABLE_PATH = String.raw`C:\tools\video2x\video2x.exe`;

export const TEMPORARY_PROCESSING_DIRECTORY_NAME = 'temp_processing';

export const APPLICATION_STATE_FILE_NAME = 'application-state.json';

export const RESOLUTION_SELECTION_MODE_OPTIONS = [
  { value: 'keep_original' as const, label: 'Manter original' },
  { value: 'multiplier' as const, label: 'Multiplicador' },
  { value: 'preset' as const, label: 'Preset' },
  { value: 'custom_dimensions' as const, label: 'Customizada' },
];

export const FRAMERATE_SELECTION_MODE_OPTIONS = [
  { value: 'keep_original' as const, label: 'Manter original' },
  { value: 'multiplier' as const, label: 'Multiplicador' },
  { value: 'preset' as const, label: 'Preset' },
  { value: 'custom_framerate' as const, label: 'Customizado' },
];

export const RESOLUTION_PRESET_OPTIONS: ResolutionPresetOption[] = [
  { presetValue: '1280x720', presetDisplayLabel: '720p', presetWidthPixels: 1280, presetHeightPixels: 720 },
  { presetValue: '1920x1080', presetDisplayLabel: '1080p', presetWidthPixels: 1920, presetHeightPixels: 1080 },
  { presetValue: '2560x1440', presetDisplayLabel: '1440p', presetWidthPixels: 2560, presetHeightPixels: 1440 },
  { presetValue: '3840x2160', presetDisplayLabel: '4K', presetWidthPixels: 3840, presetHeightPixels: 2160 },
  { presetValue: '7680x4320', presetDisplayLabel: '8K', presetWidthPixels: 7680, presetHeightPixels: 4320 },
];

export const RESOLUTION_MULTIPLIER_OPTIONS: ResolutionMultiplierOption[] = [
  { multiplierValue: 2, multiplierDisplayLabel: '2x' },
  { multiplierValue: 3, multiplierDisplayLabel: '3x' },
  { multiplierValue: 4, multiplierDisplayLabel: '4x' },
];

export const FRAMERATE_PRESET_OPTIONS: FrameratePresetOption[] = [
  { presetFramesPerSecond: 30, presetDisplayLabel: '30' },
  { presetFramesPerSecond: 48, presetDisplayLabel: '48' },
  { presetFramesPerSecond: 60, presetDisplayLabel: '60' },
  { presetFramesPerSecond: 120, presetDisplayLabel: '120' },
  { presetFramesPerSecond: 144, presetDisplayLabel: '144' },
  { presetFramesPerSecond: 240, presetDisplayLabel: '240' },
];

export const FRAMERATE_MULTIPLIER_OPTIONS: FramerateMultiplierOption[] = [
  { multiplierValue: 2, multiplierDisplayLabel: '2x' },
  { multiplierValue: 3, multiplierDisplayLabel: '3x' },
  { multiplierValue: 4, multiplierDisplayLabel: '4x' },
  { multiplierValue: 5, multiplierDisplayLabel: '5x' },
];

export const UPSCALING_MODEL_CONFIGURATIONS: UpscalingModelConfiguration[] = [
  {
    modelIdentifierValue: 'realesr-animevideov3',
    modelDisplayName: 'Anime',
    modelDescriptionTooltip: 'Rapido, suporta 2x/3x/4x. Bom para anime e uso geral',
    supportedScaleFactors: [2, 3, 4],
    estimatedRelativeSpeed: 'fast',
  },
  {
    modelIdentifierValue: 'realesrgan-plus',
    modelDisplayName: 'Live-Action',
    modelDescriptionTooltip: 'Melhor qualidade para filmes reais. So suporta 4x. ~10x mais lento',
    supportedScaleFactors: [4],
    estimatedRelativeSpeed: 'slow',
  },
  {
    modelIdentifierValue: 'realesrgan-plus-anime',
    modelDisplayName: 'Anime+',
    modelDescriptionTooltip: 'Qualidade premium para anime. So suporta 4x',
    supportedScaleFactors: [4],
    estimatedRelativeSpeed: 'slow',
  },
];

export const VIDEO_SPLIT_COUNT_OPTIONS: VideoSplitCountOption[] = [
  { splitCountValue: 1, splitCountDisplayLabel: '1 (sem dividir)', splitCountDescriptionTooltip: 'Processa inteiro' },
  { splitCountValue: 2, splitCountDisplayLabel: '2 partes', splitCountDescriptionTooltip: 'Recomendado' },
  { splitCountValue: 3, splitCountDisplayLabel: '3 partes', splitCountDescriptionTooltip: '' },
  { splitCountValue: 4, splitCountDisplayLabel: '4 partes', splitCountDescriptionTooltip: 'Requer bastante VRAM' },
];

export const ENHANCEMENT_JOB_STATUS_STYLE_MAP: Record<VideoEnhancementJobStatus, EnhancementJobStatusStyleConfiguration> = {
  ready_for_processing: { statusBackgroundColorClass: 'bg-gray-700/50', statusTextColorClass: 'text-gray-400' },
  queued_waiting_to_start: { statusBackgroundColorClass: 'bg-yellow-900/30', statusTextColorClass: 'text-yellow-400' },
  actively_processing: { statusBackgroundColorClass: 'bg-green-900/30', statusTextColorClass: 'text-green-400' },
  starting_initialization: { statusBackgroundColorClass: 'bg-blue-900/30', statusTextColorClass: 'text-blue-400' },
  completed_successfully: { statusBackgroundColorClass: 'bg-emerald-900/30', statusTextColorClass: 'text-emerald-400' },
  failed_with_error: { statusBackgroundColorClass: 'bg-red-900/30', statusTextColorClass: 'text-red-400' },
  cancelled_by_user: { statusBackgroundColorClass: 'bg-orange-900/30', statusTextColorClass: 'text-orange-400' },
  paused_by_user: { statusBackgroundColorClass: 'bg-purple-900/30', statusTextColorClass: 'text-purple-400' },
};

export const ENHANCEMENT_JOB_STATUS_DISPLAY_LABELS: Record<VideoEnhancementJobStatus, string> = {
  ready_for_processing: 'Pronto',
  queued_waiting_to_start: 'Na fila',
  starting_initialization: 'Iniciando',
  actively_processing: 'Processando',
  completed_successfully: 'Concluido',
  failed_with_error: 'Erro',
  cancelled_by_user: 'Cancelado',
  paused_by_user: 'Pausado',
};

export const DEFAULT_ENHANCEMENT_CONFIGURATION: DefaultEnhancementConfigurationState = {
  resolutionSelectionMode: 'multiplier',
  resolutionMultiplierValue: '2',
  resolutionPresetValue: '1920x1080',
  customResolutionWidthPixels: 1920,
  customResolutionHeightPixels: 1080,
  framerateSelectionMode: 'keep_original',
  framerateMultiplierValue: 2,
  frameratePresetValue: 60,
  customFramerateValue: 60,
  selectedUpscalingModelName: 'realesr-animevideov3',
  videoSplitPartCount: 1,
  outputDirectoryPath: '',
};
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```
Expected: No type errors.

- [ ] **Step 3: Commit constants**

```bash
git add src/lib/enhancement-configuration-constants.ts
git commit -m "feat: add enhancement configuration constants with presets, models, and status styles"
```

---

## Task 4: Create Formatting Utility Functions

**Files:**
- Create: `src/lib/display-formatting-utilities.ts`

- [ ] **Step 1: Create formatting utilities**

Create `src/lib/display-formatting-utilities.ts`:
```typescript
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

  if (enhancementJob.targetOutputWidthPixels && enhancementJob.targetOutputHeightPixels) {
    targetDisplayParts.push(`${enhancementJob.targetOutputWidthPixels}x${enhancementJob.targetOutputHeightPixels}`);
  }
  if (enhancementJob.targetOutputFramesPerSecond) {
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
```

- [ ] **Step 2: Commit formatting utilities**

```bash
git add src/lib/display-formatting-utilities.ts
git commit -m "feat: add display formatting utility functions for file size, duration, and video info"
```

---

## Task 5: Create Application State Persistence Manager

**Files:**
- Create: `src/lib/application-state-persistence-manager.ts`

- [ ] **Step 1: Create the state persistence manager**

Create `src/lib/application-state-persistence-manager.ts`:
```typescript
import fs from 'node:fs';
import path from 'node:path';
import type {
  PersistedApplicationState,
  VideoEnhancementJob,
  ApplicationSettings,
} from '@/types/video-enhancement-types';
import { APPLICATION_STATE_FILE_NAME } from './enhancement-configuration-constants';

const applicationStateFilePath = path.join(process.cwd(), APPLICATION_STATE_FILE_NAME);

let cachedApplicationState: PersistedApplicationState = createDefaultApplicationState();
let lastStateSaveTimestamp = 0;

function createDefaultApplicationState(): PersistedApplicationState {
  return {
    currentAutoIncrementJobId: 0,
    maximumParallelProcessingJobs: 2,
    defaultOutputDirectoryPath: '',
    lastBrowsedDirectoryPath: '',
    applicationThemePreference: 'dark',
    videoEnhancementJobQueue: [],
  };
}

export function loadApplicationStateFromDisk(): PersistedApplicationState {
  if (!fs.existsSync(applicationStateFilePath)) {
    cachedApplicationState = createDefaultApplicationState();
    return cachedApplicationState;
  }
  try {
    const fileContents = fs.readFileSync(applicationStateFilePath, 'utf-8');
    const parsedState = JSON.parse(fileContents) as PersistedApplicationState;

    // Mark previously running jobs as interrupted on restart
    for (const persistedJob of parsedState.videoEnhancementJobQueue) {
      if (
        persistedJob.enhancementJobStatus === 'actively_processing' ||
        persistedJob.enhancementJobStatus === 'starting_initialization' ||
        persistedJob.enhancementJobStatus === 'queued_waiting_to_start'
      ) {
        persistedJob.enhancementJobStatus = 'failed_with_error';
        persistedJob.processingErrorMessage = 'Interrompido (app reiniciou)';
      }
    }

    cachedApplicationState = parsedState;
    return cachedApplicationState;
  } catch {
    cachedApplicationState = createDefaultApplicationState();
    return cachedApplicationState;
  }
}

export function saveApplicationStateToDisk(): void {
  try {
    const temporaryFilePath = applicationStateFilePath + '.tmp';
    const stateToSerialize: PersistedApplicationState = {
      ...cachedApplicationState,
      videoEnhancementJobQueue: cachedApplicationState.videoEnhancementJobQueue.map((job) => {
        const { ...jobWithoutProcess } = job;
        return jobWithoutProcess;
      }),
    };
    fs.writeFileSync(temporaryFilePath, JSON.stringify(stateToSerialize, null, 2), 'utf-8');
    fs.renameSync(temporaryFilePath, applicationStateFilePath);
  } catch {
    // Silently fail — state persistence is best-effort
  }
}

export function throttledAutoSaveApplicationState(): void {
  const currentTimestamp = Date.now();
  if (currentTimestamp - lastStateSaveTimestamp > 1000) {
    lastStateSaveTimestamp = currentTimestamp;
    saveApplicationStateToDisk();
  }
}

export function getNextAutoIncrementedJobId(): number {
  cachedApplicationState.currentAutoIncrementJobId += 1;
  return cachedApplicationState.currentAutoIncrementJobId;
}

export function getVideoEnhancementJobQueue(): VideoEnhancementJob[] {
  return cachedApplicationState.videoEnhancementJobQueue as VideoEnhancementJob[];
}

export function addNewVideoEnhancementJobToQueue(newJob: VideoEnhancementJob): void {
  cachedApplicationState.videoEnhancementJobQueue.push(newJob as any);
}

export function findVideoEnhancementJobById(jobId: number): VideoEnhancementJob | undefined {
  return cachedApplicationState.videoEnhancementJobQueue.find(
    (job) => job.enhancementJobId === jobId
  ) as VideoEnhancementJob | undefined;
}

export function removeVideoEnhancementJobsFromQueue(jobIdsToRemove: Set<number>): void {
  cachedApplicationState.videoEnhancementJobQueue = cachedApplicationState.videoEnhancementJobQueue.filter(
    (job) => !jobIdsToRemove.has(job.enhancementJobId)
  );
}

export function getApplicationSettings(): ApplicationSettings {
  return {
    defaultOutputDirectoryPath: cachedApplicationState.defaultOutputDirectoryPath,
    lastBrowsedDirectoryPath: cachedApplicationState.lastBrowsedDirectoryPath,
    maximumParallelProcessingJobs: cachedApplicationState.maximumParallelProcessingJobs,
    applicationThemePreference: cachedApplicationState.applicationThemePreference,
  };
}

export function updateApplicationSettings(settingsUpdate: Partial<ApplicationSettings>): ApplicationSettings {
  if (settingsUpdate.defaultOutputDirectoryPath !== undefined) {
    cachedApplicationState.defaultOutputDirectoryPath = settingsUpdate.defaultOutputDirectoryPath;
  }
  if (settingsUpdate.lastBrowsedDirectoryPath !== undefined) {
    cachedApplicationState.lastBrowsedDirectoryPath = settingsUpdate.lastBrowsedDirectoryPath;
  }
  if (settingsUpdate.maximumParallelProcessingJobs !== undefined) {
    cachedApplicationState.maximumParallelProcessingJobs = settingsUpdate.maximumParallelProcessingJobs;
  }
  if (settingsUpdate.applicationThemePreference !== undefined) {
    cachedApplicationState.applicationThemePreference = settingsUpdate.applicationThemePreference;
  }
  throttledAutoSaveApplicationState();
  return getApplicationSettings();
}

export function getDefaultOutputDirectoryPath(): string {
  return cachedApplicationState.defaultOutputDirectoryPath;
}

export function swapJobQueuePositions(jobIdA: number, jobIdB: number): void {
  const jobQueue = cachedApplicationState.videoEnhancementJobQueue;
  const indexA = jobQueue.findIndex((j) => j.enhancementJobId === jobIdA);
  const indexB = jobQueue.findIndex((j) => j.enhancementJobId === jobIdB);
  if (indexA >= 0 && indexB >= 0) {
    [jobQueue[indexA], jobQueue[indexB]] = [jobQueue[indexB], jobQueue[indexA]];
  }
}
```

- [ ] **Step 2: Commit state manager**

```bash
git add src/lib/application-state-persistence-manager.ts
git commit -m "feat: implement application state persistence manager with atomic writes and auto-save"
```

---

## Task 6: Create Video Metadata Analyzer (ffprobe wrapper)

**Files:**
- Create: `src/lib/video-metadata-analyzer.ts`

- [ ] **Step 1: Create the ffprobe wrapper**

Create `src/lib/video-metadata-analyzer.ts`:
```typescript
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { VideoFileMetadata } from '@/types/video-enhancement-types';

const execFileAsync = promisify(execFile);

export async function extractVideoMetadataWithFfprobe(videoFilePath: string): Promise<VideoFileMetadata | null> {
  try {
    const ffprobeCommandArgs = [
      '-v', 'quiet',
      '-print_format', 'json',
      '-show_streams',
      '-show_format',
      videoFilePath,
    ];

    const { stdout: ffprobeJsonOutput } = await execFileAsync('ffprobe', ffprobeCommandArgs, { timeout: 30_000 });
    const parsedFfprobeData = JSON.parse(ffprobeJsonOutput);

    const videoStreamData = parsedFfprobeData.streams?.find(
      (stream: any) => stream.codec_type === 'video'
    );

    if (!videoStreamData) return null;

    const parsedFramerate = parseVideoFramerateFromFfprobeStream(videoStreamData);
    const audioStreamData = parsedFfprobeData.streams?.find(
      (stream: any) => stream.codec_type === 'audio'
    );
    const subtitleStreamCount = countSubtitleStreamsInFfprobeOutput(parsedFfprobeData);

    return {
      videoWidthPixels: parseInt(videoStreamData.width ?? '0', 10),
      videoHeightPixels: parseInt(videoStreamData.height ?? '0', 10),
      videoFramesPerSecond: parsedFramerate,
      videoCodecName: videoStreamData.codec_name ?? 'unknown',
      videoDurationSeconds: parseFloat(parsedFfprobeData.format?.duration ?? '0'),
      videoFileSizeBytes: parseInt(parsedFfprobeData.format?.size ?? '0', 10),
      audioCodecName: audioStreamData?.codec_name ?? '',
      subtitleTrackCount: subtitleStreamCount,
    };
  } catch {
    return null;
  }
}

function parseVideoFramerateFromFfprobeStream(videoStream: any): number {
  const rawFrameRate = videoStream.r_frame_rate ?? '24/1';
  const frameRateParts = rawFrameRate.split('/');
  if (frameRateParts.length === 2) {
    const numerator = parseInt(frameRateParts[0], 10);
    const denominator = parseInt(frameRateParts[1], 10);
    if (denominator > 0) {
      return Math.round((numerator / denominator) * 1000) / 1000;
    }
  }
  return 24.0;
}

function countSubtitleStreamsInFfprobeOutput(ffprobeData: any): number {
  return (ffprobeData.streams ?? []).filter(
    (stream: any) => stream.codec_type === 'subtitle'
  ).length;
}
```

- [ ] **Step 2: Commit video metadata analyzer**

```bash
git add src/lib/video-metadata-analyzer.ts
git commit -m "feat: implement video metadata analyzer with ffprobe integration"
```

---

## Task 7: Create File System Navigation Service

**Files:**
- Create: `src/lib/file-system-navigation-service.ts`

- [ ] **Step 1: Create the file system service**

Create `src/lib/file-system-navigation-service.ts`:
```typescript
import fs from 'node:fs';
import path from 'node:path';
import type {
  SystemDriveInfo,
  FileSystemDirectoryEntry,
  DirectoryBrowseResult,
  ScannedVideoFileEntry,
} from '@/types/video-enhancement-types';
import { SUPPORTED_VIDEO_FILE_EXTENSIONS } from './enhancement-configuration-constants';
import { extractVideoMetadataWithFfprobe } from './video-metadata-analyzer';

export function listAvailableSystemDrives(): SystemDriveInfo[] {
  const detectedDrives: SystemDriveInfo[] = [];
  // Windows: check drive letters A-Z
  const uppercaseAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const driveLetter of uppercaseAlphabet) {
    const driveRootPath = `${driveLetter}:\\`;
    if (fs.existsSync(driveRootPath)) {
      detectedDrives.push({
        driveLetter: `${driveLetter}:`,
        driveRootPath: `${driveLetter}:/`,
      });
    }
  }
  // Linux fallback: if no Windows drives found, return root
  if (detectedDrives.length === 0) {
    detectedDrives.push({ driveLetter: '/', driveRootPath: '/' });
  }
  return detectedDrives;
}

export function browseDirectoryContentsWithMetadata(directoryPath: string): DirectoryBrowseResult {
  if (!directoryPath || !fs.existsSync(directoryPath)) {
    return { currentDirectoryPath: '', parentDirectoryPath: '', directoryEntries: [] };
  }

  const directoryEntries: FileSystemDirectoryEntry[] = [];

  try {
    const rawDirectoryEntries = fs.readdirSync(directoryPath, { withFileTypes: true });
    const sortedEntries = rawDirectoryEntries.sort((entryA, entryB) => {
      if (entryA.isDirectory() !== entryB.isDirectory()) {
        return entryA.isDirectory() ? -1 : 1;
      }
      return entryA.name.toLowerCase().localeCompare(entryB.name.toLowerCase());
    });

    for (const directoryEntry of sortedEntries) {
      if (directoryEntry.name.startsWith('.') || directoryEntry.name.startsWith('$')) {
        continue;
      }

      const entryFullPath = path.join(directoryPath, directoryEntry.name).replace(/\\/g, '/');
      const entryIsDirectory = directoryEntry.isDirectory();
      const fileExtension = path.extname(directoryEntry.name).toLowerCase();
      const entryIsVideoFile = !entryIsDirectory && SUPPORTED_VIDEO_FILE_EXTENSIONS.has(fileExtension);

      let entryFileSizeBytes = 0;
      if (!entryIsDirectory) {
        try {
          const fileStats = fs.statSync(path.join(directoryPath, directoryEntry.name));
          entryFileSizeBytes = fileStats.size;
        } catch {
          // Silently ignore stat errors
        }
      }

      directoryEntries.push({
        entryName: directoryEntry.name,
        entryFullPath,
        entryIsDirectory,
        entryIsVideoFile,
        entryFileSizeBytes,
      });
    }
  } catch {
    // Permission denied or other error — return empty
  }

  const normalizedCurrentPath = directoryPath.replace(/\\/g, '/');
  const parentPath = path.dirname(directoryPath).replace(/\\/g, '/');
  const parentDirectoryPath = parentPath === normalizedCurrentPath.replace(/\/$/, '') ? '' : parentPath;

  return {
    currentDirectoryPath: normalizedCurrentPath,
    parentDirectoryPath,
    directoryEntries,
  };
}

export async function recursivelyFindAllVideoFilesInDirectory(
  rootDirectoryPath: string
): Promise<ScannedVideoFileEntry[]> {
  const discoveredVideoFiles: ScannedVideoFileEntry[] = [];

  function walkDirectoryRecursively(currentDirectory: string): void {
    try {
      const directoryEntries = fs.readdirSync(currentDirectory, { withFileTypes: true });
      const sortedEntries = directoryEntries.sort((a, b) => a.name.localeCompare(b.name));

      for (const entry of sortedEntries) {
        const entryFullPath = path.join(currentDirectory, entry.name);
        if (entry.isDirectory()) {
          walkDirectoryRecursively(entryFullPath);
        } else {
          const fileExtension = path.extname(entry.name).toLowerCase();
          if (SUPPORTED_VIDEO_FILE_EXTENSIONS.has(fileExtension)) {
            discoveredVideoFiles.push({
              videoFilePath: entryFullPath.replace(/\\/g, '/'),
              videoFileName: entry.name,
              videoFileInfo: null, // Will be populated later
            });
          }
        }
      }
    } catch {
      // Skip directories we can't read
    }
  }

  walkDirectoryRecursively(rootDirectoryPath);

  // Populate video info for each discovered file
  for (const videoFileEntry of discoveredVideoFiles) {
    videoFileEntry.videoFileInfo = await extractVideoMetadataWithFfprobe(videoFileEntry.videoFilePath);
  }

  return discoveredVideoFiles;
}
```

- [ ] **Step 2: Commit file system service**

```bash
git add src/lib/file-system-navigation-service.ts
git commit -m "feat: implement file system navigation service with drive listing and video scanning"
```

---

## Task 8: Create GPU Hardware Stats Monitor

**Files:**
- Create: `src/lib/gpu-hardware-stats-monitor.ts`

- [ ] **Step 1: Create the GPU monitor**

Create `src/lib/gpu-hardware-stats-monitor.ts`:
```typescript
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';
import type { HardwareResourceStats, GpuActiveProcessInfo } from '@/types/video-enhancement-types';

const execFileAsync = promisify(execFile);

let previousCpuIdleTime = 0;
let previousCpuTotalTime = 0;

export async function queryCurrentHardwareResourceStats(): Promise<HardwareResourceStats> {
  const [gpuInfoResult, gpuProcessesResult] = await Promise.all([
    queryNvidiaSmiForGpuOverviewStats(),
    queryNvidiaSmiForActiveProcessStats(),
  ]);

  const cpuUtilizationResult = calculateCurrentCpuUtilizationPercent();
  const systemMemoryStats = getSystemMemoryUsageStats();

  return {
    gpuDeviceName: gpuInfoResult?.gpuDeviceName ?? 'N/A',
    gpuUtilizationPercent: gpuInfoResult?.gpuUtilizationPercent ?? '-',
    gpuMemoryUsedDisplay: gpuInfoResult?.gpuMemoryUsedDisplay ?? '-',
    gpuMemoryTotalDisplay: gpuInfoResult?.gpuMemoryTotalDisplay ?? '-',
    gpuTemperatureCelsius: gpuInfoResult?.gpuTemperatureCelsius ?? '-',
    gpuPowerDrawWatts: gpuInfoResult?.gpuPowerDrawWatts ?? '-',
    cpuUtilizationPercent: cpuUtilizationResult,
    systemRamUsedDisplay: systemMemoryStats.systemRamUsedDisplay,
    systemRamTotalDisplay: systemMemoryStats.systemRamTotalDisplay,
    systemRamUtilizationPercent: systemMemoryStats.systemRamUtilizationPercent,
    activeGpuProcesses: gpuProcessesResult,
  };
}

interface NvidiaSmiGpuOverview {
  gpuDeviceName: string;
  gpuUtilizationPercent: string;
  gpuMemoryUsedDisplay: string;
  gpuMemoryTotalDisplay: string;
  gpuTemperatureCelsius: string;
  gpuPowerDrawWatts: string;
}

async function queryNvidiaSmiForGpuOverviewStats(): Promise<NvidiaSmiGpuOverview | null> {
  try {
    const nvidiaSmiArgs = [
      '--query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw',
      '--format=csv,noheader',
    ];
    const { stdout: nvidiaSmiOutput } = await execFileAsync('nvidia-smi', nvidiaSmiArgs, { timeout: 10_000 });
    const parsedFields = nvidiaSmiOutput.trim().split(',').map((field) => field.trim());

    if (parsedFields.length >= 6) {
      return {
        gpuDeviceName: parsedFields[0],
        gpuUtilizationPercent: parsedFields[1],
        gpuMemoryUsedDisplay: parsedFields[2],
        gpuMemoryTotalDisplay: parsedFields[3],
        gpuTemperatureCelsius: parsedFields[4],
        gpuPowerDrawWatts: parsedFields[5],
      };
    }
  } catch {
    // nvidia-smi not available or failed
  }
  return null;
}

async function queryNvidiaSmiForActiveProcessStats(): Promise<Record<string, GpuActiveProcessInfo>> {
  const activeProcesses: Record<string, GpuActiveProcessInfo> = {};
  try {
    const { stdout: pmonOutput } = await execFileAsync('nvidia-smi', ['pmon', '-c', '1'], { timeout: 10_000 });

    for (const outputLine of pmonOutput.split('\n')) {
      if (outputLine.startsWith('#') || !outputLine.trim()) continue;
      const lineFields = outputLine.trim().split(/\s+/);
      if (lineFields.length >= 7 && lineFields[lineFields.length - 1] === 'video2x.exe') {
        const processId = lineFields[1];
        activeProcesses[processId] = {
          gpuSmUtilization: lineFields[3] + '%',
          gpuMemoryUtilization: lineFields[4] + '%',
          gpuEncoderUtilization: lineFields[5] + '%',
          cpuUtilizationPercent: '-%',
          ramUsedMegabytesDisplay: '- MB',
        };
      }
    }
  } catch {
    // nvidia-smi pmon not available
  }
  return activeProcesses;
}

function calculateCurrentCpuUtilizationPercent(): string {
  const cpuCores = os.cpus();
  let totalIdleTime = 0;
  let totalTime = 0;

  for (const core of cpuCores) {
    totalIdleTime += core.times.idle;
    totalTime += core.times.user + core.times.nice + core.times.sys + core.times.irq + core.times.idle;
  }

  const idleDelta = totalIdleTime - previousCpuIdleTime;
  const totalDelta = totalTime - previousCpuTotalTime;

  previousCpuIdleTime = totalIdleTime;
  previousCpuTotalTime = totalTime;

  if (totalDelta === 0) return '0%';
  const utilizationPercent = Math.round(((totalDelta - idleDelta) / totalDelta) * 100);
  return `${utilizationPercent}%`;
}

function getSystemMemoryUsageStats(): {
  systemRamUsedDisplay: string;
  systemRamTotalDisplay: string;
  systemRamUtilizationPercent: string;
} {
  const totalMemoryBytes = os.totalmem();
  const freeMemoryBytes = os.freemem();
  const usedMemoryBytes = totalMemoryBytes - freeMemoryBytes;

  const usedGigabytes = (usedMemoryBytes / (1024 * 1024 * 1024)).toFixed(1);
  const totalGigabytes = (totalMemoryBytes / (1024 * 1024 * 1024)).toFixed(1);
  const utilizationPercent = Math.round((usedMemoryBytes / totalMemoryBytes) * 100);

  return {
    systemRamUsedDisplay: `${usedGigabytes} GB`,
    systemRamTotalDisplay: `${totalGigabytes} GB`,
    systemRamUtilizationPercent: `${utilizationPercent}%`,
  };
}
```

- [ ] **Step 2: Commit GPU monitor**

```bash
git add src/lib/gpu-hardware-stats-monitor.ts
git commit -m "feat: implement GPU hardware stats monitor with nvidia-smi and CPU/RAM tracking"
```

---

## Task 9: Create Server-Sent Events Broadcast Manager

**Files:**
- Create: `src/lib/server-sent-events-broadcast-manager.ts`

- [ ] **Step 1: Create the SSE broadcast manager**

Create `src/lib/server-sent-events-broadcast-manager.ts`:
```typescript
type ServerSentEventsWriteCallback = (eventType: string, eventDataJson: string) => void;

interface RegisteredServerSentEventsClient {
  clientIdentifier: string;
  writeEventCallback: ServerSentEventsWriteCallback;
}

const connectedSseClients: Map<string, RegisteredServerSentEventsClient> = new Map();
let clientAutoIncrementCounter = 0;

export function registerNewServerSentEventsClient(
  writeEventCallback: ServerSentEventsWriteCallback
): string {
  clientAutoIncrementCounter += 1;
  const clientIdentifier = `sse-client-${clientAutoIncrementCounter}`;
  connectedSseClients.set(clientIdentifier, {
    clientIdentifier,
    writeEventCallback,
  });
  return clientIdentifier;
}

export function removeDisconnectedServerSentEventsClient(clientIdentifier: string): void {
  connectedSseClients.delete(clientIdentifier);
}

export function broadcastEventToAllConnectedClients(eventType: string, eventPayload: object): void {
  const serializedEventData = JSON.stringify(eventPayload);
  const disconnectedClientIds: string[] = [];

  for (const [clientId, registeredClient] of connectedSseClients) {
    try {
      registeredClient.writeEventCallback(eventType, serializedEventData);
    } catch {
      disconnectedClientIds.push(clientId);
    }
  }

  for (const disconnectedId of disconnectedClientIds) {
    connectedSseClients.delete(disconnectedId);
  }
}

export function broadcastVideoEnhancementJobStateUpdated(updatedJobData: object): void {
  broadcastEventToAllConnectedClients('video_enhancement_job_state_updated', updatedJobData);
}

export function broadcastProcessingLogEntryEmitted(
  logEntryLevel: string,
  logEntryMessage: string,
  relatedEnhancementJobId: number | null = null
): void {
  broadcastEventToAllConnectedClients('processing_log_entry_emitted', {
    logEntryTimestamp: new Date().toLocaleTimeString('pt-BR', { hour12: false }),
    logEntryLevel,
    logEntryMessage,
    relatedEnhancementJobId,
  });
}

export function broadcastHardwareResourceStatsUpdated(hardwareStats: object): void {
  broadcastEventToAllConnectedClients('hardware_resource_stats_updated', hardwareStats);
}

export function broadcastConnectionHeartbeatPing(): void {
  broadcastEventToAllConnectedClients('connection_heartbeat_ping', {
    serverTimestamp: new Date().toISOString(),
  });
}

export function getConnectedClientCount(): number {
  return connectedSseClients.size;
}
```

- [ ] **Step 2: Commit SSE broadcast manager**

```bash
git add src/lib/server-sent-events-broadcast-manager.ts
git commit -m "feat: implement SSE broadcast manager for real-time event distribution to connected clients"
```

---

## Task 10: Create Video Splitting and Merging Service

**Files:**
- Create: `src/lib/video-splitting-and-merging-service.ts`

- [ ] **Step 1: Create the video splitting/merging service**

Create `src/lib/video-splitting-and-merging-service.ts`:
```typescript
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { extractVideoMetadataWithFfprobe } from './video-metadata-analyzer';

const execFileAsync = promisify(execFile);

export async function splitVideoIntoEqualParts(
  inputVideoFilePath: string,
  numberOfPartsToSplit: number,
  temporaryOutputDirectory: string
): Promise<string[]> {
  const videoMetadata = await extractVideoMetadataWithFfprobe(inputVideoFilePath);
  if (!videoMetadata) return [];

  const totalDurationSeconds = videoMetadata.videoDurationSeconds;
  const partDurationSeconds = totalDurationSeconds / numberOfPartsToSplit;
  const generatedPartFilePaths: string[] = [];

  fs.mkdirSync(temporaryOutputDirectory, { recursive: true });

  for (let partIndex = 0; partIndex < numberOfPartsToSplit; partIndex++) {
    const partStartTimeSeconds = partIndex * partDurationSeconds;
    const partOutputFilePath = path.join(temporaryOutputDirectory, `split_part_${partIndex}.mkv`);

    const ffmpegSplitCommandArgs = [
      '-ss', String(partStartTimeSeconds),
      '-i', inputVideoFilePath,
      '-t', String(partDurationSeconds),
      '-map', '0:v:0',
      '-c', 'copy',
      '-avoid_negative_ts', '1',
      '-y', partOutputFilePath,
    ];

    try {
      await execFileAsync('ffmpeg', ffmpegSplitCommandArgs, { timeout: 300_000 });
      if (fs.existsSync(partOutputFilePath)) {
        generatedPartFilePaths.push(partOutputFilePath);
      } else {
        return [];
      }
    } catch {
      return [];
    }
  }

  return generatedPartFilePaths;
}

export async function concatenateProcessedVideoParts(
  processedPartFilePaths: string[],
  temporaryOutputDirectory: string
): Promise<string | null> {
  const concatListFilePath = path.join(temporaryOutputDirectory, 'ffmpeg_concat_list.txt');
  const concatenatedOutputFilePath = path.join(temporaryOutputDirectory, 'concatenated_video.mkv');

  const concatFileContents = processedPartFilePaths
    .map((partPath) => `file '${partPath.replace(/\\/g, '/')}'`)
    .join('\n');

  fs.writeFileSync(concatListFilePath, concatFileContents, 'utf-8');

  const ffmpegConcatCommandArgs = [
    '-f', 'concat',
    '-safe', '0',
    '-i', concatListFilePath,
    '-c', 'copy',
    '-y', concatenatedOutputFilePath,
  ];

  try {
    await execFileAsync('ffmpeg', ffmpegConcatCommandArgs, { timeout: 600_000 });
    // Cleanup concat list
    try { fs.unlinkSync(concatListFilePath); } catch { /* ignore */ }

    if (fs.existsSync(concatenatedOutputFilePath)) {
      return concatenatedOutputFilePath;
    }
  } catch {
    // Concat failed
  }

  return null;
}

export async function mergeAudioAndSubtitlesFromOriginalVideo(
  processedVideoFilePath: string,
  originalVideoFilePath: string,
  finalOutputFilePath: string
): Promise<string | null> {
  fs.mkdirSync(path.dirname(finalOutputFilePath), { recursive: true });

  const ffmpegMergeCommandArgs = [
    '-i', processedVideoFilePath,
    '-i', originalVideoFilePath,
    '-map', '0:v',
    '-map', '1:a?',
    '-map', '1:s?',
    '-c', 'copy',
    '-y', finalOutputFilePath,
  ];

  try {
    await execFileAsync('ffmpeg', ffmpegMergeCommandArgs, { timeout: 600_000 });
    if (fs.existsSync(finalOutputFilePath)) {
      return finalOutputFilePath;
    }
  } catch {
    // Merge failed — caller should use processed video without audio
  }

  return null;
}

export function cleanupTemporaryProcessingFiles(filePathsToDelete: string[]): void {
  for (const filePath of filePathsToDelete) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch {
      // Best-effort cleanup
    }
  }
}
```

- [ ] **Step 2: Commit video splitting service**

```bash
git add src/lib/video-splitting-and-merging-service.ts
git commit -m "feat: implement video splitting and merging service with ffmpeg integration"
```

---

## Task 11: Create Video Enhancement Processor

**Files:**
- Create: `src/lib/video-enhancement-processor.ts`

- [ ] **Step 1: Create the main video processor**

Create `src/lib/video-enhancement-processor.ts`:
```typescript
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

const temporaryProcessingDirectoryPath = path.join(process.cwd(), TEMPORARY_PROCESSING_DIRECTORY_NAME);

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
    const video2xScaleFactor = widthScaleRatio > 2.5 ? 4 : (widthScaleRatio > 1.8 ? 3 : 2);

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
      processingStepLabel: `Interpolacao ${interpolationMultiplier}x → ${resultingFps.toFixed(0)}fps (RIFE)`,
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
    const tempFinalPath = path.join(temporaryProcessingDirectoryPath, `${jobUniqueId}_final.mkv`);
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

    const handleOutputLine = (line: string) => {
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
      const lines = stdoutBuffer.split('\n');
      stdoutBuffer = lines.pop() ?? '';
      for (const line of lines) handleOutputLine(line);
    });

    let stderrBuffer = '';
    spawnedProcess.stderr?.on('data', (chunk: Buffer) => {
      stderrBuffer += chunk.toString();
      const lines = stderrBuffer.split('\n');
      stderrBuffer = lines.pop() ?? '';
      for (const line of lines) handleOutputLine(line);
    });

    spawnedProcess.on('close', (exitCode) => {
      activeProcessesByJobId.delete(enhancementJob.enhancementJobId);
      enhancementJob.activeProcessId = null;

      if (enhancementJob.enhancementJobStatus === 'cancelled_by_user') {
        broadcastProcessingLogEntryEmitted('warning', `${inputFileName}: Cancelado pelo usuario`, enhancementJob.enhancementJobId);
        resolve(false);
        return;
      }

      if (exitCode !== null && exitCode !== 0 && exitCode !== 139) {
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
```

- [ ] **Step 2: Commit video enhancement processor**

```bash
git add src/lib/video-enhancement-processor.ts
git commit -m "feat: implement video enhancement processor with Video2X integration, split processing, and progress tracking"
```

---

## Task 12: Create All API Route Handlers

**Files:**
- Create: `src/app/api/` directory tree with all route files

- [ ] **Step 1: Create file system browser routes**

Create `src/app/api/file-system-browser/list-available-drives/route.ts`:
```typescript
import { NextResponse } from 'next/server';
import { listAvailableSystemDrives } from '@/lib/file-system-navigation-service';

export async function GET() {
  const availableDrives = listAvailableSystemDrives();
  return NextResponse.json(availableDrives);
}
```

Create `src/app/api/file-system-browser/browse-directory-contents/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { browseDirectoryContentsWithMetadata } from '@/lib/file-system-navigation-service';

export async function GET(request: NextRequest) {
  const directoryPath = request.nextUrl.searchParams.get('path') ?? '';
  const browseResult = browseDirectoryContentsWithMetadata(directoryPath);
  if (!directoryPath) {
    return NextResponse.json(browseResult);
  }
  return NextResponse.json(browseResult);
}
```

Create `src/app/api/file-system-browser/scan-folder-for-videos/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import { recursivelyFindAllVideoFilesInDirectory } from '@/lib/file-system-navigation-service';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const folderPath = body.path ?? '';
  if (!folderPath || !fs.existsSync(folderPath) || !fs.statSync(folderPath).isDirectory()) {
    return NextResponse.json({ error: 'Pasta nao encontrada' }, { status: 404 });
  }
  const videoFiles = await recursivelyFindAllVideoFilesInDirectory(folderPath);
  return NextResponse.json(videoFiles);
}
```

- [ ] **Step 2: Create video metadata route**

Create `src/app/api/video-metadata-analysis/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import { extractVideoMetadataWithFfprobe } from '@/lib/video-metadata-analyzer';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const filePaths: string[] = body.paths ?? [];
  const metadataResults: Record<string, any> = {};
  for (const filePath of filePaths) {
    if (fs.existsSync(filePath)) {
      metadataResults[filePath] = await extractVideoMetadataWithFfprobe(filePath);
    }
  }
  return NextResponse.json(metadataResults);
}
```

- [ ] **Step 3: Create hardware monitoring route**

Create `src/app/api/hardware-monitoring/route.ts`:
```typescript
import { NextResponse } from 'next/server';
import { queryCurrentHardwareResourceStats } from '@/lib/gpu-hardware-stats-monitor';

export async function GET() {
  const hardwareStats = await queryCurrentHardwareResourceStats();
  return NextResponse.json(hardwareStats);
}
```

- [ ] **Step 4: Create application settings route**

Create `src/app/api/application-settings/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import {
  getApplicationSettings,
  updateApplicationSettings,
} from '@/lib/application-state-persistence-manager';

export async function GET() {
  return NextResponse.json(getApplicationSettings());
}

export async function POST(request: NextRequest) {
  const settingsUpdate = await request.json();
  const updatedSettings = updateApplicationSettings(settingsUpdate);
  return NextResponse.json(updatedSettings);
}
```

- [ ] **Step 5: Create job CRUD routes**

Create `src/app/api/video-enhancement-jobs/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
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
import fs from 'node:fs';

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
```

- [ ] **Step 6: Create job action routes**

Create `src/app/api/video-enhancement-jobs/[jobId]/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import {
  findVideoEnhancementJobById,
  getVideoEnhancementJobQueue,
  removeVideoEnhancementJobsFromQueue,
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
```

Create `src/app/api/video-enhancement-jobs/[jobId]/start-processing/route.ts`:
```typescript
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
```

Create `src/app/api/video-enhancement-jobs/[jobId]/pause-processing/route.ts`:
```typescript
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
```

Create `src/app/api/video-enhancement-jobs/[jobId]/resume-processing/route.ts`:
```typescript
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
```

Create `src/app/api/video-enhancement-jobs/[jobId]/update-job-configuration/route.ts`:
```typescript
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
    if (job.targetOutputWidthPixels && job.targetOutputHeightPixels) {
      labelParts.push(`${job.targetOutputWidthPixels}x${job.targetOutputHeightPixels}`);
    }
    if (job.targetOutputFramesPerSecond) {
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
```

Create `src/app/api/video-enhancement-jobs/[jobId]/reorder-queue-position/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import {
  getVideoEnhancementJobQueue,
  swapJobQueuePositions,
} from '@/lib/application-state-persistence-manager';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId: jobIdParam } = await params;
  const jobId = parseInt(jobIdParam, 10);
  const body = await request.json();
  const direction: string = body.direction ?? 'up';

  const jobQueue = getVideoEnhancementJobQueue();
  const visibleJobs = jobQueue.filter((j) => !j.isChildSplitPart);

  for (let i = 0; i < visibleJobs.length; i++) {
    if (visibleJobs[i].enhancementJobId === jobId) {
      if (direction === 'up' && i > 0) {
        swapJobQueuePositions(visibleJobs[i].enhancementJobId, visibleJobs[i - 1].enhancementJobId);
        return NextResponse.json({ message: 'Movido' });
      }
      if (direction === 'down' && i < visibleJobs.length - 1) {
        swapJobQueuePositions(visibleJobs[i].enhancementJobId, visibleJobs[i + 1].enhancementJobId);
        return NextResponse.json({ message: 'Movido' });
      }
    }
  }
  return NextResponse.json({ error: 'Nao encontrado' }, { status: 404 });
}
```

Create `src/app/api/video-enhancement-jobs/[jobId]/remove-from-queue/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import {
  findVideoEnhancementJobById,
  removeVideoEnhancementJobsFromQueue,
  throttledAutoSaveApplicationState,
} from '@/lib/application-state-persistence-manager';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId: jobIdParam } = await params;
  const jobId = parseInt(jobIdParam, 10);
  const job = findVideoEnhancementJobById(jobId);

  if (!job) return NextResponse.json({ error: 'Nao encontrado' }, { status: 404 });

  const removableStatuses = new Set(['ready_for_processing', 'completed_successfully', 'failed_with_error', 'cancelled_by_user']);
  if (!removableStatuses.has(job.enhancementJobStatus)) {
    return NextResponse.json({ error: 'Nao removivel' }, { status: 404 });
  }

  const idsToRemove = new Set([jobId]);
  // Also remove children if parent
  const { getVideoEnhancementJobQueue } = await import('@/lib/application-state-persistence-manager');
  const jobQueue = getVideoEnhancementJobQueue();
  for (const j of jobQueue) {
    if (j.parentJobId === jobId) idsToRemove.add(j.enhancementJobId);
  }

  removeVideoEnhancementJobsFromQueue(idsToRemove);
  throttledAutoSaveApplicationState();
  return NextResponse.json({ message: 'Removido' });
}
```

- [ ] **Step 7: Create bulk action routes**

Create `src/app/api/video-enhancement-jobs/start-all-pending-jobs/route.ts`:
```typescript
import { NextResponse } from 'next/server';
import { getVideoEnhancementJobQueue } from '@/lib/application-state-persistence-manager';
import { startVideoEnhancementJobProcessing } from '@/lib/video-enhancement-processor';

export async function POST() {
  const jobQueue = getVideoEnhancementJobQueue();
  const readyJobs = jobQueue.filter(
    (j) => j.enhancementJobStatus === 'ready_for_processing' && !j.isChildSplitPart
  );
  for (const job of readyJobs) {
    startVideoEnhancementJobProcessing(job);
  }
  return NextResponse.json({ message: 'Todos iniciados' });
}
```

Create `src/app/api/video-enhancement-jobs/clear-completed-and-errored-jobs/route.ts`:
```typescript
import { NextResponse } from 'next/server';
import {
  getVideoEnhancementJobQueue,
  removeVideoEnhancementJobsFromQueue,
  throttledAutoSaveApplicationState,
} from '@/lib/application-state-persistence-manager';

export async function POST() {
  const jobQueue = getVideoEnhancementJobQueue();
  const clearableStatuses = new Set(['completed_successfully', 'failed_with_error', 'cancelled_by_user']);

  const parentIdsToClear = new Set(
    jobQueue
      .filter((j) => clearableStatuses.has(j.enhancementJobStatus) && !j.isChildSplitPart)
      .map((j) => j.enhancementJobId)
  );

  const allIdsToClear = new Set(parentIdsToClear);
  for (const job of jobQueue) {
    if (job.parentJobId && parentIdsToClear.has(job.parentJobId)) {
      allIdsToClear.add(job.enhancementJobId);
    }
  }

  removeVideoEnhancementJobsFromQueue(allIdsToClear);
  throttledAutoSaveApplicationState();
  return NextResponse.json({ message: 'Limpo' });
}
```

- [ ] **Step 8: Create SSE stream route**

Create `src/app/api/server-sent-events-stream/route.ts`:
```typescript
import {
  registerNewServerSentEventsClient,
  removeDisconnectedServerSentEventsClient,
  broadcastConnectionHeartbeatPing,
} from '@/lib/server-sent-events-broadcast-manager';
import { queryCurrentHardwareResourceStats } from '@/lib/gpu-hardware-stats-monitor';
import { broadcastHardwareResourceStatsUpdated } from '@/lib/server-sent-events-broadcast-manager';

let hardwareStatsPollingIntervalId: ReturnType<typeof setInterval> | null = null;
let heartbeatIntervalId: ReturnType<typeof setInterval> | null = null;

function ensureBackgroundPollingIsRunning(): void {
  if (!hardwareStatsPollingIntervalId) {
    hardwareStatsPollingIntervalId = setInterval(async () => {
      try {
        const hardwareStats = await queryCurrentHardwareResourceStats();
        broadcastHardwareResourceStatsUpdated(hardwareStats);
      } catch {
        // Ignore polling errors
      }
    }, 3000);
  }

  if (!heartbeatIntervalId) {
    heartbeatIntervalId = setInterval(() => {
      broadcastConnectionHeartbeatPing();
    }, 15000);
  }
}

export async function GET() {
  ensureBackgroundPollingIsRunning();

  const responseStream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();

      const writeEventToStream = (eventType: string, eventDataJson: string) => {
        try {
          controller.enqueue(encoder.encode(`event: ${eventType}\ndata: ${eventDataJson}\n\n`));
        } catch {
          // Stream closed
        }
      };

      const clientId = registerNewServerSentEventsClient(writeEventToStream);

      // Send initial connection confirmation
      writeEventToStream('connection_heartbeat_ping', JSON.stringify({ serverTimestamp: new Date().toISOString() }));

      // Cleanup on cancel
      const checkInterval = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(':\n\n')); // SSE comment as keep-alive
        } catch {
          clearInterval(checkInterval);
          removeDisconnectedServerSentEventsClient(clientId);
        }
      }, 30000);
    },
  });

  return new Response(responseStream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
```

- [ ] **Step 9: Create server initialization module**

Create `src/lib/server-initialization.ts`:
```typescript
import { loadApplicationStateFromDisk } from './application-state-persistence-manager';

let isServerInitialized = false;

export function ensureServerIsInitialized(): void {
  if (isServerInitialized) return;
  isServerInitialized = true;

  loadApplicationStateFromDisk();

  const jobQueue = (await import('./application-state-persistence-manager')).getVideoEnhancementJobQueue();
  console.log('='.repeat(50));
  console.log('  AI Video Enhancer - Next.js');
  console.log('='.repeat(50));
  console.log(`  Recovered jobs: ${jobQueue.length}`);
  console.log('='.repeat(50));
}
```

Actually, since we need this to be synchronous and run on server start, let's use a simpler approach — import state loading in the first route that's hit. We'll handle this by calling `loadApplicationStateFromDisk()` at module level in the state manager.

Update the end of `src/lib/application-state-persistence-manager.ts` — add this at the bottom:
```typescript
// Auto-load state on first import
loadApplicationStateFromDisk();
```

Delete `src/lib/server-initialization.ts` (not needed).

- [ ] **Step 10: Commit all API routes**

```bash
git add src/app/api/
git commit -m "feat: implement all API route handlers for jobs, file system, monitoring, settings, and SSE"
```

---

## Task 13: Create Client-Side SSE Hook and Context Providers

**Files:**
- Create: `src/hooks/use-server-sent-events-connection.ts`
- Create: `src/context/video-enhancement-jobs-context.tsx`
- Create: `src/context/hardware-monitoring-context.tsx`
- Create: `src/context/processing-log-entries-context.tsx`

- [ ] **Step 1: Create the SSE client hook**

Create `src/hooks/use-server-sent-events-connection.ts`:
```typescript
'use client';

import { useEffect, useRef } from 'react';
import type {
  VideoEnhancementJob,
  HardwareResourceStats,
} from '@/types/video-enhancement-types';

interface ServerSentEventsConnectionCallbacks {
  onVideoEnhancementJobStateUpdated: (updatedJob: VideoEnhancementJob) => void;
  onProcessingLogEntryEmitted: (logEntry: {
    logEntryTimestamp: string;
    logEntryLevel: string;
    logEntryMessage: string;
    relatedEnhancementJobId: number | null;
  }) => void;
  onHardwareResourceStatsUpdated: (stats: HardwareResourceStats) => void;
}

export function useServerSentEventsConnection(callbacks: ServerSentEventsConnectionCallbacks): void {
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const eventSource = new EventSource('/api/server-sent-events-stream');

    eventSource.addEventListener('video_enhancement_job_state_updated', (event) => {
      try {
        const updatedJobData = JSON.parse(event.data);
        callbacksRef.current.onVideoEnhancementJobStateUpdated(updatedJobData);
      } catch { /* ignore parse errors */ }
    });

    eventSource.addEventListener('processing_log_entry_emitted', (event) => {
      try {
        const logEntryData = JSON.parse(event.data);
        callbacksRef.current.onProcessingLogEntryEmitted(logEntryData);
      } catch { /* ignore */ }
    });

    eventSource.addEventListener('hardware_resource_stats_updated', (event) => {
      try {
        const statsData = JSON.parse(event.data);
        callbacksRef.current.onHardwareResourceStatsUpdated(statsData);
      } catch { /* ignore */ }
    });

    return () => {
      eventSource.close();
    };
  }, []);
}
```

- [ ] **Step 2: Create the jobs context provider**

Create `src/context/video-enhancement-jobs-context.tsx`:
```typescript
'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { VideoEnhancementJob, CreateVideoEnhancementJobsRequestBody } from '@/types/video-enhancement-types';

interface VideoEnhancementJobsContextValue {
  videoEnhancementJobs: VideoEnhancementJob[];
  reloadVideoEnhancementJobsFromServer: () => Promise<void>;
  addNewVideoEnhancementJobsToQueue: (
    selectedFilePaths: string[],
    jobConfiguration: Omit<CreateVideoEnhancementJobsRequestBody, 'selectedVideoFilePaths'>
  ) => Promise<void>;
  startSingleJobProcessing: (jobId: number) => Promise<void>;
  pauseSingleJobProcessing: (jobId: number) => Promise<void>;
  resumeSingleJobProcessing: (jobId: number) => Promise<void>;
  cancelSingleJobProcessing: (jobId: number) => Promise<void>;
  removeSingleJobFromQueue: (jobId: number) => Promise<void>;
  reorderJobQueuePosition: (jobId: number, direction: 'up' | 'down') => Promise<void>;
  updateSingleJobConfiguration: (jobId: number, configUpdate: object) => Promise<void>;
  startAllPendingJobsProcessing: () => Promise<void>;
  clearCompletedAndErroredJobs: () => Promise<void>;
  handleJobStateUpdateFromSse: (updatedJob: VideoEnhancementJob) => void;
}

const VideoEnhancementJobsContext = createContext<VideoEnhancementJobsContextValue | null>(null);

export function useVideoEnhancementJobsContext(): VideoEnhancementJobsContextValue {
  const context = useContext(VideoEnhancementJobsContext);
  if (!context) throw new Error('useVideoEnhancementJobsContext must be inside VideoEnhancementJobsProvider');
  return context;
}

async function fetchApiEndpoint(url: string, options?: RequestInit) {
  const response = await fetch(url, options);
  return response.json();
}

export function VideoEnhancementJobsProvider({ children }: { children: React.ReactNode }) {
  const [videoEnhancementJobs, setVideoEnhancementJobs] = useState<VideoEnhancementJob[]>([]);

  const reloadVideoEnhancementJobsFromServer = useCallback(async () => {
    const data = await fetchApiEndpoint('/api/video-enhancement-jobs');
    if (data.jobs) setVideoEnhancementJobs(data.jobs);
    else if (Array.isArray(data)) setVideoEnhancementJobs(data);
  }, []);

  useEffect(() => { reloadVideoEnhancementJobsFromServer(); }, [reloadVideoEnhancementJobsFromServer]);

  const handleJobStateUpdateFromSse = useCallback((updatedJob: VideoEnhancementJob) => {
    setVideoEnhancementJobs((previousJobs) => {
      const jobIndex = previousJobs.findIndex((j) => j.enhancementJobId === updatedJob.enhancementJobId);
      if (jobIndex >= 0) {
        const updatedJobs = [...previousJobs];
        updatedJobs[jobIndex] = updatedJob;
        return updatedJobs;
      }
      return [...previousJobs, updatedJob];
    });
  }, []);

  const addNewVideoEnhancementJobsToQueue = useCallback(async (
    selectedFilePaths: string[],
    jobConfiguration: Omit<CreateVideoEnhancementJobsRequestBody, 'selectedVideoFilePaths'>
  ) => {
    await fetchApiEndpoint('/api/video-enhancement-jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ selectedVideoFilePaths: selectedFilePaths, ...jobConfiguration }),
    });
    await reloadVideoEnhancementJobsFromServer();
  }, [reloadVideoEnhancementJobsFromServer]);

  const startSingleJobProcessing = useCallback(async (jobId: number) => {
    await fetchApiEndpoint(`/api/video-enhancement-jobs/${jobId}/start-processing`, { method: 'POST' });
  }, []);

  const pauseSingleJobProcessing = useCallback(async (jobId: number) => {
    await fetchApiEndpoint(`/api/video-enhancement-jobs/${jobId}/pause-processing`, { method: 'POST' });
  }, []);

  const resumeSingleJobProcessing = useCallback(async (jobId: number) => {
    await fetchApiEndpoint(`/api/video-enhancement-jobs/${jobId}/resume-processing`, { method: 'POST' });
  }, []);

  const cancelSingleJobProcessing = useCallback(async (jobId: number) => {
    await fetchApiEndpoint(`/api/video-enhancement-jobs/${jobId}`, { method: 'DELETE' });
  }, []);

  const removeSingleJobFromQueue = useCallback(async (jobId: number) => {
    await fetchApiEndpoint(`/api/video-enhancement-jobs/${jobId}/remove-from-queue`, { method: 'DELETE' });
    setVideoEnhancementJobs((prev) => prev.filter((j) => j.enhancementJobId !== jobId));
  }, []);

  const reorderJobQueuePosition = useCallback(async (jobId: number, direction: 'up' | 'down') => {
    await fetchApiEndpoint(`/api/video-enhancement-jobs/${jobId}/reorder-queue-position`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ direction }),
    });
    await reloadVideoEnhancementJobsFromServer();
  }, [reloadVideoEnhancementJobsFromServer]);

  const updateSingleJobConfiguration = useCallback(async (jobId: number, configUpdate: object) => {
    await fetchApiEndpoint(`/api/video-enhancement-jobs/${jobId}/update-job-configuration`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(configUpdate),
    });
    await reloadVideoEnhancementJobsFromServer();
  }, [reloadVideoEnhancementJobsFromServer]);

  const startAllPendingJobsProcessing = useCallback(async () => {
    await fetchApiEndpoint('/api/video-enhancement-jobs/start-all-pending-jobs', { method: 'POST' });
    await reloadVideoEnhancementJobsFromServer();
  }, [reloadVideoEnhancementJobsFromServer]);

  const clearCompletedAndErroredJobs = useCallback(async () => {
    await fetchApiEndpoint('/api/video-enhancement-jobs/clear-completed-and-errored-jobs', { method: 'POST' });
    await reloadVideoEnhancementJobsFromServer();
  }, [reloadVideoEnhancementJobsFromServer]);

  const contextValue: VideoEnhancementJobsContextValue = {
    videoEnhancementJobs,
    reloadVideoEnhancementJobsFromServer,
    addNewVideoEnhancementJobsToQueue,
    startSingleJobProcessing,
    pauseSingleJobProcessing,
    resumeSingleJobProcessing,
    cancelSingleJobProcessing,
    removeSingleJobFromQueue,
    reorderJobQueuePosition,
    updateSingleJobConfiguration,
    startAllPendingJobsProcessing,
    clearCompletedAndErroredJobs,
    handleJobStateUpdateFromSse,
  };

  return (
    <VideoEnhancementJobsContext.Provider value={contextValue}>
      {children}
    </VideoEnhancementJobsContext.Provider>
  );
}
```

- [ ] **Step 3: Create hardware monitoring and log contexts**

Create `src/context/hardware-monitoring-context.tsx`:
```typescript
'use client';

import { createContext, useCallback, useContext, useState } from 'react';
import type { HardwareResourceStats } from '@/types/video-enhancement-types';

interface HardwareMonitoringContextValue {
  currentHardwareStats: HardwareResourceStats | null;
  handleHardwareStatsUpdateFromSse: (stats: HardwareResourceStats) => void;
}

const HardwareMonitoringContext = createContext<HardwareMonitoringContextValue | null>(null);

export function useHardwareMonitoringContext(): HardwareMonitoringContextValue {
  const context = useContext(HardwareMonitoringContext);
  if (!context) throw new Error('useHardwareMonitoringContext must be inside HardwareMonitoringProvider');
  return context;
}

export function HardwareMonitoringProvider({ children }: { children: React.ReactNode }) {
  const [currentHardwareStats, setCurrentHardwareStats] = useState<HardwareResourceStats | null>(null);

  const handleHardwareStatsUpdateFromSse = useCallback((stats: HardwareResourceStats) => {
    setCurrentHardwareStats(stats);
  }, []);

  return (
    <HardwareMonitoringContext.Provider value={{ currentHardwareStats, handleHardwareStatsUpdateFromSse }}>
      {children}
    </HardwareMonitoringContext.Provider>
  );
}
```

Create `src/context/processing-log-entries-context.tsx`:
```typescript
'use client';

import { createContext, useCallback, useContext, useState } from 'react';

export interface ProcessingLogEntry {
  logEntryTimestamp: string;
  logEntryLevel: string;
  logEntryMessage: string;
  relatedEnhancementJobId: number | null;
}

const MAXIMUM_LOG_ENTRIES_TO_KEEP = 200;

interface ProcessingLogEntriesContextValue {
  processingLogEntries: ProcessingLogEntry[];
  handleNewLogEntryFromSse: (logEntry: ProcessingLogEntry) => void;
  clearAllProcessingLogEntries: () => void;
}

const ProcessingLogEntriesContext = createContext<ProcessingLogEntriesContextValue | null>(null);

export function useProcessingLogEntriesContext(): ProcessingLogEntriesContextValue {
  const context = useContext(ProcessingLogEntriesContext);
  if (!context) throw new Error('useProcessingLogEntriesContext must be inside ProcessingLogEntriesProvider');
  return context;
}

export function ProcessingLogEntriesProvider({ children }: { children: React.ReactNode }) {
  const [processingLogEntries, setProcessingLogEntries] = useState<ProcessingLogEntry[]>([]);

  const handleNewLogEntryFromSse = useCallback((logEntry: ProcessingLogEntry) => {
    setProcessingLogEntries((previousEntries) => {
      const updatedEntries = [...previousEntries, logEntry];
      if (updatedEntries.length > MAXIMUM_LOG_ENTRIES_TO_KEEP) {
        return updatedEntries.slice(-MAXIMUM_LOG_ENTRIES_TO_KEEP);
      }
      return updatedEntries;
    });
  }, []);

  const clearAllProcessingLogEntries = useCallback(() => {
    setProcessingLogEntries([]);
  }, []);

  return (
    <ProcessingLogEntriesContext.Provider value={{ processingLogEntries, handleNewLogEntryFromSse, clearAllProcessingLogEntries }}>
      {children}
    </ProcessingLogEntriesContext.Provider>
  );
}
```

- [ ] **Step 4: Commit contexts and hooks**

```bash
git add src/hooks/ src/context/
git commit -m "feat: implement SSE client hook and context providers for jobs, hardware stats, and logs"
```

---

## Task 14: Build UI Components with shadcn/ui

This is a large task. The UI components will be built progressively. Due to the size of this task, only the component file structure and key component implementations are shown. Each component ports the logic from the existing JSX files.

**Files:**
- Create: All files under `src/components/` as listed in the spec

- [ ] **Step 1: Create the main page layout and SSE wiring**

Create `src/app/layout.tsx`:
```typescript
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'AI Video Enhancer',
  description: 'Upscale and enhance videos using AI models (Real-ESRGAN, RIFE)',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
```

Update `src/app/page.tsx` — this is the main dashboard that wires everything together:
```typescript
'use client';

import { useCallback, useEffect, useState } from 'react';
import { VideoEnhancementJobsProvider, useVideoEnhancementJobsContext } from '@/context/video-enhancement-jobs-context';
import { HardwareMonitoringProvider, useHardwareMonitoringContext } from '@/context/hardware-monitoring-context';
import { ProcessingLogEntriesProvider, useProcessingLogEntriesContext } from '@/context/processing-log-entries-context';
import { useServerSentEventsConnection } from '@/hooks/use-server-sent-events-connection';
import { DEFAULT_ENHANCEMENT_CONFIGURATION } from '@/lib/enhancement-configuration-constants';
import type { DefaultEnhancementConfigurationState } from '@/types/video-enhancement-types';

// Placeholder components — will be implemented in subsequent steps
function ApplicationHeaderWithSystemStats() {
  return <div className="text-lg font-bold p-4">AI Video Enhancer</div>;
}
function TopActionBar({ onSelectFiles }: { onSelectFiles: () => void }) {
  return <button onClick={onSelectFiles} className="p-2 bg-zinc-800 rounded">Add Files</button>;
}
function DefaultConfigurationPanel({ config, onConfigChange }: any) {
  return <div className="p-4 text-sm text-zinc-500">Config panel placeholder</div>;
}
function JobQueuePanel() {
  return <div className="p-4 text-sm text-zinc-500">Job queue placeholder</div>;
}
function RealTimeLogViewerPanel() {
  return <div className="p-4 text-sm text-zinc-500">Log viewer placeholder</div>;
}

function DashboardWithSseWiring() {
  const { handleJobStateUpdateFromSse } = useVideoEnhancementJobsContext();
  const { handleHardwareStatsUpdateFromSse } = useHardwareMonitoringContext();
  const { handleNewLogEntryFromSse } = useProcessingLogEntriesContext();

  useServerSentEventsConnection({
    onVideoEnhancementJobStateUpdated: handleJobStateUpdateFromSse,
    onHardwareResourceStatsUpdated: handleHardwareStatsUpdateFromSse,
    onProcessingLogEntryEmitted: handleNewLogEntryFromSse,
  });

  const [enhancementConfig, setEnhancementConfig] = useState<DefaultEnhancementConfigurationState>(
    DEFAULT_ENHANCEMENT_CONFIGURATION
  );

  const handleConfigFieldChange = useCallback((fieldName: string, fieldValue: any) => {
    setEnhancementConfig((prev) => ({ ...prev, [fieldName]: fieldValue }));
  }, []);

  return (
    <div className="max-w-[1400px] mx-auto p-4 space-y-4">
      <ApplicationHeaderWithSystemStats />
      <TopActionBar onSelectFiles={() => { /* TODO: open file browser */ }} />
      <DefaultConfigurationPanel config={enhancementConfig} onConfigChange={handleConfigFieldChange} />
      <JobQueuePanel />
      <RealTimeLogViewerPanel />
    </div>
  );
}

export default function VideoEnhancerDashboardPage() {
  return (
    <VideoEnhancementJobsProvider>
      <HardwareMonitoringProvider>
        <ProcessingLogEntriesProvider>
          <DashboardWithSseWiring />
        </ProcessingLogEntriesProvider>
      </HardwareMonitoringProvider>
    </VideoEnhancementJobsProvider>
  );
}
```

- [ ] **Step 2: Verify the app builds and runs**

```bash
npm run build
npm run dev
```

Open `http://localhost:3000` — should show the placeholder dashboard with "AI Video Enhancer" header.

- [ ] **Step 3: Commit main page with placeholder components**

```bash
git add src/app/layout.tsx src/app/page.tsx
git commit -m "feat: implement main dashboard page with SSE wiring and placeholder components"
```

- [ ] **Step 4: Build all UI components (iterative)**

This step involves creating each component file listed in the spec. The components should be built one by one, following the structure from the existing JSX files but using shadcn/ui components and TypeScript.

Each component should:
1. Use shadcn/ui primitives (Card, Button, Select, Dialog, Progress, Badge, etc.)
2. Import types from `@/types/video-enhancement-types`
3. Use context hooks for state access
4. Follow the verbose naming convention

The components to build (in order of dependency):
1. `src/components/configuration/target-resolution-selector.tsx`
2. `src/components/configuration/target-framerate-selector.tsx`
3. `src/components/configuration/upscaling-model-selector.tsx`
4. `src/components/configuration/video-split-count-selector.tsx`
5. `src/components/configuration/output-directory-path-selector.tsx`
6. `src/components/configuration/default-configuration-panel.tsx`
7. `src/components/job-queue/hardware-resource-usage-badge.tsx`
8. `src/components/job-queue/enhancement-job-progress-indicator.tsx`
9. `src/components/job-queue/enhancement-job-action-buttons.tsx`
10. `src/components/job-queue/enhancement-job-ready-configuration.tsx`
11. `src/components/job-queue/enhancement-job-split-part-card.tsx`
12. `src/components/job-queue/enhancement-job-split-parts-list.tsx`
13. `src/components/job-queue/enhancement-job-card.tsx`
14. `src/components/job-queue/job-queue-bulk-actions-menu.tsx`
15. `src/components/job-queue/job-queue-panel.tsx`
16. `src/components/log-viewer/log-entry-line-item.tsx`
17. `src/components/log-viewer/real-time-log-viewer-panel.tsx`
18. `src/components/file-dialogs/video-file-browser-dialog.tsx`
19. `src/components/file-dialogs/output-folder-picker-dialog.tsx`
20. `src/components/application-header-with-system-stats.tsx`
21. `src/components/top-action-bar.tsx`

After building each component, replace the placeholder in `page.tsx` with the real import.

- [ ] **Step 5: Commit all UI components**

```bash
git add src/components/
git commit -m "feat: implement all UI components with shadcn/ui for config, queue, logs, and file dialogs"
```

- [ ] **Step 6: Wire all real components into page.tsx, remove placeholders**

Replace all placeholder components in `src/app/page.tsx` with real imports and integrate file browser dialog state.

- [ ] **Step 7: Commit final page integration**

```bash
git add src/app/page.tsx
git commit -m "feat: integrate all real components into dashboard page, remove placeholders"
```

---

## Task 15: Set Up Electron Integration

**Files:**
- Create: `electron/electron-main-process.ts`
- Create: `electron/electron-preload-script.ts`
- Modify: `package.json`

- [ ] **Step 1: Install Electron and electron-builder dependencies**

```bash
npm install --save-dev electron electron-builder concurrently wait-on
```

- [ ] **Step 2: Create Electron main process**

Create `electron/electron-main-process.ts`:
```typescript
import { app, BrowserWindow } from 'electron';
import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import path from 'node:path';
import http from 'node:http';

let mainApplicationWindow: BrowserWindow | null = null;
let nextJsServerProcess: ChildProcess | null = null;
let selectedServerPort = 0;

function findAvailableServerPort(): Promise<number> {
  return new Promise((resolve) => {
    const tempServer = http.createServer();
    tempServer.listen(0, () => {
      const address = tempServer.address();
      const port = typeof address === 'object' && address ? address.port : 3000;
      tempServer.close(() => resolve(port));
    });
  });
}

function waitForServerReadiness(serverPort: number, maxAttempts: number = 30): Promise<void> {
  return new Promise((resolve, reject) => {
    let attemptCount = 0;
    const healthCheckInterval = setInterval(() => {
      attemptCount++;
      http.get(`http://localhost:${serverPort}`, (response) => {
        if (response.statusCode === 200 || response.statusCode === 304) {
          clearInterval(healthCheckInterval);
          resolve();
        }
      }).on('error', () => {
        if (attemptCount >= maxAttempts) {
          clearInterval(healthCheckInterval);
          reject(new Error('Next.js server failed to start'));
        }
      });
    }, 1000);
  });
}

async function spawnNextJsStandaloneServer(): Promise<void> {
  selectedServerPort = await findAvailableServerPort();

  const standaloneServerPath = path.join(__dirname, '..', '.next', 'standalone', 'server.js');

  nextJsServerProcess = spawn('node', [standaloneServerPath], {
    env: {
      ...process.env,
      PORT: String(selectedServerPort),
      HOSTNAME: 'localhost',
    },
    stdio: 'inherit',
  });

  nextJsServerProcess.on('error', (error) => {
    console.error('Failed to start Next.js server:', error);
  });

  await waitForServerReadiness(selectedServerPort);
}

async function createMainApplicationWindow(): Promise<void> {
  mainApplicationWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'AI Video Enhancer',
    webPreferences: {
      preload: path.join(__dirname, 'electron-preload-script.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  await mainApplicationWindow.loadURL(`http://localhost:${selectedServerPort}`);

  mainApplicationWindow.on('closed', () => {
    mainApplicationWindow = null;
  });
}

app.on('ready', async () => {
  try {
    await spawnNextJsStandaloneServer();
    await createMainApplicationWindow();
  } catch (error) {
    console.error('Failed to initialize application:', error);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (nextJsServerProcess) {
    nextJsServerProcess.kill();
    nextJsServerProcess = null;
  }
  app.quit();
});

app.on('before-quit', () => {
  if (nextJsServerProcess) {
    nextJsServerProcess.kill();
    nextJsServerProcess = null;
  }
});
```

- [ ] **Step 3: Create Electron preload script**

Create `electron/electron-preload-script.ts`:
```typescript
// Minimal preload — no heavy IPC needed since all communication goes through Next.js HTTP
import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('electronApi', {
  isElectron: true,
});
```

- [ ] **Step 4: Add Electron scripts to package.json**

Add these scripts to `package.json`:
```json
{
  "main": "electron/electron-main-process.js",
  "scripts": {
    "electron:dev": "concurrently \"npm run dev\" \"wait-on http://localhost:3000 && electron .\"",
    "electron:build": "npm run build && electron-builder",
    "electron:start": "npm run build && electron ."
  }
}
```

- [ ] **Step 5: Create electron-builder configuration**

Create `electron-builder.yml`:
```yaml
appId: com.ai-video-enhancer.app
productName: AI Video Enhancer
directories:
  output: dist-electron
files:
  - electron/**/*.js
  - .next/standalone/**/*
  - .next/static/**/*
  - public/**/*
win:
  target:
    - nsis
  icon: public/favicon.svg
linux:
  target:
    - AppImage
    - deb
  icon: public/favicon.svg
nsis:
  oneClick: false
  allowToChangeInstallationDirectory: true
```

- [ ] **Step 6: Compile Electron TypeScript files**

Create `electron/tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "outDir": ".",
    "rootDir": ".",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["*.ts"]
}
```

```bash
cd electron && npx tsc && cd ..
```

- [ ] **Step 7: Test Electron dev mode**

```bash
npm run electron:dev
```

Expected: Next.js dev server starts, Electron window opens loading the app.

- [ ] **Step 8: Commit Electron integration**

```bash
git add electron/ electron-builder.yml package.json
git commit -m "feat: set up Electron integration with Next.js standalone server and electron-builder packaging"
```

---

## Task 16: Final Integration Testing and Cleanup

- [ ] **Step 1: Verify full build pipeline**

```bash
npm run build
```
Expected: Next.js standalone build succeeds.

- [ ] **Step 2: Test all API endpoints manually**

Start the dev server and test each endpoint:
```bash
npm run dev
```

Test with curl:
```bash
curl http://localhost:3000/api/file-system-browser/list-available-drives
curl http://localhost:3000/api/hardware-monitoring
curl http://localhost:3000/api/application-settings
curl http://localhost:3000/api/video-enhancement-jobs
```

- [ ] **Step 3: Test SSE connection**

```bash
curl -N http://localhost:3000/api/server-sent-events-stream
```
Expected: Receives heartbeat events every 15 seconds and hardware stats every 3 seconds.

- [ ] **Step 4: Test full processing pipeline**

1. Open `http://localhost:3000`
2. Use file browser to select a test video
3. Configure upscaling (2x, realesr-animevideov3)
4. Start job
5. Verify progress updates via SSE
6. Verify output file is created

- [ ] **Step 5: Clean up old Flask backend and React frontend references**

After confirming everything works, the old `backend/` and `frontend/` directories can be archived or removed (user decision).

- [ ] **Step 6: Create requirements documentation**

Create a brief note in the project about runtime dependencies:
- Node.js 20+
- Video2X CLI at `C:\tools\video2x\video2x.exe`
- ffmpeg and ffprobe in PATH
- NVIDIA GPU with drivers (for nvidia-smi)

- [ ] **Step 7: Final commit**

```bash
git add -A
git commit -m "feat: complete migration to Next.js + Electron — all features ported from Flask+React"
```

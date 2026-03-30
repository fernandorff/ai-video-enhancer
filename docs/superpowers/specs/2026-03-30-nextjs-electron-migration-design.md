# AI Video Enhancer — Migration to Next.js + Electron

**Date:** 2026-03-30
**Status:** Approved
**Scope:** Full rewrite — Flask+React+Vite → Next.js 16 + Electron + shadcn/ui

---

## 1. Overview

Migrate the AI Video Enhancer desktop application from a Flask backend + React/Vite frontend to a unified Next.js 16 standalone app running inside Electron. The app upscales and enhances videos using Video2X (Real-ESRGAN, RIFE) via CLI, with real-time job monitoring and GPU stats.

### Goals

- Eliminate Python/Flask dependency — single Node.js runtime
- Modernize UI with shadcn/ui + Tailwind CSS (dark theme default)
- Replace Socket.IO with SSE (Server-Sent Events)
- Maintain all existing features: job queue, video splitting, GPU monitoring, state persistence
- Package as installable desktop app for Windows and Linux via electron-builder

### Non-Goals

- Distributed/cloud processing
- Database migration (keeping state.json)
- Mobile support

---

## 2. Architecture

```
Electron (electron-builder)
└── Next.js Standalone Server (Node.js)
    ├── Frontend (App Router + shadcn/ui + Tailwind)
    │   ├── Dashboard (job queue, progress, stats)
    │   ├── Config Panel (resolution, FPS, model, output)
    │   └── Log Viewer (real-time via SSE)
    │
    ├── Route Handlers (/api/*)
    │   ├── /api/video-enhancement-jobs → CRUD, start, pause, cancel
    │   ├── /api/file-system-browser → file/folder browser
    │   ├── /api/hardware-monitoring → nvidia-smi + system stats
    │   ├── /api/video-metadata-analysis → ffprobe metadata
    │   ├── /api/application-settings → app settings
    │   └── /api/server-sent-events-stream → SSE stream (progress + logs + stats)
    │
    └── Core Processing (child_process)
        ├── Video2X CLI (Real-ESRGAN, RIFE)
        ├── ffmpeg (split, merge, audio)
        └── ffprobe (video analysis)

Persistence: application-state.json (local file via fs)
```

### Key Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Backend | Next.js Route Handlers | Eliminates Flask, single runtime |
| Real-time | SSE (Server-Sent Events) | All communication is server→client, no bidirectional needed |
| UI framework | shadcn/ui + Tailwind | Modern, polished, dark theme out of the box |
| State | application-state.json (fs) | Simple, zero dependencies, sufficient for desktop app |
| Desktop | Electron + electron-builder | Already in project, proven cross-platform, supports child_process |
| Language | TypeScript | Type safety, better DX |
| Bundler | Next.js standalone output | Self-contained Node.js server, ideal for Electron embedding |

---

## 3. Project Structure

```
ai-video-enhancer/
├── electron/
│   ├── electron-main-process.ts                    # Electron main process (spawn server, create window)
│   └── electron-preload-script.ts                  # Preload script (IPC bridge)
│
├── src/
│   ├── app/
│   │   ├── layout.tsx                              # Root layout (providers, theme)
│   │   ├── page.tsx                                # Dashboard (single page app)
│   │   └── api/
│   │       ├── video-enhancement-jobs/
│   │       │   ├── route.ts                                    # GET (list all jobs), POST (create new jobs)
│   │       │   ├── start-all-pending-jobs/route.ts             # POST (start all ready jobs)
│   │       │   ├── clear-completed-and-errored-jobs/route.ts   # POST (remove finished/failed jobs)
│   │       │   └── [jobId]/
│   │       │       ├── route.ts                                # DELETE (cancel and remove job)
│   │       │       ├── start-processing/route.ts               # POST (start single job)
│   │       │       ├── pause-processing/route.ts               # POST (pause running job)
│   │       │       ├── resume-processing/route.ts              # POST (resume paused job)
│   │       │       ├── update-job-configuration/route.ts       # POST (update job settings)
│   │       │       └── reorder-queue-position/route.ts         # POST (move up/down in queue)
│   │       │
│   │       ├── file-system-browser/
│   │       │   ├── list-available-drives/route.ts              # GET (list system drives)
│   │       │   ├── browse-directory-contents/route.ts          # GET (list files/folders in path)
│   │       │   └── scan-folder-for-videos/route.ts             # POST (recursive video file discovery)
│   │       │
│   │       ├── video-metadata-analysis/route.ts                # POST (ffprobe video info extraction)
│   │       ├── hardware-monitoring/route.ts                    # GET (GPU/CPU/RAM stats snapshot)
│   │       ├── application-settings/route.ts                   # GET/POST (app settings read/write)
│   │       └── server-sent-events-stream/route.ts              # GET (SSE real-time event stream)
│   │
│   ├── components/
│   │   ├── ui/                                     # shadcn/ui base components
│   │   ├── application-header-with-system-stats.tsx
│   │   ├── top-action-bar.tsx                      # Action buttons (add files, start all, etc.)
│   │   │
│   │   ├── configuration/
│   │   │   ├── default-configuration-panel.tsx      # Default settings container
│   │   │   ├── target-resolution-selector.tsx       # Resolution mode + value picker
│   │   │   ├── target-framerate-selector.tsx         # FPS mode + value picker
│   │   │   ├── upscaling-model-selector.tsx          # AI model picker (Real-ESRGAN variants)
│   │   │   ├── video-split-count-selector.tsx        # Split mode (1-4 parts)
│   │   │   └── output-directory-path-selector.tsx    # Output folder picker
│   │   │
│   │   ├── job-queue/
│   │   │   ├── job-queue-panel.tsx                   # Job queue container with list
│   │   │   ├── job-queue-bulk-actions-menu.tsx        # Bulk action buttons (start all, clear, etc.)
│   │   │   ├── enhancement-job-card.tsx              # Individual job display card
│   │   │   ├── enhancement-job-ready-configuration.tsx # Inline config editor for ready jobs
│   │   │   ├── enhancement-job-progress-indicator.tsx  # Progress bar + frame stats + ETA
│   │   │   ├── enhancement-job-action-buttons.tsx     # Per-job action buttons (start, pause, cancel, remove)
│   │   │   ├── enhancement-job-split-parts-list.tsx   # Split parts container
│   │   │   ├── enhancement-job-split-part-card.tsx    # Individual split part display
│   │   │   └── hardware-resource-usage-badge.tsx      # GPU/CPU/RAM usage display badge
│   │   │
│   │   ├── log-viewer/
│   │   │   ├── real-time-log-viewer-panel.tsx         # Log viewer container with filtering
│   │   │   └── log-entry-line-item.tsx                # Individual log line with level coloring
│   │   │
│   │   └── file-dialogs/
│   │       ├── video-file-browser-dialog.tsx          # Video file selection modal
│   │       └── output-folder-picker-dialog.tsx        # Output folder selection modal
│   │
│   ├── context/
│   │   ├── video-enhancement-jobs-context.tsx         # Job CRUD operations + SSE job_update listener
│   │   ├── hardware-monitoring-context.tsx            # GPU/CPU/RAM stats from SSE gpu_stats events
│   │   └── processing-log-entries-context.tsx         # Log entries from SSE log events
│   │
│   ├── lib/
│   │   ├── video-enhancement-processor.ts            # child_process wrappers (Video2X upscaling + RIFE interpolation)
│   │   ├── application-state-persistence-manager.ts  # application-state.json atomic read/write
│   │   ├── gpu-hardware-stats-monitor.ts             # nvidia-smi XML parser + os module CPU/RAM
│   │   ├── video-metadata-analyzer.ts                # ffprobe wrapper for video info extraction
│   │   ├── file-system-navigation-service.ts         # Drive listing, directory browsing, video file scanning
│   │   ├── server-sent-events-broadcast-manager.ts   # SSE connection registry + broadcast to all clients
│   │   ├── video-splitting-and-merging-service.ts    # ffmpeg split/concat/audio-merge operations
│   │   └── enhancement-configuration-constants.ts    # Resolution presets, FPS presets, model configs, status styles
│   │
│   ├── hooks/
│   │   └── use-server-sent-events-connection.ts      # SSE client hook (EventSource + auto-reconnect + event dispatch)
│   │
│   └── types/
│       └── video-enhancement-types.ts                # All TypeScript interfaces and type definitions
│
├── public/
│   └── favicon.svg
│
├── next.config.ts                                    # output: "standalone"
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── components.json                                   # shadcn/ui config
└── electron-builder.yml                              # Build config (Windows .exe, Linux .AppImage)
```

---

## 4. SSE Implementation

### Server-side (`/api/server-sent-events-stream/route.ts`)

Single SSE endpoint that multiplexes three event types:

```
GET /api/server-sent-events-stream → SSE stream
  event: video_enhancement_job_state_updated    data: { complete job object }
  event: processing_log_entry_emitted           data: { timestamp, logLevel, logMessage, relatedJobId? }
  event: hardware_resource_stats_updated        data: { gpuStats, cpuUtilizationPercent, ramStats, activeGpuProcesses }
  event: connection_heartbeat_ping              data: { serverTimestamp }
```

- Heartbeat every 15 seconds to keep connection alive
- Job updates emitted when processing state changes
- Log events emitted from Video2X/ffmpeg stdout/stderr parsing
- GPU stats polled and emitted every 3 seconds

### Client-side (`use-server-sent-events-connection.ts` hook)

- Native `EventSource` API
- Auto-reconnect on disconnect (built-in browser behavior)
- Dispatches events to respective contexts (jobs, logs, hardware monitoring)

### SSE Broadcast Manager (server-side singleton)

- `activeClientResponseStreams: Set<ReadableStreamController>` — maintains all connected SSE clients
- `broadcastEventToAllClients(eventType: string, eventPayload: object)` — push to all connected clients
- `registerNewClientConnection(controller)` / `removeDisconnectedClient(controller)` — lifecycle management
- Used by video-enhancement-processor, gpu-hardware-stats-monitor, and application-state-persistence-manager to emit events

---

## 5. Electron Integration

### Main Process (`electron/electron-main-process.ts`)

1. `spawnNextJsStandaloneServer()` — start server on random available port
2. `waitForServerReadiness(serverPort)` — health check polling until server responds
3. `createMainApplicationWindow(serverPort)` — BrowserWindow pointing to `http://localhost:{port}`
4. `handleApplicationWindowClosed()` — kill Next.js server process → quit app

### Preload Script (`electron/electron-preload-script.ts`)

- Expose minimal IPC bridge for native dialogs (optional, can use web-based file browser)
- No heavy IPC needed — all communication goes through Next.js HTTP

### Build & Packaging (`electron-builder.yml`)

- Include Next.js standalone output + `node_modules` subset
- Include Video2X binary path configuration
- Targets:
  - Windows: `.exe` installer (NSIS)
  - Linux: `.AppImage` + `.deb`

---

## 6. Core Processing

### Video Enhancement Processor (`lib/video-enhancement-processor.ts`)

Wraps all CLI tool interactions via `child_process.spawn()`:

Key methods:
- `startVideoUpscalingWithRealEsrgan(jobConfiguration)` — spawn Video2X with Real-ESRGAN model
- `startFrameInterpolationWithRife(jobConfiguration)` — spawn Video2X with RIFE model
- `parseVideo2xProgressOutputLine(stdoutLine)` — extract frame count, percentage, ETA from output
- `handleVideoProcessingError(stderrOutput, jobId)` — parse error messages and update job state
- `cancelRunningVideoProcess(processId)` — kill spawned process and update job status

Emits events through SSE broadcast manager.

### Video Splitting and Merging Service (`lib/video-splitting-and-merging-service.ts`)

Key methods:
- `splitVideoIntoEqualParts(inputFilePath, numberOfParts, tempOutputDirectory)` — ffmpeg split
- `concatenateProcessedVideoParts(partFilePaths, finalOutputPath)` — ffmpeg concat
- `mergeAudioAndSubtitlesFromOriginal(originalVideoPath, processedVideoPath, finalOutputPath)` — ffmpeg stream copy

### GPU Hardware Stats Monitor (`lib/gpu-hardware-stats-monitor.ts`)

Key methods:
- `startPeriodicHardwareStatsPolling(pollingIntervalMilliseconds)` — begins 3s polling loop
- `queryNvidiaSmiForGpuStats()` — spawns nvidia-smi, parses XML output
- `getSystemCpuUtilizationPercent()` — Node.js `os.cpus()` calculation
- `getSystemMemoryUsageStats()` — Node.js `os.totalmem()` / `os.freemem()`
- `parseNvidiaSmiXmlOutput(xmlString)` — extract utilization, memory, temperature, processes
- `stopPeriodicHardwareStatsPolling()` — cleanup on app shutdown

### Application State Persistence Manager (`lib/application-state-persistence-manager.ts`)

Key methods:
- `loadApplicationStateFromDisk()` — read and parse application-state.json
- `saveApplicationStateToDisk(applicationState)` — atomic write (temp file + rename)
- `getVideoEnhancementJobQueue()` — return current job list
- `updateVideoEnhancementJobInState(jobId, updatedJobFields)` — partial job update
- `addNewVideoEnhancementJobToQueue(newJobData)` — append job with auto-incremented ID
- `removeVideoEnhancementJobFromState(jobId)` — delete job from queue
- `getApplicationSettings()` / `updateApplicationSettings(settingsUpdate)` — settings CRUD

### Video Metadata Analyzer (`lib/video-metadata-analyzer.ts`)

Key methods:
- `extractVideoMetadataWithFfprobe(videoFilePath)` — spawn ffprobe, parse JSON output
- `parseVideoResolutionFromFfprobeStream(videoStream)` — extract width, height
- `parseVideoFramerateFromFfprobeStream(videoStream)` — extract FPS from r_frame_rate
- `parseAudioCodecFromFfprobeStream(audioStream)` — extract audio codec name
- `countSubtitleStreamsInVideo(ffprobeOutput)` — count subtitle tracks

### File System Navigation Service (`lib/file-system-navigation-service.ts`)

Key methods:
- `listAvailableSystemDrives()` — enumerate mounted drives (Windows drive letters, Linux mount points)
- `listDirectoryContentsWithMetadata(directoryPath)` — list files/folders with size, date, type
- `recursivelyFindAllVideoFilesInDirectory(rootDirectoryPath)` — scan for supported video extensions
- `filterFilesByVideoExtensions(fileList)` — filter to .mkv, .mp4, .avi, .webm, .mov, .m4v
- `getFormattedFileSizeString(fileSizeInBytes)` — human-readable file size

---

## 7. Data Types (`types/video-enhancement-types.ts`)

```typescript
// ─── Job Types ───────────────────────────────────────────────

interface VideoEnhancementJob {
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

  targetOutputWidthPixels: number;
  targetOutputHeightPixels: number;
  targetOutputFramesPerSecond: number;

  selectedUpscalingModelName: string;
  videoSplitPartCount: number;

  processingProgressPercent: number;       // 0-100
  currentProcessedFrameNumber: number;
  totalFrameCountToProcess: number;
  currentProcessingFramesPerSecond: number;
  estimatedTimeRemainingDisplay: string;

  processingErrorMessage?: string;
  videoSplitParts?: VideoEnhancementJobSplitPart[];

  jobCreatedAtTimestamp: string;
  jobProcessingStartedAtTimestamp?: string;
  jobCompletedAtTimestamp?: string;
}

type VideoEnhancementJobStatus =
  | 'ready_for_processing'
  | 'queued_waiting_to_start'
  | 'starting_initialization'
  | 'actively_processing'
  | 'completed_successfully'
  | 'failed_with_error'
  | 'cancelled_by_user'
  | 'paused_by_user';

interface VideoEnhancementJobSplitPart {
  splitPartIndex: number;
  splitPartStatus: VideoEnhancementJobStatus;
  splitPartProgressPercent: number;
  splitPartInputFilePath: string;
  splitPartOutputFilePath: string;
}

// ─── Hardware Monitoring Types ───────────────────────────────

interface HardwareResourceStats {
  gpuDeviceName: string;
  gpuUtilizationPercent: number;
  gpuMemoryUsedMegabytes: number;
  gpuMemoryTotalMegabytes: number;
  gpuTemperatureCelsius: number;
  cpuUtilizationPercent: number;
  systemRamUsedMegabytes: number;
  systemRamTotalMegabytes: number;
  activeGpuProcesses: GpuActiveProcess[];
}

interface GpuActiveProcess {
  processId: number;
  processName: string;
  gpuMemoryUsedMegabytes: number;
}

// ─── Settings Types ──────────────────────────────────────────

interface ApplicationSettings {
  defaultOutputDirectoryPath: string;
  lastBrowsedDirectoryPath: string;
  maximumParallelProcessingJobs: number;
  applicationThemePreference: 'dark' | 'light';
}

// ─── Video Metadata Types ────────────────────────────────────

interface VideoFileMetadata {
  videoWidthPixels: number;
  videoHeightPixels: number;
  videoFramesPerSecond: number;
  videoCodecName: string;
  videoDurationSeconds: number;
  videoFileSizeBytes: number;
  audioCodecName?: string;
  subtitleTrackCount: number;
}

// ─── File System Types ───────────────────────────────────────

interface FileSystemDirectoryEntry {
  entryName: string;
  entryFullPath: string;
  entryType: 'file' | 'directory';
  entryFileSizeBytes?: number;
  entryLastModifiedTimestamp: string;
}

interface SystemDriveInfo {
  driveMountPath: string;     // "C:\" on Windows, "/home" on Linux
  driveLabel?: string;
  driveTotalSpaceBytes: number;
  driveFreeSpaceBytes: number;
}

// ─── SSE Event Types ─────────────────────────────────────────

interface ServerSentEventJobStateUpdated {
  eventType: 'video_enhancement_job_state_updated';
  updatedJobData: VideoEnhancementJob;
}

interface ServerSentEventLogEntryEmitted {
  eventType: 'processing_log_entry_emitted';
  logEntryTimestamp: string;
  logEntryLevel: 'info' | 'warning' | 'error' | 'debug';
  logEntryMessage: string;
  relatedEnhancementJobId?: number;
}

interface ServerSentEventHardwareStatsUpdated {
  eventType: 'hardware_resource_stats_updated';
  hardwareStats: HardwareResourceStats;
}

interface ServerSentEventHeartbeat {
  eventType: 'connection_heartbeat_ping';
  serverTimestamp: string;
}

type ServerSentEventPayload =
  | ServerSentEventJobStateUpdated
  | ServerSentEventLogEntryEmitted
  | ServerSentEventHardwareStatsUpdated
  | ServerSentEventHeartbeat;

// ─── Configuration Constants Types ───────────────────────────

interface ResolutionPresetOption {
  presetDisplayLabel: string;        // "1080p Full HD"
  presetWidthPixels: number;
  presetHeightPixels: number;
}

interface FrameratePresetOption {
  presetDisplayLabel: string;        // "60 FPS"
  presetFramesPerSecond: number;
}

interface UpscalingModelConfiguration {
  modelIdentifier: string;           // "realesr-animevideov3"
  modelDisplayName: string;          // "Real-ESRGAN Anime Video v3"
  modelDescription: string;          // "Fast, supports 2x/3x/4x, optimized for anime"
  supportedScaleFactors: number[];   // [2, 3, 4]
  estimatedRelativeSpeed: string;    // "fast" | "medium" | "slow"
}

type ResolutionSelectionMode = 'keep_original' | 'multiplier' | 'preset' | 'custom_dimensions';
type FramerateSelectionMode = 'keep_original' | 'multiplier' | 'preset' | 'custom_framerate';
```

---

## 8. Feature Parity Checklist

All features from the current Flask+React app will be preserved:

| Feature | Current (Flask) | New (Next.js) |
|---------|----------------|---------------|
| File browser | REST + custom modal | Route Handler + shadcn Dialog |
| Video analysis | ffprobe via subprocess | ffprobe via child_process |
| Job queue CRUD | Flask endpoints | Route Handlers |
| Upscaling (Real-ESRGAN) | Video2X via subprocess | Video2X via child_process |
| Frame interpolation (RIFE) | Video2X via subprocess | Video2X via child_process |
| Video splitting | ffmpeg via subprocess | ffmpeg via child_process |
| Audio/subtitle merging | ffmpeg via subprocess | ffmpeg via child_process |
| Real-time progress | Socket.IO | SSE |
| GPU/CPU monitoring | nvidia-smi + psutil | nvidia-smi + os module |
| State persistence | state.json (Python) | application-state.json (Node.js fs) |
| Theme toggle | Tailwind classes | shadcn/ui theme + Tailwind |
| Desktop app | Electron + pywebview | Electron only |
| Queue reordering | move up/down | move up/down |
| Parallel processing | max_parallel setting | maximumParallelProcessingJobs |
| Bulk operations | start-all, clear | start-all-pending-jobs, clear-completed-and-errored-jobs |

---

## 9. Migration Strategy

1. **Scaffold** — Create Next.js 16 project with TypeScript, shadcn/ui, Tailwind
2. **Types** — Define all TypeScript interfaces in `video-enhancement-types.ts`
3. **Core libs** — Port video-enhancement-processor, gpu-hardware-stats-monitor, application-state-persistence-manager, file-system-navigation-service, video-metadata-analyzer, video-splitting-and-merging-service from Python to TypeScript
4. **SSE** — Implement server-sent-events-broadcast-manager and use-server-sent-events-connection hook
5. **API layer** — Create all Route Handlers under /api/*
6. **UI components** — Build all components with shadcn/ui (port logic from current JSX)
7. **Integration** — Wire contexts (video-enhancement-jobs-context, hardware-monitoring-context, processing-log-entries-context), hooks, and components together
8. **Electron** — Set up electron-main-process to spawn Next.js standalone server
9. **Packaging** — Configure electron-builder for Windows (.exe NSIS) / Linux (.AppImage + .deb) installers
10. **Testing** — End-to-end testing of full processing pipeline

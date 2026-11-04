import fs from 'node:fs';
import path from 'node:path';
import type {
  PersistedApplicationState,
  VideoEnhancementJob,
  ApplicationSettings,
} from '@/types/video-enhancement-types';
import { APPLICATION_STATE_FILE_NAME } from './enhancement-configuration-constants';

const applicationStateFilePath = path.join(process.env.APPLICATION_DATA_DIRECTORY ?? process.cwd(), APPLICATION_STATE_FILE_NAME);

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

loadApplicationStateFromDisk();

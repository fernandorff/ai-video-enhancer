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

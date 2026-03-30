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

'use client';

import { useCallback, useState } from 'react';
import type { DefaultEnhancementConfigurationState } from '@/types/video-enhancement-types';
import { DEFAULT_ENHANCEMENT_CONFIGURATION } from '@/lib/enhancement-configuration-constants';
import { TooltipProvider } from '@/components/ui/tooltip';
import { VideoEnhancementJobsProvider, useVideoEnhancementJobsContext } from '@/context/video-enhancement-jobs-context';
import { HardwareMonitoringProvider, useHardwareMonitoringContext } from '@/context/hardware-monitoring-context';
import { ProcessingLogEntriesProvider, useProcessingLogEntriesContext } from '@/context/processing-log-entries-context';
import { useServerSentEventsConnection } from '@/hooks/use-server-sent-events-connection';
import { ApplicationHeaderWithSystemStats } from '@/components/application-header-with-system-stats';
import { TopActionBar } from '@/components/top-action-bar';
import { DefaultConfigurationPanel } from '@/components/configuration/default-configuration-panel';
import { JobQueuePanel } from '@/components/job-queue/job-queue-panel';
import { RealTimeLogViewerPanel } from '@/components/log-viewer/real-time-log-viewer-panel';
import { VideoFileBrowserDialog } from '@/components/file-dialogs/video-file-browser-dialog';
import { OutputFolderPickerDialog } from '@/components/file-dialogs/output-folder-picker-dialog';

function DashboardPageContent() {
  const { addNewVideoEnhancementJobsToQueue, handleJobStateUpdateFromSse } = useVideoEnhancementJobsContext();
  const { handleHardwareStatsUpdateFromSse } = useHardwareMonitoringContext();
  const { handleNewLogEntryFromSse } = useProcessingLogEntriesContext();

  const [enhancementConfiguration, setEnhancementConfiguration] = useState<DefaultEnhancementConfigurationState>(
    { ...DEFAULT_ENHANCEMENT_CONFIGURATION }
  );
  const [isFileBrowserDialogOpen, setIsFileBrowserDialogOpen] = useState(false);
  const [isFolderPickerDialogOpen, setIsFolderPickerDialogOpen] = useState(false);

  // Connect SSE to context handlers
  useServerSentEventsConnection({
    onVideoEnhancementJobStateUpdated: handleJobStateUpdateFromSse,
    onProcessingLogEntryEmitted: handleNewLogEntryFromSse,
    onHardwareResourceStatsUpdated: handleHardwareStatsUpdateFromSse,
  });

  const handleConfigurationFieldChange = useCallback(<K extends keyof DefaultEnhancementConfigurationState>(
    fieldName: K,
    fieldValue: DefaultEnhancementConfigurationState[K]
  ) => {
    setEnhancementConfiguration((previousConfig) => ({
      ...previousConfig,
      [fieldName]: fieldValue,
    }));
  }, []);

  const buildJobConfigurationFromCurrentState = useCallback(() => {
    const config = enhancementConfiguration;
    let targetWidth: number | null = null;
    let targetHeight: number | null = null;
    let targetFps: number | null = null;

    if (config.resolutionSelectionMode === 'multiplier') {
      targetWidth = Number(config.resolutionMultiplierValue);
    } else if (config.resolutionSelectionMode === 'preset') {
      const [w, h] = config.resolutionPresetValue.split('x').map(Number);
      targetWidth = w;
      targetHeight = h;
    } else if (config.resolutionSelectionMode === 'custom_dimensions') {
      targetWidth = config.customResolutionWidthPixels;
      targetHeight = config.customResolutionHeightPixels;
    }

    if (config.framerateSelectionMode === 'multiplier') {
      targetFps = config.framerateMultiplierValue;
    } else if (config.framerateSelectionMode === 'preset') {
      targetFps = config.frameratePresetValue;
    } else if (config.framerateSelectionMode === 'custom_framerate') {
      targetFps = config.customFramerateValue;
    }

    return {
      targetOutputWidthPixels: targetWidth,
      targetOutputHeightPixels: targetHeight,
      targetOutputFramesPerSecond: targetFps,
      resolutionSelectionMode: config.resolutionSelectionMode,
      framerateSelectionMode: config.framerateSelectionMode,
      selectedUpscalingModelName: config.selectedUpscalingModelName,
      videoSplitPartCount: config.videoSplitPartCount,
      outputDirectoryPath: config.outputDirectoryPath,
    };
  }, [enhancementConfiguration]);

  const handleFilesConfirmedFromBrowser = useCallback(async (selectedFilePaths: string[]) => {
    setIsFileBrowserDialogOpen(false);
    const jobConfiguration = buildJobConfigurationFromCurrentState();
    await addNewVideoEnhancementJobsToQueue(selectedFilePaths, jobConfiguration);
  }, [addNewVideoEnhancementJobsToQueue, buildJobConfigurationFromCurrentState]);

  const handleFolderConfirmedFromPicker = useCallback((folderPath: string) => {
    setIsFolderPickerDialogOpen(false);
    setEnhancementConfiguration((previousConfig) => ({
      ...previousConfig,
      outputDirectoryPath: folderPath,
    }));
  }, []);

  return (
    <div className="max-w-[1400px] mx-auto p-4">
      <ApplicationHeaderWithSystemStats />

      <TopActionBar
        onOpenFileBrowserDialog={() => setIsFileBrowserDialogOpen(true)}
      />

      <DefaultConfigurationPanel
        enhancementConfiguration={enhancementConfiguration}
        onConfigurationFieldChange={handleConfigurationFieldChange}
        onBrowseForOutputDirectory={() => setIsFolderPickerDialogOpen(true)}
      />

      <JobQueuePanel />

      <RealTimeLogViewerPanel />

      <VideoFileBrowserDialog
        isDialogOpen={isFileBrowserDialogOpen}
        onDialogClose={() => setIsFileBrowserDialogOpen(false)}
        onFilesConfirmed={handleFilesConfirmedFromBrowser}
      />

      <OutputFolderPickerDialog
        isDialogOpen={isFolderPickerDialogOpen}
        onDialogClose={() => setIsFolderPickerDialogOpen(false)}
        onFolderConfirmed={handleFolderConfirmedFromPicker}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <TooltipProvider>
      <VideoEnhancementJobsProvider>
        <HardwareMonitoringProvider>
          <ProcessingLogEntriesProvider>
            <DashboardPageContent />
          </ProcessingLogEntriesProvider>
        </HardwareMonitoringProvider>
      </VideoEnhancementJobsProvider>
    </TooltipProvider>
  );
}

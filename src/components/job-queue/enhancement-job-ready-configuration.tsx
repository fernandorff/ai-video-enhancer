'use client';

import { useState, useEffect } from 'react';
import type { VideoEnhancementJob, ResolutionSelectionMode, FramerateSelectionMode } from '@/types/video-enhancement-types';
import { Separator } from '@/components/ui/separator';
import { TargetResolutionSelector } from '@/components/configuration/target-resolution-selector';
import { TargetFramerateSelector } from '@/components/configuration/target-framerate-selector';
import { UpscalingModelSelector } from '@/components/configuration/upscaling-model-selector';
import { VideoSplitCountSelector } from '@/components/configuration/video-split-count-selector';
import { OutputDirectoryPathSelector } from '@/components/configuration/output-directory-path-selector';

interface EnhancementJobReadyConfigurationProps {
  enhancementJob: VideoEnhancementJob;
  onJobConfigurationChange: (jobId: number, configUpdate: object) => void;
  onBrowseForOutputDirectory: () => void;
}

function deriveResolutionMode(job: VideoEnhancementJob): ResolutionSelectionMode {
  if (job.resolutionSelectionMode) return job.resolutionSelectionMode;
  if (job.targetOutputWidthPixels && job.targetOutputHeightPixels) return 'preset';
  return 'keep_original';
}

function deriveFramerateMode(job: VideoEnhancementJob): FramerateSelectionMode {
  if (job.framerateSelectionMode) return job.framerateSelectionMode;
  if (job.targetOutputFramesPerSecond) return 'preset';
  return 'keep_original';
}

export function EnhancementJobReadyConfiguration({
  enhancementJob,
  onJobConfigurationChange,
  onBrowseForOutputDirectory,
}: EnhancementJobReadyConfigurationProps) {
  const [resolutionMode, setResolutionMode] = useState<ResolutionSelectionMode>(() => deriveResolutionMode(enhancementJob));
  const startsWithResolutionMultiplier = enhancementJob.resolutionSelectionMode === 'multiplier';
  const startsWithFramerateMultiplier = enhancementJob.framerateSelectionMode === 'multiplier';
  const [resolutionMultiplier, setResolutionMultiplier] = useState(
    startsWithResolutionMultiplier && enhancementJob.targetOutputWidthPixels ? String(enhancementJob.targetOutputWidthPixels) : '2'
  );
  const [resolutionPreset, setResolutionPreset] = useState(
    enhancementJob.targetOutputWidthPixels && enhancementJob.targetOutputHeightPixels
      ? `${enhancementJob.targetOutputWidthPixels}x${enhancementJob.targetOutputHeightPixels}`
      : '1920x1080'
  );
  const [customWidth, setCustomWidth] = useState((!startsWithResolutionMultiplier && enhancementJob.targetOutputWidthPixels) || 1920);
  const [customHeight, setCustomHeight] = useState((!startsWithResolutionMultiplier && enhancementJob.targetOutputHeightPixels) || 1080);

  const [framerateMode, setFramerateMode] = useState<FramerateSelectionMode>(() => deriveFramerateMode(enhancementJob));
  const [framerateMultiplier, setFramerateMultiplier] = useState(
    (startsWithFramerateMultiplier && enhancementJob.targetOutputFramesPerSecond) || 2
  );
  const [frameratePreset, setFrameratePreset] = useState((!startsWithFramerateMultiplier && enhancementJob.targetOutputFramesPerSecond) || 60);
  const [customFramerate, setCustomFramerate] = useState((!startsWithFramerateMultiplier && enhancementJob.targetOutputFramesPerSecond) || 60);

  const [selectedModel, setSelectedModel] = useState(enhancementJob.selectedUpscalingModelName || 'realesr-animevideov3');
  const [splitCount, setSplitCount] = useState(enhancementJob.videoSplitPartCount || 1);
  const [outputPath, setOutputPath] = useState(enhancementJob.outputVideoFilePath || '');

  useEffect(() => {
    setResolutionMode(deriveResolutionMode(enhancementJob));
    setFramerateMode(deriveFramerateMode(enhancementJob));
    setSelectedModel(enhancementJob.selectedUpscalingModelName || 'realesr-animevideov3');
    setSplitCount(enhancementJob.videoSplitPartCount || 1);
  }, [enhancementJob.enhancementJobId]);

  const emitConfigurationChange = (overrides: Record<string, unknown> = {}) => {
    const currentResMode = (overrides.resolutionSelectionMode as ResolutionSelectionMode | undefined) ?? resolutionMode;
    const currentFpsMode = (overrides.framerateSelectionMode as FramerateSelectionMode | undefined) ?? framerateMode;

    const configData: Record<string, unknown> = {
      resolutionSelectionMode: currentResMode,
      framerateSelectionMode: currentFpsMode,
      selectedUpscalingModelName: (overrides.selectedUpscalingModelName as string) ?? selectedModel,
      videoSplitPartCount: (overrides.videoSplitPartCount as number) ?? splitCount,
      outputVideoFilePath: (overrides.outputVideoFilePath as string) ?? outputPath,
    };

    if (currentResMode === 'multiplier') {
      configData.targetOutputWidthPixels = Number((overrides.resolutionMultiplierValue as string) ?? resolutionMultiplier);
      configData.targetOutputHeightPixels = null;
    } else if (currentResMode === 'preset') {
      const presetValue = (overrides.resolutionPresetValue as string) ?? resolutionPreset;
      const [w, h] = presetValue.split('x').map(Number);
      configData.targetOutputWidthPixels = w;
      configData.targetOutputHeightPixels = h;
    } else if (currentResMode === 'custom_dimensions') {
      configData.targetOutputWidthPixels = (overrides.customResolutionWidthPixels as number) ?? customWidth;
      configData.targetOutputHeightPixels = (overrides.customResolutionHeightPixels as number) ?? customHeight;
    } else {
      configData.targetOutputWidthPixels = null;
      configData.targetOutputHeightPixels = null;
    }

    if (currentFpsMode === 'multiplier') {
      configData.targetOutputFramesPerSecond = Number((overrides.framerateMultiplierValue as number) ?? framerateMultiplier);
    } else if (currentFpsMode === 'preset') {
      configData.targetOutputFramesPerSecond = Number((overrides.frameratePresetValue as number) ?? frameratePreset);
    } else if (currentFpsMode === 'custom_framerate') {
      configData.targetOutputFramesPerSecond = Number((overrides.customFramerateValue as number) ?? customFramerate);
    } else {
      configData.targetOutputFramesPerSecond = null;
    }

    onJobConfigurationChange(enhancementJob.enhancementJobId, configData);
  };

  return (
    <div className="bg-muted/30 rounded-lg px-2 py-1.5 space-y-1.5">
      <OutputDirectoryPathSelector
        outputDirectoryPath={outputPath}
        onOutputDirectoryPathChange={(value) => {
          setOutputPath(value);
          emitConfigurationChange({ outputVideoFilePath: value });
        }}
        onBrowseForOutputDirectory={onBrowseForOutputDirectory}
      />

      <div className="flex items-center gap-2 flex-wrap">
        <TargetResolutionSelector
          resolutionSelectionMode={resolutionMode}
          resolutionMultiplierValue={resolutionMultiplier}
          resolutionPresetValue={resolutionPreset}
          customResolutionWidthPixels={customWidth}
          customResolutionHeightPixels={customHeight}
          onResolutionSelectionModeChange={(value) => {
            setResolutionMode(value);
            emitConfigurationChange({ resolutionSelectionMode: value });
          }}
          onResolutionMultiplierValueChange={(value) => {
            setResolutionMultiplier(value);
            emitConfigurationChange({ resolutionMultiplierValue: value });
          }}
          onResolutionPresetValueChange={(value) => {
            setResolutionPreset(value);
            emitConfigurationChange({ resolutionPresetValue: value });
          }}
          onCustomResolutionWidthChange={(value) => {
            setCustomWidth(value);
            emitConfigurationChange({ customResolutionWidthPixels: value });
          }}
          onCustomResolutionHeightChange={(value) => {
            setCustomHeight(value);
            emitConfigurationChange({ customResolutionHeightPixels: value });
          }}
        />

        <Separator orientation="vertical" className="h-4" />

        <TargetFramerateSelector
          framerateSelectionMode={framerateMode}
          framerateMultiplierValue={framerateMultiplier}
          frameratePresetValue={frameratePreset}
          customFramerateValue={customFramerate}
          onFramerateSelectionModeChange={(value) => {
            setFramerateMode(value);
            emitConfigurationChange({ framerateSelectionMode: value });
          }}
          onFramerateMultiplierValueChange={(value) => {
            setFramerateMultiplier(value);
            emitConfigurationChange({ framerateMultiplierValue: value });
          }}
          onFrameratePresetValueChange={(value) => {
            setFrameratePreset(value);
            emitConfigurationChange({ frameratePresetValue: value });
          }}
          onCustomFramerateValueChange={(value) => {
            setCustomFramerate(value);
            emitConfigurationChange({ customFramerateValue: value });
          }}
        />

        <Separator orientation="vertical" className="h-4" />

        <UpscalingModelSelector
          selectedUpscalingModelName={selectedModel}
          onUpscalingModelNameChange={(value) => {
            setSelectedModel(value);
            emitConfigurationChange({ selectedUpscalingModelName: value });
          }}
        />

        <Separator orientation="vertical" className="h-4" />

        <VideoSplitCountSelector
          videoSplitPartCount={splitCount}
          onVideoSplitPartCountChange={(value) => {
            setSplitCount(value);
            emitConfigurationChange({ videoSplitPartCount: value });
          }}
        />
      </div>
    </div>
  );
}

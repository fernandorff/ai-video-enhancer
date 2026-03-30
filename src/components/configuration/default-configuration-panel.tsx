'use client';

import type { DefaultEnhancementConfigurationState, ResolutionSelectionMode, FramerateSelectionMode } from '@/types/video-enhancement-types';
import { Separator } from '@/components/ui/separator';
import { TargetResolutionSelector } from '@/components/configuration/target-resolution-selector';
import { TargetFramerateSelector } from '@/components/configuration/target-framerate-selector';
import { UpscalingModelSelector } from '@/components/configuration/upscaling-model-selector';
import { VideoSplitCountSelector } from '@/components/configuration/video-split-count-selector';
import { OutputDirectoryPathSelector } from '@/components/configuration/output-directory-path-selector';

interface DefaultConfigurationPanelProps {
  enhancementConfiguration: DefaultEnhancementConfigurationState;
  onConfigurationFieldChange: <K extends keyof DefaultEnhancementConfigurationState>(
    fieldName: K,
    fieldValue: DefaultEnhancementConfigurationState[K]
  ) => void;
  onBrowseForOutputDirectory: () => void;
}

export function DefaultConfigurationPanel({
  enhancementConfiguration,
  onConfigurationFieldChange,
  onBrowseForOutputDirectory,
}: DefaultConfigurationPanelProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-3 mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="text-primary font-semibold text-sm whitespace-nowrap">
        Configuracoes Padrao
      </span>

      <Separator orientation="vertical" className="h-6" />

      <TargetResolutionSelector
        resolutionSelectionMode={enhancementConfiguration.resolutionSelectionMode}
        resolutionMultiplierValue={enhancementConfiguration.resolutionMultiplierValue}
        resolutionPresetValue={enhancementConfiguration.resolutionPresetValue}
        customResolutionWidthPixels={enhancementConfiguration.customResolutionWidthPixels}
        customResolutionHeightPixels={enhancementConfiguration.customResolutionHeightPixels}
        onResolutionSelectionModeChange={(value) => onConfigurationFieldChange('resolutionSelectionMode', value as ResolutionSelectionMode)}
        onResolutionMultiplierValueChange={(value) => onConfigurationFieldChange('resolutionMultiplierValue', value)}
        onResolutionPresetValueChange={(value) => onConfigurationFieldChange('resolutionPresetValue', value)}
        onCustomResolutionWidthChange={(value) => onConfigurationFieldChange('customResolutionWidthPixels', value)}
        onCustomResolutionHeightChange={(value) => onConfigurationFieldChange('customResolutionHeightPixels', value)}
      />

      <Separator orientation="vertical" className="h-6" />

      <TargetFramerateSelector
        framerateSelectionMode={enhancementConfiguration.framerateSelectionMode}
        framerateMultiplierValue={enhancementConfiguration.framerateMultiplierValue}
        frameratePresetValue={enhancementConfiguration.frameratePresetValue}
        customFramerateValue={enhancementConfiguration.customFramerateValue}
        onFramerateSelectionModeChange={(value) => onConfigurationFieldChange('framerateSelectionMode', value as FramerateSelectionMode)}
        onFramerateMultiplierValueChange={(value) => onConfigurationFieldChange('framerateMultiplierValue', value)}
        onFrameratePresetValueChange={(value) => onConfigurationFieldChange('frameratePresetValue', value)}
        onCustomFramerateValueChange={(value) => onConfigurationFieldChange('customFramerateValue', value)}
      />

      <Separator orientation="vertical" className="h-6" />

      <UpscalingModelSelector
        selectedUpscalingModelName={enhancementConfiguration.selectedUpscalingModelName}
        onUpscalingModelNameChange={(value) => onConfigurationFieldChange('selectedUpscalingModelName', value)}
      />

      <Separator orientation="vertical" className="h-6" />

      <VideoSplitCountSelector
        videoSplitPartCount={enhancementConfiguration.videoSplitPartCount}
        onVideoSplitPartCountChange={(value) => onConfigurationFieldChange('videoSplitPartCount', value)}
      />

      <Separator orientation="vertical" className="h-6" />

      <OutputDirectoryPathSelector
        outputDirectoryPath={enhancementConfiguration.outputDirectoryPath}
        onOutputDirectoryPathChange={(value) => onConfigurationFieldChange('outputDirectoryPath', value)}
        onBrowseForOutputDirectory={onBrowseForOutputDirectory}
      />
    </div>
  );
}

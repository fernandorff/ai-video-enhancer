'use client';

import type { FramerateSelectionMode } from '@/types/video-enhancement-types';
import {
  FRAMERATE_SELECTION_MODE_OPTIONS,
  FRAMERATE_MULTIPLIER_OPTIONS,
  FRAMERATE_PRESET_OPTIONS,
} from '@/lib/enhancement-configuration-constants';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface TargetFramerateSelectorProps {
  framerateSelectionMode: FramerateSelectionMode;
  framerateMultiplierValue: number;
  frameratePresetValue: number;
  customFramerateValue: number;
  onFramerateSelectionModeChange: (mode: FramerateSelectionMode) => void;
  onFramerateMultiplierValueChange: (value: number) => void;
  onFrameratePresetValueChange: (value: number) => void;
  onCustomFramerateValueChange: (value: number) => void;
}

export function TargetFramerateSelector({
  framerateSelectionMode,
  framerateMultiplierValue,
  frameratePresetValue,
  customFramerateValue,
  onFramerateSelectionModeChange,
  onFramerateMultiplierValueChange,
  onFrameratePresetValueChange,
  onCustomFramerateValueChange,
}: TargetFramerateSelectorProps) {
  return (
    <div className="flex items-center gap-1.5">
      <Tooltip>
        <TooltipTrigger>
          <span className="text-xs text-muted-foreground whitespace-nowrap cursor-help">FPS:</span>
        </TooltipTrigger>
        <TooltipContent>
          FPS de saida. Keep mantem o original, Mult multiplica (ex: 2x = 24fps vira 48fps), Preset define um valor fixo, Custom permite valor livre.
        </TooltipContent>
      </Tooltip>

      <Select
        value={framerateSelectionMode}
        onValueChange={(value) => { if (value) onFramerateSelectionModeChange(value as FramerateSelectionMode); }}
      >
        <SelectTrigger size="sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {FRAMERATE_SELECTION_MODE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {framerateSelectionMode === 'multiplier' && (
        <Select
          value={String(framerateMultiplierValue)}
          onValueChange={(value) => { if (value) onFramerateMultiplierValueChange(Number(value)); }}
        >
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FRAMERATE_MULTIPLIER_OPTIONS.map((option) => (
              <SelectItem key={option.multiplierValue} value={String(option.multiplierValue)}>
                {option.multiplierDisplayLabel}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {framerateSelectionMode === 'preset' && (
        <Select
          value={String(frameratePresetValue)}
          onValueChange={(value) => { if (value) onFrameratePresetValueChange(Number(value)); }}
        >
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FRAMERATE_PRESET_OPTIONS.map((option) => (
              <SelectItem key={option.presetFramesPerSecond} value={String(option.presetFramesPerSecond)}>
                {option.presetDisplayLabel} fps
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {framerateSelectionMode === 'custom_framerate' && (
        <input
          type="number"
          value={customFramerateValue}
          onChange={(e) => onCustomFramerateValueChange(Number(e.target.value))}
          placeholder="FPS"
          className="w-16 h-7 rounded-md border border-input bg-transparent px-1.5 text-xs outline-none focus:border-ring focus:ring-1 focus:ring-ring/50"
        />
      )}
    </div>
  );
}

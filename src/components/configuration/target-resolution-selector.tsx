'use client';

import type { ResolutionSelectionMode } from '@/types/video-enhancement-types';
import {
  RESOLUTION_SELECTION_MODE_OPTIONS,
  RESOLUTION_MULTIPLIER_OPTIONS,
  RESOLUTION_PRESET_OPTIONS,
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

interface TargetResolutionSelectorProps {
  resolutionSelectionMode: ResolutionSelectionMode;
  resolutionMultiplierValue: string;
  resolutionPresetValue: string;
  customResolutionWidthPixels: number;
  customResolutionHeightPixels: number;
  onResolutionSelectionModeChange: (mode: ResolutionSelectionMode) => void;
  onResolutionMultiplierValueChange: (value: string) => void;
  onResolutionPresetValueChange: (value: string) => void;
  onCustomResolutionWidthChange: (value: number) => void;
  onCustomResolutionHeightChange: (value: number) => void;
}

export function TargetResolutionSelector({
  resolutionSelectionMode,
  resolutionMultiplierValue,
  resolutionPresetValue,
  customResolutionWidthPixels,
  customResolutionHeightPixels,
  onResolutionSelectionModeChange,
  onResolutionMultiplierValueChange,
  onResolutionPresetValueChange,
  onCustomResolutionWidthChange,
  onCustomResolutionHeightChange,
}: TargetResolutionSelectorProps) {
  return (
    <div className="flex items-center gap-1.5">
      <Tooltip>
        <TooltipTrigger>
          <span className="text-xs text-muted-foreground whitespace-nowrap cursor-help">Res:</span>
        </TooltipTrigger>
        <TooltipContent>
          Resolucao de saida. Keep mantem a original, Mult multiplica, Preset define um tamanho fixo, Custom permite valores livres.
        </TooltipContent>
      </Tooltip>

      <Select
        value={resolutionSelectionMode}
        onValueChange={(value) => { if (value) onResolutionSelectionModeChange(value as ResolutionSelectionMode); }}
      >
        <SelectTrigger size="sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {RESOLUTION_SELECTION_MODE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {resolutionSelectionMode === 'multiplier' && (
        <Select
          value={resolutionMultiplierValue}
          onValueChange={(value) => { if (value) onResolutionMultiplierValueChange(value); }}
        >
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RESOLUTION_MULTIPLIER_OPTIONS.map((option) => (
              <SelectItem key={option.multiplierValue} value={String(option.multiplierValue)}>
                {option.multiplierDisplayLabel}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {resolutionSelectionMode === 'preset' && (
        <Select
          value={resolutionPresetValue}
          onValueChange={(value) => { if (value) onResolutionPresetValueChange(value); }}
        >
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RESOLUTION_PRESET_OPTIONS.map((option) => (
              <SelectItem key={option.presetValue} value={option.presetValue}>
                {option.presetDisplayLabel}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {resolutionSelectionMode === 'custom_dimensions' && (
        <div className="flex items-center gap-1">
          <input
            type="number"
            value={customResolutionWidthPixels}
            onChange={(e) => onCustomResolutionWidthChange(Number(e.target.value))}
            placeholder="W"
            className="w-16 h-7 rounded-md border border-input bg-transparent px-1.5 text-xs outline-none focus:border-ring focus:ring-1 focus:ring-ring/50"
          />
          <span className="text-xs text-muted-foreground">x</span>
          <input
            type="number"
            value={customResolutionHeightPixels}
            onChange={(e) => onCustomResolutionHeightChange(Number(e.target.value))}
            placeholder="H"
            className="w-16 h-7 rounded-md border border-input bg-transparent px-1.5 text-xs outline-none focus:border-ring focus:ring-1 focus:ring-ring/50"
          />
        </div>
      )}
    </div>
  );
}

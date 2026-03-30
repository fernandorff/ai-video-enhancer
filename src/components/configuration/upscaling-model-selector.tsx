'use client';

import { UPSCALING_MODEL_CONFIGURATIONS } from '@/lib/enhancement-configuration-constants';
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

interface UpscalingModelSelectorProps {
  selectedUpscalingModelName: string;
  onUpscalingModelNameChange: (modelName: string) => void;
}

export function UpscalingModelSelector({
  selectedUpscalingModelName,
  onUpscalingModelNameChange,
}: UpscalingModelSelectorProps) {
  return (
    <div className="flex items-center gap-1.5">
      <Tooltip>
        <TooltipTrigger>
          <span className="text-xs text-muted-foreground whitespace-nowrap cursor-help">Modelo:</span>
        </TooltipTrigger>
        <TooltipContent>
          Modelo de upscale. AnimeVideo V3 e melhor para anime. RealESRGAN Plus e melhor para live-action e conteudo real.
        </TooltipContent>
      </Tooltip>

      <Select
        value={selectedUpscalingModelName}
        onValueChange={(value) => { if (value) onUpscalingModelNameChange(value); }}
      >
        <SelectTrigger size="sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {UPSCALING_MODEL_CONFIGURATIONS.map((modelConfig) => (
            <SelectItem
              key={modelConfig.modelIdentifierValue}
              value={modelConfig.modelIdentifierValue}
            >
              {modelConfig.modelDisplayName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

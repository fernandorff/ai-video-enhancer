'use client';

import { VIDEO_SPLIT_COUNT_OPTIONS } from '@/lib/enhancement-configuration-constants';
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

interface VideoSplitCountSelectorProps {
  videoSplitPartCount: number;
  onVideoSplitPartCountChange: (count: number) => void;
}

export function VideoSplitCountSelector({
  videoSplitPartCount,
  onVideoSplitPartCountChange,
}: VideoSplitCountSelectorProps) {
  return (
    <div className="flex items-center gap-1.5">
      <Tooltip>
        <TooltipTrigger>
          <span className="text-xs text-muted-foreground whitespace-nowrap cursor-help">Partes:</span>
        </TooltipTrigger>
        <TooltipContent>
          Divide o video em N partes para processamento paralelo. Mais partes = mais rapido, mas usa mais VRAM e disco.
        </TooltipContent>
      </Tooltip>

      <Select
        value={String(videoSplitPartCount)}
        onValueChange={(value) => { if (value) onVideoSplitPartCountChange(Number(value)); }}
      >
        <SelectTrigger size="sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {VIDEO_SPLIT_COUNT_OPTIONS.map((option) => (
            <SelectItem key={option.splitCountValue} value={String(option.splitCountValue)}>
              {option.splitCountDisplayLabel}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

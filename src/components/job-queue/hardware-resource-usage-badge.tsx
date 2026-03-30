'use client';

import type { GpuActiveProcessInfo } from '@/types/video-enhancement-types';
import { formatGpuProcessResourceUsageDisplay } from '@/lib/display-formatting-utilities';

interface HardwareResourceUsageBadgeProps {
  activeProcessId: number | null;
  activeGpuProcesses: Record<string, GpuActiveProcessInfo> | undefined;
}

export function HardwareResourceUsageBadge({
  activeProcessId,
  activeGpuProcesses,
}: HardwareResourceUsageBadgeProps) {
  if (!activeGpuProcesses || !activeProcessId || !activeGpuProcesses[String(activeProcessId)]) {
    return null;
  }

  const processInfo = activeGpuProcesses[String(activeProcessId)];
  const displayText = formatGpuProcessResourceUsageDisplay(processInfo);

  return (
    <div className="text-[11px] text-muted-foreground font-mono px-2 py-0.5 bg-primary/5 rounded mt-1">
      {displayText}
    </div>
  );
}

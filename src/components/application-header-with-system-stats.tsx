'use client';

import { useHardwareMonitoringContext } from '@/context/hardware-monitoring-context';

export function ApplicationHeaderWithSystemStats() {
  const { currentHardwareStats } = useHardwareMonitoringContext();

  const gpuTemperature = currentHardwareStats?.gpuTemperatureCelsius
    ? Number(currentHardwareStats.gpuTemperatureCelsius)
    : 0;
  const temperatureIndicatorColor =
    gpuTemperature > 80 ? 'bg-red-500' : gpuTemperature > 60 ? 'bg-yellow-500' : 'bg-green-500';

  return (
    <header className="bg-gradient-to-r from-card to-muted border-b border-border px-4 py-3 mb-4 rounded-xl flex items-center justify-between">
      <div className="flex items-center gap-3">
        <h1 className="text-primary text-xl font-bold">Video Upscaler</h1>
      </div>
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        {currentHardwareStats && (
          <>
            <div className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${temperatureIndicatorColor}`} />
              <span>GPU {currentHardwareStats.gpuUtilizationPercent ?? '0'}%</span>
            </div>
            <span>
              VRAM {currentHardwareStats.gpuMemoryUsedDisplay ?? '- MB'}
              {currentHardwareStats.gpuMemoryTotalDisplay ? ` / ${currentHardwareStats.gpuMemoryTotalDisplay}` : ''}
            </span>
            <span>GPU {gpuTemperature}&#176;C</span>
            <span>CPU {currentHardwareStats.cpuUtilizationPercent ?? '0'}%</span>
            <span>
              RAM {currentHardwareStats.systemRamUsedDisplay ?? '- GB'}
              {currentHardwareStats.systemRamTotalDisplay ? ` / ${currentHardwareStats.systemRamTotalDisplay}` : ''}
            </span>
          </>
        )}
        {!currentHardwareStats && (
          <span>Aguardando dados de hardware...</span>
        )}
      </div>
    </header>
  );
}

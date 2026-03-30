import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';
import type { HardwareResourceStats, GpuActiveProcessInfo } from '@/types/video-enhancement-types';

const execFileAsync = promisify(execFile);

let previousCpuIdleTime = 0;
let previousCpuTotalTime = 0;

export async function queryCurrentHardwareResourceStats(): Promise<HardwareResourceStats> {
  const [gpuInfoResult, gpuProcessesResult] = await Promise.all([
    queryNvidiaSmiForGpuOverviewStats(),
    queryNvidiaSmiForActiveProcessStats(),
  ]);

  const cpuUtilizationResult = calculateCurrentCpuUtilizationPercent();
  const systemMemoryStats = getSystemMemoryUsageStats();

  return {
    gpuDeviceName: gpuInfoResult?.gpuDeviceName ?? 'N/A',
    gpuUtilizationPercent: gpuInfoResult?.gpuUtilizationPercent ?? '-',
    gpuMemoryUsedDisplay: gpuInfoResult?.gpuMemoryUsedDisplay ?? '-',
    gpuMemoryTotalDisplay: gpuInfoResult?.gpuMemoryTotalDisplay ?? '-',
    gpuTemperatureCelsius: gpuInfoResult?.gpuTemperatureCelsius ?? '-',
    gpuPowerDrawWatts: gpuInfoResult?.gpuPowerDrawWatts ?? '-',
    cpuUtilizationPercent: cpuUtilizationResult,
    systemRamUsedDisplay: systemMemoryStats.systemRamUsedDisplay,
    systemRamTotalDisplay: systemMemoryStats.systemRamTotalDisplay,
    systemRamUtilizationPercent: systemMemoryStats.systemRamUtilizationPercent,
    activeGpuProcesses: gpuProcessesResult,
  };
}

interface NvidiaSmiGpuOverview {
  gpuDeviceName: string;
  gpuUtilizationPercent: string;
  gpuMemoryUsedDisplay: string;
  gpuMemoryTotalDisplay: string;
  gpuTemperatureCelsius: string;
  gpuPowerDrawWatts: string;
}

async function queryNvidiaSmiForGpuOverviewStats(): Promise<NvidiaSmiGpuOverview | null> {
  try {
    const nvidiaSmiArgs = [
      '--query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw',
      '--format=csv,noheader',
    ];
    const { stdout: nvidiaSmiOutput } = await execFileAsync('nvidia-smi', nvidiaSmiArgs, { timeout: 10_000 });
    const parsedFields = nvidiaSmiOutput.trim().split(',').map((field) => field.trim());

    if (parsedFields.length >= 6) {
      return {
        gpuDeviceName: parsedFields[0],
        gpuUtilizationPercent: parsedFields[1],
        gpuMemoryUsedDisplay: parsedFields[2],
        gpuMemoryTotalDisplay: parsedFields[3],
        gpuTemperatureCelsius: parsedFields[4],
        gpuPowerDrawWatts: parsedFields[5],
      };
    }
  } catch {
    // nvidia-smi not available or failed
  }
  return null;
}

async function queryNvidiaSmiForActiveProcessStats(): Promise<Record<string, GpuActiveProcessInfo>> {
  const activeProcesses: Record<string, GpuActiveProcessInfo> = {};
  try {
    const { stdout: pmonOutput } = await execFileAsync('nvidia-smi', ['pmon', '-c', '1'], { timeout: 10_000 });

    for (const outputLine of pmonOutput.split('\n')) {
      if (outputLine.startsWith('#') || !outputLine.trim()) continue;
      const lineFields = outputLine.trim().split(/\s+/);
      if (lineFields.length >= 7 && lineFields[lineFields.length - 1] === 'video2x.exe') {
        const processId = lineFields[1];
        activeProcesses[processId] = {
          gpuSmUtilization: lineFields[3] + '%',
          gpuMemoryUtilization: lineFields[4] + '%',
          gpuEncoderUtilization: lineFields[5] + '%',
          cpuUtilizationPercent: '-%',
          ramUsedMegabytesDisplay: '- MB',
        };
      }
    }
  } catch {
    // nvidia-smi pmon not available
  }
  return activeProcesses;
}

function calculateCurrentCpuUtilizationPercent(): string {
  const cpuCores = os.cpus();
  let totalIdleTime = 0;
  let totalTime = 0;

  for (const core of cpuCores) {
    totalIdleTime += core.times.idle;
    totalTime += core.times.user + core.times.nice + core.times.sys + core.times.irq + core.times.idle;
  }

  const idleDelta = totalIdleTime - previousCpuIdleTime;
  const totalDelta = totalTime - previousCpuTotalTime;

  previousCpuIdleTime = totalIdleTime;
  previousCpuTotalTime = totalTime;

  if (totalDelta === 0) return '0%';
  const utilizationPercent = Math.round(((totalDelta - idleDelta) / totalDelta) * 100);
  return `${utilizationPercent}%`;
}

function getSystemMemoryUsageStats(): {
  systemRamUsedDisplay: string;
  systemRamTotalDisplay: string;
  systemRamUtilizationPercent: string;
} {
  const totalMemoryBytes = os.totalmem();
  const freeMemoryBytes = os.freemem();
  const usedMemoryBytes = totalMemoryBytes - freeMemoryBytes;

  const usedGigabytes = (usedMemoryBytes / (1024 * 1024 * 1024)).toFixed(1);
  const totalGigabytes = (totalMemoryBytes / (1024 * 1024 * 1024)).toFixed(1);
  const utilizationPercent = Math.round((usedMemoryBytes / totalMemoryBytes) * 100);

  return {
    systemRamUsedDisplay: `${usedGigabytes} GB`,
    systemRamTotalDisplay: `${totalGigabytes} GB`,
    systemRamUtilizationPercent: `${utilizationPercent}%`,
  };
}

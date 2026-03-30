import { NextResponse } from 'next/server';
import { queryCurrentHardwareResourceStats } from '@/lib/gpu-hardware-stats-monitor';

export async function GET() {
  const hardwareStats = await queryCurrentHardwareResourceStats();
  return NextResponse.json(hardwareStats);
}

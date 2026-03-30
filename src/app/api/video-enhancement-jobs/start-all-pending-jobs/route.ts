import { NextResponse } from 'next/server';
import { getVideoEnhancementJobQueue } from '@/lib/application-state-persistence-manager';
import { startVideoEnhancementJobProcessing } from '@/lib/video-enhancement-processor';

export async function POST() {
  const jobQueue = getVideoEnhancementJobQueue();
  const readyJobs = jobQueue.filter(
    (j) => j.enhancementJobStatus === 'ready_for_processing' && !j.isChildSplitPart
  );
  for (const job of readyJobs) {
    startVideoEnhancementJobProcessing(job);
  }
  return NextResponse.json({ message: 'Todos iniciados' });
}

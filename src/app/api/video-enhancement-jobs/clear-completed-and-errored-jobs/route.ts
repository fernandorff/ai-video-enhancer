import { NextResponse } from 'next/server';
import {
  getVideoEnhancementJobQueue,
  removeVideoEnhancementJobsFromQueue,
  throttledAutoSaveApplicationState,
} from '@/lib/application-state-persistence-manager';

export async function POST() {
  const jobQueue = getVideoEnhancementJobQueue();
  const clearableStatuses = new Set(['completed_successfully', 'failed_with_error', 'cancelled_by_user']);

  const parentIdsToClear = new Set(
    jobQueue
      .filter((j) => clearableStatuses.has(j.enhancementJobStatus) && !j.isChildSplitPart)
      .map((j) => j.enhancementJobId)
  );

  const allIdsToClear = new Set(parentIdsToClear);
  for (const job of jobQueue) {
    if (job.parentJobId && parentIdsToClear.has(job.parentJobId)) {
      allIdsToClear.add(job.enhancementJobId);
    }
  }

  removeVideoEnhancementJobsFromQueue(allIdsToClear);
  throttledAutoSaveApplicationState();
  return NextResponse.json({ message: 'Limpo' });
}

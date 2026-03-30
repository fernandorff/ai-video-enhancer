import { NextRequest, NextResponse } from 'next/server';
import {
  findVideoEnhancementJobById,
  getVideoEnhancementJobQueue,
  removeVideoEnhancementJobsFromQueue,
  throttledAutoSaveApplicationState,
} from '@/lib/application-state-persistence-manager';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId: jobIdParam } = await params;
  const jobId = parseInt(jobIdParam, 10);
  const job = findVideoEnhancementJobById(jobId);

  if (!job) return NextResponse.json({ error: 'Nao encontrado' }, { status: 404 });

  const removableStatuses = new Set(['ready_for_processing', 'completed_successfully', 'failed_with_error', 'cancelled_by_user']);
  if (!removableStatuses.has(job.enhancementJobStatus)) {
    return NextResponse.json({ error: 'Nao removivel' }, { status: 404 });
  }

  const idsToRemove = new Set([jobId]);
  // Also remove children if parent
  const jobQueue = getVideoEnhancementJobQueue();
  for (const j of jobQueue) {
    if (j.parentJobId === jobId) idsToRemove.add(j.enhancementJobId);
  }

  removeVideoEnhancementJobsFromQueue(idsToRemove);
  throttledAutoSaveApplicationState();
  return NextResponse.json({ message: 'Removido' });
}

import { NextRequest, NextResponse } from 'next/server';
import {
  getVideoEnhancementJobQueue,
  swapJobQueuePositions,
} from '@/lib/application-state-persistence-manager';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId: jobIdParam } = await params;
  const jobId = parseInt(jobIdParam, 10);
  const body = await request.json();
  const direction: string = body.direction ?? 'up';

  const jobQueue = getVideoEnhancementJobQueue();
  const visibleJobs = jobQueue.filter((j) => !j.isChildSplitPart);

  for (let i = 0; i < visibleJobs.length; i++) {
    if (visibleJobs[i].enhancementJobId === jobId) {
      if (direction === 'up' && i > 0) {
        swapJobQueuePositions(visibleJobs[i].enhancementJobId, visibleJobs[i - 1].enhancementJobId);
        return NextResponse.json({ message: 'Movido' });
      }
      if (direction === 'down' && i < visibleJobs.length - 1) {
        swapJobQueuePositions(visibleJobs[i].enhancementJobId, visibleJobs[i + 1].enhancementJobId);
        return NextResponse.json({ message: 'Movido' });
      }
    }
  }
  return NextResponse.json({ error: 'Nao encontrado' }, { status: 404 });
}

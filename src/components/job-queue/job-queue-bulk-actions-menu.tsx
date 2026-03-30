'use client';

import { Play, Pause, RotateCcw, Ban, Trash2, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useVideoEnhancementJobsContext } from '@/context/video-enhancement-jobs-context';

export function JobQueueBulkActionsMenu() {
  const {
    startAllPendingJobsProcessing,
    clearCompletedAndErroredJobs,
  } = useVideoEnhancementJobsContext();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="xs" />}>
        <MoreVertical className="size-3 mr-1" />
        Opcoes
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => startAllPendingJobsProcessing()}>
          <Play className="size-3.5" />
          Iniciar Todos
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => clearCompletedAndErroredJobs()}>
          <Trash2 className="size-3.5" />
          Limpar Concluidos
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

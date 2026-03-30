'use client';

import { FilePlus, Play, Trash2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useVideoEnhancementJobsContext } from '@/context/video-enhancement-jobs-context';

interface TopActionBarProps {
  onOpenFileBrowserDialog: () => void;
}

export function TopActionBar({ onOpenFileBrowserDialog }: TopActionBarProps) {
  const {
    reloadVideoEnhancementJobsFromServer,
    startAllPendingJobsProcessing,
    clearCompletedAndErroredJobs,
  } = useVideoEnhancementJobsContext();

  return (
    <div className="flex items-center gap-2 mb-4">
      <Button onClick={onOpenFileBrowserDialog}>
        <FilePlus className="size-4 mr-1.5" />
        Selecionar Arquivos
      </Button>
      <Button variant="outline" onClick={() => startAllPendingJobsProcessing()}>
        <Play className="size-4 mr-1.5" />
        Iniciar Todos
      </Button>
      <Button variant="outline" onClick={() => clearCompletedAndErroredJobs()}>
        <Trash2 className="size-4 mr-1.5" />
        Limpar Concluidos
      </Button>
      <Button variant="outline" onClick={() => reloadVideoEnhancementJobsFromServer()}>
        <RefreshCw className="size-4 mr-1.5" />
        Atualizar
      </Button>
    </div>
  );
}

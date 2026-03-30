'use client';

import { FolderOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface OutputDirectoryPathSelectorProps {
  outputDirectoryPath: string;
  onOutputDirectoryPathChange: (path: string) => void;
  onBrowseForOutputDirectory: () => void;
}

export function OutputDirectoryPathSelector({
  outputDirectoryPath,
  onOutputDirectoryPathChange,
  onBrowseForOutputDirectory,
}: OutputDirectoryPathSelectorProps) {
  return (
    <div className="flex items-center gap-1.5">
      <Tooltip>
        <TooltipTrigger>
          <span className="text-xs text-muted-foreground whitespace-nowrap cursor-help">Output:</span>
        </TooltipTrigger>
        <TooltipContent>
          Pasta de destino dos arquivos processados. Se vazio, salva no mesmo diretorio do arquivo original.
        </TooltipContent>
      </Tooltip>

      <div className="flex items-center gap-1">
        <input
          type="text"
          value={outputDirectoryPath}
          onChange={(e) => onOutputDirectoryPathChange(e.target.value)}
          placeholder="Mesmo diretorio do original"
          className="w-44 h-7 rounded-md border border-input bg-transparent px-1.5 text-xs outline-none focus:border-ring focus:ring-1 focus:ring-ring/50"
        />
        <Button
          variant="outline"
          size="icon-sm"
          onClick={onBrowseForOutputDirectory}
          title="Selecionar pasta"
        >
          <FolderOpen className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}

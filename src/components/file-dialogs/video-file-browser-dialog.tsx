'use client';

import { useCallback, useEffect, useState } from 'react';
import type { FileSystemDirectoryEntry, SystemDriveInfo } from '@/types/video-enhancement-types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Folder, Film, CheckSquare } from 'lucide-react';

interface VideoFileBrowserDialogProps {
  isDialogOpen: boolean;
  onDialogClose: () => void;
  onFilesConfirmed: (selectedFilePaths: string[]) => void;
}

export function VideoFileBrowserDialog({
  isDialogOpen,
  onDialogClose,
  onFilesConfirmed,
}: VideoFileBrowserDialogProps) {
  const [availableDrives, setAvailableDrives] = useState<SystemDriveInfo[]>([]);
  const [currentDirectoryPath, setCurrentDirectoryPath] = useState('');
  const [parentDirectoryPath, setParentDirectoryPath] = useState('');
  const [directoryEntries, setDirectoryEntries] = useState<FileSystemDirectoryEntry[]>([]);
  const [selectedVideoFilePaths, setSelectedVideoFilePaths] = useState<string[]>([]);

  const loadAvailableDrives = useCallback(async () => {
    try {
      const response = await fetch('/api/filesystem-drives');
      const data = await response.json();
      const drivesList = Array.isArray(data) ? data : data.drives || [];
      setAvailableDrives(drivesList);
    } catch {
      /* ignore */
    }
  }, []);

  const browseToDirectory = useCallback(async (directoryPath: string) => {
    try {
      const response = await fetch(`/api/filesystem-browse?directoryPath=${encodeURIComponent(directoryPath)}`);
      const data = await response.json();
      setCurrentDirectoryPath(data.currentDirectoryPath || directoryPath);
      setParentDirectoryPath(data.parentDirectoryPath || '');
      setDirectoryEntries(data.directoryEntries || []);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!isDialogOpen) return;
    const initializeDialog = async () => {
      await loadAvailableDrives();
      try {
        const response = await fetch('/api/application-settings');
        const settings = await response.json();
        if (settings.lastBrowsedDirectoryPath) {
          browseToDirectory(settings.lastBrowsedDirectoryPath);
        }
      } catch {
        /* ignore */
      }
    };
    initializeDialog();
  }, [isDialogOpen, loadAvailableDrives, browseToDirectory]);

  const toggleVideoFileSelection = (filePath: string) => {
    setSelectedVideoFilePaths((previous) =>
      previous.includes(filePath)
        ? previous.filter((path) => path !== filePath)
        : [...previous, filePath]
    );
  };

  const selectAllVideoFiles = () => {
    const videoFilePaths = directoryEntries
      .filter((entry) => entry.entryIsVideoFile)
      .map((entry) => entry.entryFullPath);
    setSelectedVideoFilePaths(videoFilePaths);
  };

  const handleFilesConfirmed = () => {
    if (selectedVideoFilePaths.length > 0) {
      onFilesConfirmed(selectedVideoFilePaths);
      setSelectedVideoFilePaths([]);
    }
  };

  const subdirectories = directoryEntries.filter((entry) => entry.entryIsDirectory);
  const videoFiles = directoryEntries.filter((entry) => entry.entryIsVideoFile);

  return (
    <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) onDialogClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Selecionar Arquivos</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-2 pb-2 border-b border-border">
          <Select
            value={currentDirectoryPath ? currentDirectoryPath.substring(0, 3) : ''}
            onValueChange={(value) => { if (value) browseToDirectory(value); }}
          >
            <SelectTrigger size="sm" className="w-20">
              <SelectValue placeholder="Drive" />
            </SelectTrigger>
            <SelectContent>
              {availableDrives.map((drive) => (
                <SelectItem key={drive.driveRootPath} value={drive.driveRootPath}>
                  {drive.driveLetter}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-muted-foreground text-sm truncate flex-1">
            {currentDirectoryPath}
          </span>
        </div>

        <ScrollArea className="h-[300px]">
          <div className="space-y-0.5">
            {parentDirectoryPath && (
              <div
                className="flex items-center gap-2 px-2 py-1 rounded hover:bg-muted cursor-pointer text-muted-foreground text-sm"
                onClick={() => browseToDirectory(parentDirectoryPath)}
              >
                <Folder className="size-4" />
                <span>..</span>
              </div>
            )}
            {subdirectories.map((entry) => (
              <div
                key={entry.entryFullPath}
                className="flex items-center gap-2 px-2 py-1 rounded hover:bg-muted cursor-pointer text-muted-foreground text-sm"
                onClick={() => browseToDirectory(entry.entryFullPath)}
              >
                <Folder className="size-4" />
                <span>{entry.entryName}</span>
              </div>
            ))}
            {videoFiles.map((entry) => (
              <label
                key={entry.entryFullPath}
                className="flex items-center gap-2 px-2 py-1 rounded hover:bg-muted cursor-pointer text-muted-foreground text-sm"
              >
                <input
                  type="checkbox"
                  checked={selectedVideoFilePaths.includes(entry.entryFullPath)}
                  onChange={() => toggleVideoFileSelection(entry.entryFullPath)}
                  className="accent-primary"
                />
                <Film className="size-4" />
                <span className="truncate">{entry.entryName}</span>
              </label>
            ))}
            {subdirectories.length === 0 && videoFiles.length === 0 && !parentDirectoryPath && (
              <span className="text-muted-foreground text-sm">Selecione um drive para navegar.</span>
            )}
          </div>
        </ScrollArea>

        <DialogFooter>
          <div className="flex items-center justify-between w-full">
            <span className="text-muted-foreground text-sm">
              {selectedVideoFilePaths.length} selecionado(s)
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={selectAllVideoFiles}>
                <CheckSquare className="size-3.5 mr-1" />
                Selecionar Todos
              </Button>
              <Button
                size="sm"
                onClick={handleFilesConfirmed}
                disabled={selectedVideoFilePaths.length === 0}
              >
                Adicionar na Fila
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

import fs from 'node:fs';
import path from 'node:path';
import type {
  SystemDriveInfo,
  FileSystemDirectoryEntry,
  DirectoryBrowseResult,
  ScannedVideoFileEntry,
} from '@/types/video-enhancement-types';
import { SUPPORTED_VIDEO_FILE_EXTENSIONS } from './enhancement-configuration-constants';
import { extractVideoMetadataWithFfprobe } from './video-metadata-analyzer';

export function listAvailableSystemDrives(): SystemDriveInfo[] {
  const detectedDrives: SystemDriveInfo[] = [];
  // Windows: check drive letters A-Z
  const uppercaseAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const driveLetter of uppercaseAlphabet) {
    const driveRootPath = `${driveLetter}:\\`;
    if (fs.existsSync(driveRootPath)) {
      detectedDrives.push({
        driveLetter: `${driveLetter}:`,
        driveRootPath: `${driveLetter}:/`,
      });
    }
  }
  // Linux fallback: if no Windows drives found, return root
  if (detectedDrives.length === 0) {
    detectedDrives.push({ driveLetter: '/', driveRootPath: '/' });
  }
  return detectedDrives;
}

export function browseDirectoryContentsWithMetadata(directoryPath: string): DirectoryBrowseResult {
  if (!directoryPath || !fs.existsSync(directoryPath)) {
    return { currentDirectoryPath: '', parentDirectoryPath: '', directoryEntries: [] };
  }

  const directoryEntries: FileSystemDirectoryEntry[] = [];

  try {
    const rawDirectoryEntries = fs.readdirSync(directoryPath, { withFileTypes: true });
    const sortedEntries = rawDirectoryEntries.sort((entryA, entryB) => {
      if (entryA.isDirectory() !== entryB.isDirectory()) {
        return entryA.isDirectory() ? -1 : 1;
      }
      return entryA.name.toLowerCase().localeCompare(entryB.name.toLowerCase());
    });

    for (const directoryEntry of sortedEntries) {
      if (directoryEntry.name.startsWith('.') || directoryEntry.name.startsWith('$')) {
        continue;
      }

      const entryFullPath = path.join(directoryPath, directoryEntry.name).replace(/\\/g, '/');
      const entryIsDirectory = directoryEntry.isDirectory();
      const fileExtension = path.extname(directoryEntry.name).toLowerCase();
      const entryIsVideoFile = !entryIsDirectory && SUPPORTED_VIDEO_FILE_EXTENSIONS.has(fileExtension);

      let entryFileSizeBytes = 0;
      if (!entryIsDirectory) {
        try {
          const fileStats = fs.statSync(path.join(directoryPath, directoryEntry.name));
          entryFileSizeBytes = fileStats.size;
        } catch {
          // Silently ignore stat errors
        }
      }

      directoryEntries.push({
        entryName: directoryEntry.name,
        entryFullPath,
        entryIsDirectory,
        entryIsVideoFile,
        entryFileSizeBytes,
      });
    }
  } catch {
    // Permission denied or other error — return empty
  }

  const normalizedCurrentPath = directoryPath.replace(/\\/g, '/');
  const parentPath = path.dirname(directoryPath).replace(/\\/g, '/');
  const parentDirectoryPath = parentPath === normalizedCurrentPath.replace(/\/$/, '') ? '' : parentPath;

  return {
    currentDirectoryPath: normalizedCurrentPath,
    parentDirectoryPath,
    directoryEntries,
  };
}

export async function recursivelyFindAllVideoFilesInDirectory(
  rootDirectoryPath: string
): Promise<ScannedVideoFileEntry[]> {
  const discoveredVideoFiles: ScannedVideoFileEntry[] = [];

  function walkDirectoryRecursively(currentDirectory: string): void {
    try {
      const directoryEntries = fs.readdirSync(currentDirectory, { withFileTypes: true });
      const sortedEntries = directoryEntries.sort((a, b) => a.name.localeCompare(b.name));

      for (const entry of sortedEntries) {
        const entryFullPath = path.join(currentDirectory, entry.name);
        if (entry.isDirectory()) {
          walkDirectoryRecursively(entryFullPath);
        } else {
          const fileExtension = path.extname(entry.name).toLowerCase();
          if (SUPPORTED_VIDEO_FILE_EXTENSIONS.has(fileExtension)) {
            discoveredVideoFiles.push({
              videoFilePath: entryFullPath.replace(/\\/g, '/'),
              videoFileName: entry.name,
              videoFileInfo: null, // Will be populated later
            });
          }
        }
      }
    } catch {
      // Skip directories we can't read
    }
  }

  walkDirectoryRecursively(rootDirectoryPath);

  // Populate video info for each discovered file
  for (const videoFileEntry of discoveredVideoFiles) {
    videoFileEntry.videoFileInfo = await extractVideoMetadataWithFfprobe(videoFileEntry.videoFilePath);
  }

  return discoveredVideoFiles;
}

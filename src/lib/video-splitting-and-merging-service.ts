import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { extractVideoMetadataWithFfprobe } from './video-metadata-analyzer';

const execFileAsync = promisify(execFile);

export async function splitVideoIntoEqualParts(
  inputVideoFilePath: string,
  numberOfPartsToSplit: number,
  temporaryOutputDirectory: string
): Promise<string[]> {
  const videoMetadata = await extractVideoMetadataWithFfprobe(inputVideoFilePath);
  if (!videoMetadata) return [];

  const totalDurationSeconds = videoMetadata.videoDurationSeconds;
  const partDurationSeconds = totalDurationSeconds / numberOfPartsToSplit;
  const generatedPartFilePaths: string[] = [];

  fs.mkdirSync(temporaryOutputDirectory, { recursive: true });

  for (let partIndex = 0; partIndex < numberOfPartsToSplit; partIndex++) {
    const partStartTimeSeconds = partIndex * partDurationSeconds;
    const partOutputFilePath = path.join(temporaryOutputDirectory, `split_part_${partIndex}.mkv`);

    const ffmpegSplitCommandArgs = [
      '-ss', String(partStartTimeSeconds),
      '-i', inputVideoFilePath,
      '-t', String(partDurationSeconds),
      '-map', '0:v:0',
      // Stream copy can only cut on keyframes, which repeats frames across parts. Lossless re-encode cuts exactly.
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-qp', '0',
      '-y', partOutputFilePath,
    ];

    try {
      await execFileAsync('ffmpeg', ffmpegSplitCommandArgs, { timeout: 300_000 });
      if (fs.existsSync(partOutputFilePath)) {
        generatedPartFilePaths.push(partOutputFilePath);
      } else {
        return [];
      }
    } catch {
      return [];
    }
  }

  return generatedPartFilePaths;
}

export async function concatenateProcessedVideoParts(
  processedPartFilePaths: string[],
  temporaryOutputDirectory: string
): Promise<string | null> {
  const concatListFilePath = path.join(temporaryOutputDirectory, 'ffmpeg_concat_list.txt');
  const concatenatedOutputFilePath = path.join(temporaryOutputDirectory, 'concatenated_video.mkv');

  const concatFileContents = processedPartFilePaths
    .map((partPath) => `file '${partPath.replace(/\\/g, '/')}'`)
    .join('\n');

  fs.writeFileSync(concatListFilePath, concatFileContents, 'utf-8');

  const ffmpegConcatCommandArgs = [
    '-f', 'concat',
    '-safe', '0',
    '-i', concatListFilePath,
    '-c', 'copy',
    '-y', concatenatedOutputFilePath,
  ];

  try {
    await execFileAsync('ffmpeg', ffmpegConcatCommandArgs, { timeout: 600_000 });
    // Cleanup concat list
    try { fs.unlinkSync(concatListFilePath); } catch { /* ignore */ }

    if (fs.existsSync(concatenatedOutputFilePath)) {
      return concatenatedOutputFilePath;
    }
  } catch {
    // Concat failed
  }

  return null;
}

export async function mergeAudioAndSubtitlesFromOriginalVideo(
  processedVideoFilePath: string,
  originalVideoFilePath: string,
  finalOutputFilePath: string
): Promise<string | null> {
  fs.mkdirSync(path.dirname(finalOutputFilePath), { recursive: true });

  const ffmpegMergeCommandArgs = [
    '-i', processedVideoFilePath,
    '-i', originalVideoFilePath,
    '-map', '0:v',
    '-map', '1:a?',
    '-map', '1:s?',
    '-c', 'copy',
    '-y', finalOutputFilePath,
  ];

  try {
    await execFileAsync('ffmpeg', ffmpegMergeCommandArgs, { timeout: 600_000 });
    if (fs.existsSync(finalOutputFilePath)) {
      return finalOutputFilePath;
    }
  } catch {
    // Merge failed — caller should use processed video without audio
  }

  return null;
}

export function cleanupTemporaryProcessingFiles(filePathsToDelete: string[]): void {
  for (const filePath of filePathsToDelete) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch {
      // Best-effort cleanup
    }
  }
}

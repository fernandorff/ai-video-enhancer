import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { VideoFileMetadata } from '@/types/video-enhancement-types';

const execFileAsync = promisify(execFile);

export async function extractVideoMetadataWithFfprobe(videoFilePath: string): Promise<VideoFileMetadata | null> {
  try {
    const ffprobeCommandArgs = [
      '-v', 'quiet',
      '-print_format', 'json',
      '-show_streams',
      '-show_format',
      videoFilePath,
    ];

    const { stdout: ffprobeJsonOutput } = await execFileAsync('ffprobe', ffprobeCommandArgs, { timeout: 30_000 });
    const parsedFfprobeData = JSON.parse(ffprobeJsonOutput);

    const videoStreamData = parsedFfprobeData.streams?.find(
      (stream: any) => stream.codec_type === 'video'
    );

    if (!videoStreamData) return null;

    const parsedFramerate = parseVideoFramerateFromFfprobeStream(videoStreamData);
    const audioStreamData = parsedFfprobeData.streams?.find(
      (stream: any) => stream.codec_type === 'audio'
    );
    const subtitleStreamCount = countSubtitleStreamsInFfprobeOutput(parsedFfprobeData);

    return {
      videoWidthPixels: parseInt(videoStreamData.width ?? '0', 10),
      videoHeightPixels: parseInt(videoStreamData.height ?? '0', 10),
      videoFramesPerSecond: parsedFramerate,
      videoCodecName: videoStreamData.codec_name ?? 'unknown',
      videoDurationSeconds: parseFloat(parsedFfprobeData.format?.duration ?? '0'),
      videoFileSizeBytes: parseInt(parsedFfprobeData.format?.size ?? '0', 10),
      audioCodecName: audioStreamData?.codec_name ?? '',
      subtitleTrackCount: subtitleStreamCount,
    };
  } catch {
    return null;
  }
}

function parseVideoFramerateFromFfprobeStream(videoStream: any): number {
  const rawFrameRate = videoStream.r_frame_rate ?? '24/1';
  const frameRateParts = rawFrameRate.split('/');
  if (frameRateParts.length === 2) {
    const numerator = parseInt(frameRateParts[0], 10);
    const denominator = parseInt(frameRateParts[1], 10);
    if (denominator > 0) {
      return Math.round((numerator / denominator) * 1000) / 1000;
    }
  }
  return 24.0;
}

function countSubtitleStreamsInFfprobeOutput(ffprobeData: any): number {
  return (ffprobeData.streams ?? []).filter(
    (stream: any) => stream.codec_type === 'subtitle'
  ).length;
}

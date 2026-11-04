# AI Video Enhancer

Desktop app that puts a job queue and a live dashboard on top of [Video2X](https://github.com/k4yt3x/video2x), to upscale videos and raise their frame rate with AI models (Real-ESRGAN and RIFE). Built for Windows with an NVIDIA GPU. The interface is in Portuguese.

## What it does

- **Upscaling with Real-ESRGAN:** 3 models (anime, live-action and premium anime). The target can be the original size, a 2x to 4x multiplier, a 720p to 8K preset or custom dimensions.
- **Frame interpolation with RIFE:** the target can be the original frame rate, a 2x to 5x multiplier, a 30 to 240 fps preset or a custom value.
- **Job queue:** add single files or scan a folder, set options per job, reorder, pause, resume, remove and start everything at once.
- **Split, process, rejoin:** a video can be split into up to 4 parts that run at the same time. The parts are joined at the end.
- **Audio and subtitles kept:** the final file copies them from the original video.
- **Live feedback:** progress, processing fps, time remaining, logs and GPU usage, pushed to the screen with Server-Sent Events.
- **State saved between runs:** the queue and settings are stored in a local JSON file.

## How it is built

- **Next.js 16 standalone inside Electron:** the main process starts the Next.js server and opens it in a window. API routes handle jobs, file browsing, metadata and hardware stats.
- **External tools run as child processes:** Video2X does the AI work, `ffmpeg` splits and joins, `ffprobe` reads metadata and `nvidia-smi` reports the GPU.
- **Stack:** TypeScript, React 19, Tailwind CSS 4, shadcn/ui, Electron, electron-builder.

## Requirements

- Windows and an NVIDIA GPU (the encoder is fixed to `hevc_nvenc`)
- Node.js
- Video2X at `C:\tools\video2x\video2x.exe` (the path is fixed in `src/lib/enhancement-configuration-constants.ts`)
- `ffmpeg`, `ffprobe` and `nvidia-smi` on the `PATH`

## Run

```bash
npm ci
npm run electron:dev      # development
npm run electron:build    # installer in dist-electron/
```

## Status

Personal prototype, last changed in April 2026, with no automated tests and no published release. The Video2X path and the encoder are fixed in the code, and pause and resume call PowerShell.

Known issues, seen in a test on November 4, 2026 (Video2X 6.4.0, RTX 5070, Windows 11):

- **Jobs end with an error even when the video is fine.** Video2X writes the output and then crashes on exit (code `0xC0000005`), and the app treats that as a failure. The later steps never run, so interpolation and the final file with audio were not reached.
- **Split jobs fail for the same reason.** Each part hits the crash, so the parts are not rejoined.
- **A 2x request runs as 3x.** The scale factor is rounded up in `buildVideoProcessingStepsForJob`.
- **Progress stays near 0%** while the video is processing.
- **The queue label shows a multiplier as a frame rate** ("24fps → 2fps").

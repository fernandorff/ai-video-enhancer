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
npm run dev    # interface and API at http://localhost:3000
npm test       # rules for Video2X output, scale factor and exit codes
```

The Electron scripts are `npm run electron:dev` and `npm run electron:build`.

## Status

Personal prototype with no published release. The Video2X path and the encoder are fixed in the code, and pause and resume call PowerShell.

Tested on November 4, 2026 with Video2X 6.4.0, an RTX 5070 and Windows 11, through `npm run dev` in the browser, using 640x360 test clips at 24 fps:

- **2x upscale plus 2x frame rate (40 s clip):** 1280x720 at 48 fps, same duration, audio kept.
- **2x upscale split into 2 parts (5 s clip):** 1280x720, 120 frames, same duration as the source, audio kept.

Not tested in that run: the Electron window and installer, pause and resume, the 4x models and subtitles.

Video2X 6.4.0 crashed on exit in those runs after writing a complete video (`0xC0000005`). The app accepts the file when Video2X has reported that the output was written.

// Video2X redraws its progress with carriage returns, so \n alone never separates those lines.
export const VIDEO2X_OUTPUT_LINE_SEPARATOR = /[\r\n]+/;

export const VIDEO2X_OUTPUT_WRITTEN_MARKER = 'Output written to';

// Video2X 6.4.0 can crash on exit after writing a complete video: 0xC0000005 on Windows, 139 on Linux.
const VIDEO2X_CRASH_EXIT_CODES: ReadonlySet<number> = new Set([3221225477, 139]);

export function chooseVideo2xScaleFactor(widthScaleRatio: number): number {
  if (widthScaleRatio > 3) return 4;
  return widthScaleRatio > 2 ? 3 : 2;
}

export function didVideo2xStepSucceed(exitCode: number | null, outputWasWritten: boolean): boolean {
  if (exitCode === null || exitCode === 0) return true;
  return VIDEO2X_CRASH_EXIT_CODES.has(exitCode) && outputWasWritten;
}

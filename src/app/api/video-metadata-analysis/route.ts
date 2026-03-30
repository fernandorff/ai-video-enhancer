import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import { extractVideoMetadataWithFfprobe } from '@/lib/video-metadata-analyzer';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const filePaths: string[] = body.paths ?? [];
  const metadataResults: Record<string, unknown> = {};
  for (const filePath of filePaths) {
    if (fs.existsSync(filePath)) {
      metadataResults[filePath] = await extractVideoMetadataWithFfprobe(filePath);
    }
  }
  return NextResponse.json(metadataResults);
}

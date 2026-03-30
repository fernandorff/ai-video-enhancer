import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import { recursivelyFindAllVideoFilesInDirectory } from '@/lib/file-system-navigation-service';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const folderPath = body.path ?? '';
  if (!folderPath || !fs.existsSync(folderPath) || !fs.statSync(folderPath).isDirectory()) {
    return NextResponse.json({ error: 'Pasta nao encontrada' }, { status: 404 });
  }
  const videoFiles = await recursivelyFindAllVideoFilesInDirectory(folderPath);
  return NextResponse.json(videoFiles);
}

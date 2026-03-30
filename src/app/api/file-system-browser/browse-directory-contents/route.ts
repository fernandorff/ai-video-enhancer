import { NextRequest, NextResponse } from 'next/server';
import { browseDirectoryContentsWithMetadata } from '@/lib/file-system-navigation-service';

export async function GET(request: NextRequest) {
  const directoryPath = request.nextUrl.searchParams.get('path') ?? '';
  const browseResult = browseDirectoryContentsWithMetadata(directoryPath);
  if (!directoryPath) {
    return NextResponse.json(browseResult);
  }
  return NextResponse.json(browseResult);
}

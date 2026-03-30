import { NextResponse } from 'next/server';
import { listAvailableSystemDrives } from '@/lib/file-system-navigation-service';

export async function GET() {
  const availableDrives = listAvailableSystemDrives();
  return NextResponse.json(availableDrives);
}

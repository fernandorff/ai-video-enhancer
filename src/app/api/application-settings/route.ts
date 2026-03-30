import { NextRequest, NextResponse } from 'next/server';
import {
  getApplicationSettings,
  updateApplicationSettings,
} from '@/lib/application-state-persistence-manager';

export async function GET() {
  return NextResponse.json(getApplicationSettings());
}

export async function POST(request: NextRequest) {
  const settingsUpdate = await request.json();
  const updatedSettings = updateApplicationSettings(settingsUpdate);
  return NextResponse.json(updatedSettings);
}

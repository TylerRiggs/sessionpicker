import { NextResponse } from 'next/server';
import { getAllSessions, getFilterOptions } from '@/lib/sessions';

export async function GET() {
  try {
    const sessions = await getAllSessions();
    const filters = getFilterOptions(sessions);
    return NextResponse.json({ sessions, filters, total: sessions.length });
  } catch (err) {
    console.error('Failed to fetch sessions:', err);
    return NextResponse.json({ error: 'Failed to fetch sessions' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { saveSupervisor } from '@/lib/mutations';
import { getSupervisorsOverview } from '@/lib/queries';

export async function GET() {
  const supervisors = await getSupervisorsOverview();

  return NextResponse.json({ supervisors });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const supervisor = await saveSupervisor(body);

    return NextResponse.json({ supervisor }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to save supervisor';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

import { NextResponse } from 'next/server';
import { assignSupervisorToStudent } from '@/lib/mutations';
import { getAssignmentOverview } from '@/lib/queries';

export async function GET() {
  const overview = await getAssignmentOverview();

  return NextResponse.json(overview);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const assignment = await assignSupervisorToStudent(body);

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to assign supervisor';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

import { NextResponse } from 'next/server';
import { assignSupervisorToStudent } from '@/lib/mutations';
import { getAssignmentOverview } from '@/lib/queries';
import { getApiError } from '@/lib/api-errors';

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
    const apiError = getApiError(error, 'Unable to assign supervisor', 409);

    return NextResponse.json({ error: apiError.message }, { status: apiError.status });
  }
}

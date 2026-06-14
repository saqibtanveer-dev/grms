import { NextResponse } from 'next/server';
import { saveStudent } from '@/lib/mutations';
import { getStudentsOverview } from '@/lib/queries';
import { getApiError } from '@/lib/api-errors';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const student = await saveStudent(body);

    return NextResponse.json({ student }, { status: 201 });
  } catch (error) {
    const apiError = getApiError(error, 'Unable to save student');

    return NextResponse.json({ error: apiError.message }, { status: apiError.status });
  }
}

export async function GET() {
  const students = await getStudentsOverview();

  return NextResponse.json({ students });
}

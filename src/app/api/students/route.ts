import { NextResponse } from 'next/server';
import { saveStudent } from '@/lib/mutations';
import { getStudentsOverview } from '@/lib/queries';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const student = await saveStudent(body);

    return NextResponse.json({ student }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to save student';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function GET() {
  const students = await getStudentsOverview();

  return NextResponse.json({ students });
}

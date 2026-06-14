import { NextResponse } from 'next/server';
import { removeStudent, saveStudent } from '@/lib/mutations';
import { getApiError } from '@/lib/api-errors';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const student = await saveStudent({ ...body, id });

    return NextResponse.json({ student });
  } catch (error) {
    const apiError = getApiError(error, 'Unable to update student');

    return NextResponse.json({ error: apiError.message }, { status: apiError.status });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    await removeStudent(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    const apiError = getApiError(error, 'Unable to delete student', 409);

    return NextResponse.json({ error: apiError.message }, { status: apiError.status });
  }
}

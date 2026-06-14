import { NextResponse } from 'next/server';
import { removeStudent, saveStudent } from '@/lib/mutations';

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
    const message = error instanceof Error ? error.message : 'Unable to update student';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    await removeStudent(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to delete student';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
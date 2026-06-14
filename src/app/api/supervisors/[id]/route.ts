import { NextResponse } from 'next/server';
import { removeSupervisor, saveSupervisor } from '@/lib/mutations';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const supervisor = await saveSupervisor({ ...body, id });

    return NextResponse.json({ supervisor });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update supervisor';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    await removeSupervisor(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to delete supervisor';

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
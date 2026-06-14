import { NextResponse } from 'next/server';
import { removeSupervisor, saveSupervisor } from '@/lib/mutations';
import { getApiError } from '@/lib/api-errors';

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
    const apiError = getApiError(error, 'Unable to update supervisor', 409);

    return NextResponse.json({ error: apiError.message }, { status: apiError.status });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    await removeSupervisor(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    const apiError = getApiError(error, 'Unable to delete supervisor', 409);

    return NextResponse.json({ error: apiError.message }, { status: apiError.status });
  }
}

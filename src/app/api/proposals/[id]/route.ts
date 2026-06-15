import { NextResponse } from 'next/server';
import { getApiError } from '@/lib/api-errors';
import { removeResearchProposal, saveResearchProposal } from '@/lib/mutations';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const proposal = await saveResearchProposal({ ...body, id });

    return NextResponse.json({ proposal });
  } catch (error) {
    const apiError = getApiError(error, 'Unable to update research proposal', 409);

    return NextResponse.json({ error: apiError.message }, { status: apiError.status });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    await removeResearchProposal(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    const apiError = getApiError(error, 'Unable to delete research proposal', 409);

    return NextResponse.json({ error: apiError.message }, { status: apiError.status });
  }
}

import { NextResponse } from 'next/server';
import { getApiError } from '@/lib/api-errors';
import { saveProgressReview } from '@/lib/mutations';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const review = await saveProgressReview({ ...body, id });

    return NextResponse.json({ review });
  } catch (error) {
    const apiError = getApiError(error, 'Unable to update progress review', 409);

    return NextResponse.json({ error: apiError.message }, { status: apiError.status });
  }
}

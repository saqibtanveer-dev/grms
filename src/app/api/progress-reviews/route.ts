import { NextResponse } from 'next/server';
import { getApiError } from '@/lib/api-errors';
import { saveProgressReview } from '@/lib/mutations';
import { getProgressReviewOverview } from '@/lib/queries';

export async function GET() {
  const overview = await getProgressReviewOverview();

  return NextResponse.json(overview);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const review = await saveProgressReview(body);

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    const apiError = getApiError(error, 'Unable to save progress review', 409);

    return NextResponse.json({ error: apiError.message }, { status: apiError.status });
  }
}

import { NextResponse } from 'next/server';
import { getApiError } from '@/lib/api-errors';
import { recordPreGRCReview } from '@/lib/mutations';
import { getPreGRCOverview } from '@/lib/queries';

export async function GET() {
  const overview = await getPreGRCOverview();

  return NextResponse.json(overview);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const review = await recordPreGRCReview(body);

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    const apiError = getApiError(error, 'Unable to record Pre-GRC review', 409);

    return NextResponse.json({ error: apiError.message }, { status: apiError.status });
  }
}

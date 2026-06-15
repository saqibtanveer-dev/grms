import { NextResponse } from 'next/server';
import { getApiError } from '@/lib/api-errors';
import { recordGRCReview } from '@/lib/mutations';
import { getGRCOverview } from '@/lib/queries';

export async function GET() {
  const overview = await getGRCOverview();

  return NextResponse.json(overview);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const review = await recordGRCReview(body);

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    const apiError = getApiError(error, 'Unable to record GRC review', 409);

    return NextResponse.json({ error: apiError.message }, { status: apiError.status });
  }
}

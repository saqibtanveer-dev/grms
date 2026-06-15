import { NextResponse } from 'next/server';
import { getApiError } from '@/lib/api-errors';
import { saveResearchProposal } from '@/lib/mutations';
import { getProposalOverview } from '@/lib/queries';

export async function GET() {
  const overview = await getProposalOverview();

  return NextResponse.json(overview);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const proposal = await saveResearchProposal(body);

    return NextResponse.json({ proposal }, { status: 201 });
  } catch (error) {
    const apiError = getApiError(error, 'Unable to save research proposal', 409);

    return NextResponse.json({ error: apiError.message }, { status: apiError.status });
  }
}

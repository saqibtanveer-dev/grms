import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { assignSupervisorToStudent } from '@/lib/mutations';
import { getAssignmentOverview } from '@/lib/queries';

export async function GET() {
  const overview = await getAssignmentOverview();

  return NextResponse.json(overview);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const assignment = await assignSupervisorToStudent(body);

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid assignment data' }, { status: 400 });
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
      return NextResponse.json({ error: 'Assignment changed concurrently. Please try again' }, { status: 409 });
    }

    const message = error instanceof Error ? error.message : 'Unable to assign supervisor';

    return NextResponse.json({ error: message }, { status: 409 });
  }
}

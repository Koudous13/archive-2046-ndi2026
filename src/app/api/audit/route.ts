import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getAuditSnapshot, recordAuditDecision } from '@/lib/audit-service';

export const dynamic = 'force-dynamic';

export async function GET() {
  const snapshot = await getAuditSnapshot();
  return NextResponse.json(snapshot);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await recordAuditDecision(body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: 'Données de décision invalides', details: err.flatten() },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: 'Impossible d’enregistrer la décision' }, { status: 400 });
  }
}

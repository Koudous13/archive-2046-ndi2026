import { NextResponse } from 'next/server';
import { z } from 'zod';
import { askMuseumCopilot, getCopilotTransparencyStats } from '@/lib/groq';

export const dynamic = 'force-dynamic';

const AskSchema = z.object({
  question: z.string().trim().min(2, 'Posez une question d’au moins 2 caractères.').max(500),
  forceDegraded: z.boolean().optional().default(false),
});

export async function GET() {
  const stats = await getCopilotTransparencyStats();
  return NextResponse.json(stats);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = AskSchema.parse(body);
    const result = await askMuseumCopilot(parsed);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? 'Question invalide' },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: 'Erreur du copilote' }, { status: 500 });
  }
}

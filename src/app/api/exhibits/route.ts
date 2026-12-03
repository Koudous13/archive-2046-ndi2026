import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { proposeExhibit, searchExhibits } from '@/lib/museum-service';
import type { RoomCategory } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') ?? undefined;
  const room = (searchParams.get('room') as RoomCategory | null) ?? undefined;
  const era = (searchParams.get('era') as 'reel' | 'futur' | null) ?? undefined;

  const exhibits = await searchExhibits({ query, room, era });
  return NextResponse.json({ exhibits, count: exhibits.length });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const created = await proposeExhibit(body, 'museum');
    return NextResponse.json({ exhibit: created }, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: 'Validation échouée', details: err.flatten() },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: 'Requête invalide' }, { status: 400 });
  }
}

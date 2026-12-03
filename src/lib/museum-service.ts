import { z } from 'zod';
import { addExtraExhibit, getAllExhibits } from './store';
import { ROOMS } from './rooms';
import type { Exhibit, GuidedTour, RoomCategory } from './types';

const INJECTION_PATTERN =
  /(<\s*script|javascript:|ignore\s+previous\s+instructions|system\s*prompt|drop\s+table)/i;

export const ProposeExhibitSchema = z.object({
  title: z
    .string()
    .trim()
    .min(4, 'Le titre doit contenir au moins 4 caractères.')
    .max(90, 'Le titre ne doit pas dépasser 90 caractères.')
    .refine((v) => !INJECTION_PATTERN.test(v), 'Contenu rejeté par le filtre de sécurité.'),
  year: z.number().int().min(2006, 'Année minimale : 2006').max(2046, 'Année maximale : 2046'),
  room: z.enum(['climat', 'sante', 'insolite', 'espace']),
  summary: z
    .string()
    .trim()
    .min(12, 'Le résumé doit contenir au moins 12 caractères.')
    .max(220, 'Le résumé ne doit pas dépasser 220 caractères.')
    .refine((v) => !INJECTION_PATTERN.test(v), 'Contenu rejeté par le filtre de sécurité.'),
  inventor: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .refine((v) => !INJECTION_PATTERN.test(v), 'Contenu rejeté par le filtre de sécurité.'),
  impactPeopleMillions: z.number().min(0.1).max(2000).default(10),
});

export type ProposeExhibitInput = z.infer<typeof ProposeExhibitSchema>;

// GS-MEM-02 : cache mémoire léger des index normalisés pour éviter N normalisations Unicode par recherche
const normalizedHaystackCache = new Map<string, string>();

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function getNormalizedHaystack(ex: Exhibit): string {
  const cached = normalizedHaystackCache.get(ex.id);
  if (cached !== undefined) return cached;
  const computed = normalize(
    `${ex.title} ${ex.summary} ${ex.story} ${ex.inventor} ${ex.location} ${ex.room} ${ex.year}`
  );
  if (normalizedHaystackCache.size > 200) {
    normalizedHaystackCache.clear();
  }
  normalizedHaystackCache.set(ex.id, computed);
  return computed;
}

export async function searchExhibits(params: {
  query?: string;
  room?: RoomCategory;
  minYear?: number;
  maxYear?: number;
  era?: 'reel' | 'futur';
}): Promise<Exhibit[]> {
  const all = await getAllExhibits();
  const q = params.query ? normalize(params.query.trim()) : '';
  const terms = q.split(/\s+/).filter((t) => t.length > 1);

  return all.filter((ex) => {
    if (params.room && ex.room !== params.room) return false;
    if (params.era && ex.era !== params.era) return false;
    if (params.minYear !== undefined && ex.year < params.minYear) return false;
    if (params.maxYear !== undefined && ex.year > params.maxYear) return false;
    if (terms.length > 0) {
      const haystack = getNormalizedHaystack(ex);
      return terms.some((term) => haystack.includes(term));
    }
    return true;
  });
}

export async function getExhibitById(id: string): Promise<Exhibit | null> {
  const all = await getAllExhibits();
  return all.find((ex) => ex.id === id) ?? null;
}

export async function planGuidedTour(params: {
  theme?: string;
  room?: RoomCategory;
  durationMinutes?: number;
}): Promise<GuidedTour> {
  const duration = Math.min(30, Math.max(5, params.durationMinutes ?? 10));
  const stopCount = duration <= 7 ? 3 : duration <= 15 ? 4 : 5;

  let candidates = await searchExhibits({
    query: params.theme,
    room: params.room,
  });

  if (candidates.length < 3) {
    const all = await getAllExhibits();
    const seen = new Set(candidates.map((c) => c.id));
    for (const ex of all) {
      if (!seen.has(ex.id)) {
        candidates.push(ex);
        seen.add(ex.id);
      }
      if (candidates.length >= stopCount) break;
    }
  }

  // Répartir chronologiquement entre passé réel et futur 2046
  const selected = candidates.slice(0, stopCount).sort((a, b) => a.year - b.year);
  const label = params.room
    ? ROOMS[params.room].label
    : params.theme?.trim() || 'Grand Tour 2006–2046';

  return {
    title: `Visite guidée : ${label}`,
    theme: label,
    estimatedMinutes: duration,
    stops: selected.map((exhibit, idx) => ({
      order: idx + 1,
      exhibit,
      curatorNote:
        idx === 0
          ? `Point de départ (${exhibit.year}) : pose les bases de la salle ${ROOMS[exhibit.room].shortLabel}.`
          : idx === selected.length - 1
            ? `Clou de la visite (${exhibit.year}) : montre jusqu'où l'ingéniosité humaine nous a menés.`
            : `Étape clé (${exhibit.year}) : ${exhibit.summary}`,
    })),
  };
}

export async function proposeExhibit(
  rawInput: unknown,
  addedBy: 'mcp' | 'museum' = 'mcp'
): Promise<Exhibit> {
  const parsed = ProposeExhibitSchema.parse(rawInput);
  const slug = normalize(parsed.title)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 32);

  const exhibit: Exhibit = {
    id: `${slug || 'archive'}-${parsed.year}-${Date.now().toString(36).slice(-4)}`,
    title: parsed.title,
    year: parsed.year,
    room: parsed.room,
    era: parsed.year <= 2026 ? 'reel' : 'futur',
    summary: parsed.summary,
    story: `${parsed.summary} Archive soumise à l'exposition éphémère de L'Archive 2046 par ${parsed.inventor}.`,
    inventor: parsed.inventor,
    location: 'Exposition éphémère 2046',
    impactPeopleMillions: Number(parsed.impactPeopleMillions.toFixed(1)),
    sourceLabel:
      addedBy === 'mcp'
        ? 'Contribution temps réel via Serveur MCP (à vérifier)'
        : 'Contribution visiteur (à vérifier)',
    verified: false, // Ne fausse pas l'indicateur vérifié Data Detective !
    addedBy,
    createdAt: new Date().toISOString(),
  };

  return addExtraExhibit(exhibit);
}

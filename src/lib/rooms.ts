import type { RoomCategory } from './types';

export interface RoomMeta {
  id: RoomCategory;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  accentHex: string;
}

export const ROOMS: Record<RoomCategory, RoomMeta> = {
  climat: {
    id: 'climat',
    label: 'Climat & Énergie',
    shortLabel: 'Climat',
    description: 'Recyclage enzymatique, stockage sodium-eau et matériaux vivants.',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    accentHex: '#10b981',
  },
  sante: {
    id: 'sante',
    label: 'Santé & Vivant',
    shortLabel: 'Santé',
    description: 'Biologie structurale, thérapies ciblées et diagnostic frugal.',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    accentHex: '#38bdf8',
  },
  insolite: {
    id: 'insolite',
    label: 'Insolites & Lépine',
    shortLabel: 'Insolite',
    description: 'Ingéniosité citoyenne, accessibilité et hasards heureux.',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    accentHex: '#f59e0b',
  },
  espace: {
    id: 'espace',
    label: 'Espace & Mémoire',
    shortLabel: 'Espace',
    description: 'Exploration cosmique, orbite propre et préservation du savoir.',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    accentHex: '#a78bfa',
  },
};

export const ROOM_LIST: RoomMeta[] = Object.values(ROOMS);

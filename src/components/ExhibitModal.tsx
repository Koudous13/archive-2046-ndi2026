'use client';

import { useEffect } from 'react';
import { Calendar, CheckCircle2, MapPin, Sparkles, User, X } from 'lucide-react';
import { ROOMS } from '@/lib/rooms';
import type { Exhibit } from '@/lib/types';

interface ExhibitModalProps {
  exhibit: Exhibit | null;
  onClose: () => void;
}

export function ExhibitModal({ exhibit, onClose }: ExhibitModalProps) {
  useEffect(() => {
    if (!exhibit) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exhibit, onClose]);

  if (!exhibit) return null;
  const room = ROOMS[exhibit.room];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exhibit-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-700/80 bg-slate-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${room.badgeClass}`}
            >
              {room.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {exhibit.year} · {exhibit.era === 'reel' ? 'Réel' : 'Souvenir 2046'}
            </span>
            {exhibit.addedBy === 'mcp' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-500/20 px-2.5 py-0.5 text-xs font-medium text-fuchsia-300 ring-1 ring-fuchsia-500/30">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Ajouté via MCP
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fiche"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2 id="exhibit-modal-title" className="mt-4 text-xl font-bold text-white sm:text-2xl">
          {exhibit.title}
        </h2>
        <p className="mt-2 text-sm font-medium text-amber-200/90">{exhibit.summary}</p>
        <p className="mt-4 text-sm leading-relaxed text-slate-300">{exhibit.story}</p>

        <dl className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs sm:grid-cols-2">
          <div>
            <dt className="flex items-center gap-1 text-slate-400">
              <User className="h-3.5 w-3.5" aria-hidden="true" /> Porté par
            </dt>
            <dd className="mt-0.5 font-medium text-slate-100">{exhibit.inventor}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-slate-400">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> Origine
            </dt>
            <dd className="mt-0.5 font-medium text-slate-100">{exhibit.location}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Impact estimé</dt>
            <dd className="mt-0.5 font-semibold text-emerald-300">
              {exhibit.impactPeopleMillions.toLocaleString('fr-FR')} millions de personnes
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Source d&apos;archive
            </dt>
            <dd className="mt-0.5 font-medium text-slate-200">{exhibit.sourceLabel}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

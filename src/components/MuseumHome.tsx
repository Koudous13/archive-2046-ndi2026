'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bot,
  Compass,
  Gamepad2,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ROOM_LIST, ROOMS } from '@/lib/rooms';
import type { AuditSnapshot, Exhibit, RoomCategory } from '@/lib/types';
import { DataDetectiveDrawer } from './DataDetectiveDrawer';
import { ExhibitModal } from './ExhibitModal';

interface MuseumHomeProps {
  initialExhibits: Exhibit[];
  initialAudit: AuditSnapshot;
}

export function MuseumHome({ initialExhibits, initialAudit }: MuseumHomeProps) {
  const [exhibits] = useState<Exhibit[]>(initialExhibits);
  const [roomFilter, setRoomFilter] = useState<RoomCategory | 'all'>('all');
  const [eraFilter, setEraFilter] = useState<'all' | 'reel' | 'futur'>('all');
  const [search, setSearch] = useState('');
  const [selectedExhibit, setSelectedExhibit] = useState<Exhibit | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exhibits.filter((ex) => {
      if (roomFilter !== 'all' && ex.room !== roomFilter) return false;
      if (eraFilter !== 'all' && ex.era !== eraFilter) return false;
      if (q) {
        return (
          ex.title.toLowerCase().includes(q) ||
          ex.summary.toLowerCase().includes(q) ||
          ex.inventor.toLowerCase().includes(q) ||
          String(ex.year).includes(q)
        );
      }
      return true;
    });
  }, [exhibits, roomFilter, eraFilter, search]);

  const expressTour = useMemo(() => {
    const picks = ['ndi-2006', 'enzyme-pet-2024', 'batterie-sodium-2029', 'adn-archive-2046'];
    return picks
      .map((id) => exhibits.find((e) => e.id === id))
      .filter((e): e is Exhibit => Boolean(e));
  }, [exhibits]);

  const openCopilot = () => {
    window.dispatchEvent(new CustomEvent('open-museum-copilot'));
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      {/* Hero concis : 3 secondes pour comprendre le sujet 2026 + accès directs */}
      <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-300">
          <span className="rounded-full bg-amber-400/15 px-3 py-1 ring-1 ring-amber-400/30">
            Nuit de l&apos;Info 2026 · 20ᵉ édition
          </span>
          <span className="text-slate-400">2006 → 2046 · Souvenirs du futur en cours de sauvegarde</span>
        </div>

        <h1 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Le Musée des réussites de l&apos;Humanité
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Projetés en 2046 par un prompt imprévu, nous avons rapporté les inventions, concours
          Lépine et avancées humaines qui ont fait la différence. Explorez les archives avant
          qu&apos;elles ne s&apos;effacent.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setTourActive((v) => !v);
              setTourStep(0);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            {tourActive ? 'Masquer la visite guidée' : 'Visite guidée express (4 étapes)'}
          </button>

          <button
            type="button"
            onClick={openCopilot}
            className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/10 px-4 py-2.5 text-sm font-semibold text-sky-200 transition hover:bg-sky-500/20"
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
            Demander au Copilote Responsable
          </button>

          <Link
            href="/casse-site"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-slate-800"
          >
            <Gamepad2 className="h-4 w-4 text-rose-400" aria-hidden="true" />
            Casser les fausses infos
          </Link>
        </div>

        {/* Présentation explicite du Copilote sur la page d'accueil (exigence Copilote Responsable) */}
        <p className="mt-4 text-xs text-slate-400">
          <strong className="text-slate-200">Copilote Responsable intégré :</strong> un guide IA
          ciblé sur nos archives 2006–2046, accessible au clavier, transparent sur ses limites et
          utilisable même sans IA (mode dégradé).{' '}
          <Link href="/copilote" className="text-amber-300 underline hover:text-amber-200">
            Comment marche notre copilote ?
          </Link>
        </p>
      </section>

      {/* Visite guidée express pliable */}
      {tourActive && expressTour.length > 0 && (
        <section
          aria-label="Visite guidée express"
          className="rounded-2xl border border-amber-400/35 bg-amber-400/5 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Étape {tourStep + 1} / {expressTour.length} · Visite guidée 2006 → 2046
              </span>
              <h2 className="mt-1 text-lg font-bold text-white">
                {expressTour[tourStep].year} — {expressTour[tourStep].title}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={tourStep === 0}
                onClick={() => setTourStep((s) => Math.max(0, s - 1))}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 disabled:opacity-40"
              >
                Précédent
              </button>
              <button
                type="button"
                disabled={tourStep === expressTour.length - 1}
                onClick={() => setTourStep((s) => Math.min(expressTour.length - 1, s + 1))}
                className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-40"
              >
                Suivant
              </button>
            </div>
          </div>
          <p className="mt-2 text-sm text-slate-300">{expressTour[tourStep].story}</p>
          <button
            type="button"
            onClick={() => setSelectedExhibit(expressTour[tourStep])}
            className="mt-3 text-xs font-semibold text-amber-300 underline"
          >
            Ouvrir la fiche complète et sa source →
          </button>
        </section>
      )}

      {/* Indicateur chiffré audité par Data Detective (BGH) */}
      <section
        aria-label="Indicateur d'impact et contrôle Data Detective"
        className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 sm:flex-row sm:items-center"
      >
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Bilan consolidé du Musée · {initialAudit.verifiedCount} archives vérifiées
          </span>
          <p className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            {initialAudit.totalImpactMillions.toLocaleString('fr-FR')} millions{' '}
            <span className="text-base font-medium text-slate-300">de vies améliorées</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAuditOpen(true)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-emerald-300"
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Vérifier ce chiffre (Data Detective)
        </button>
      </section>

      {/* Filtres simples (Salles + Période + Recherche) */}
      <section aria-label="Filtres des salles du musée" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrer par salle">
            <button
              type="button"
              onClick={() => setRoomFilter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                roomFilter === 'all'
                  ? 'bg-white text-slate-950'
                  : 'border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              Toutes les salles ({exhibits.length})
            </button>
            {ROOM_LIST.map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => setRoomFilter(room.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  roomFilter === room.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {room.shortLabel}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-xs">
              {(
                [
                  { id: 'all', label: '2006–2046' },
                  { id: 'reel', label: 'Réel (2006–2026)' },
                  { id: 'futur', label: 'Futur (2027–2046)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setEraFilter(opt.id)}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    eraFilter === opt.id
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Rechercher une réussite"
                placeholder="Rechercher (ex. Lépine, 2035)..."
                className="w-52 rounded-lg border border-slate-800 bg-slate-900 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500"
              />
            </div>
          </div>
        </div>

        {/* Grille chronologique 2006 -> 2046 */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 p-10 text-center text-sm text-slate-400">
            Aucune archive trouvée pour ce filtre.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((ex) => {
              const room = ROOMS[ex.room];
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setSelectedExhibit(ex)}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-slate-900/70 p-5 text-left transition hover:border-amber-400/50 hover:bg-slate-900"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${room.badgeClass}`}
                      >
                        {room.shortLabel}
                      </span>
                      <span className="font-mono text-xs font-bold text-amber-300">{ex.year}</span>
                    </div>

                    <h3 className="mt-3 text-base font-bold text-white group-hover:text-amber-200">
                      {ex.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {ex.summary}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
                    <span className="truncate">{ex.inventor}</span>
                    {ex.addedBy === 'mcp' ? (
                      <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-fuchsia-300">
                        <Sparkles className="h-3 w-3" aria-hidden="true" /> MCP
                      </span>
                    ) : (
                      <span className="shrink-0 font-semibold text-emerald-300">
                        {ex.impactPeopleMillions.toLocaleString('fr-FR')} M
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <ExhibitModal exhibit={selectedExhibit} onClose={() => setSelectedExhibit(null)} />
      <DataDetectiveDrawer
        open={auditOpen}
        onClose={() => setAuditOpen(false)}
        initialSnapshot={initialAudit}
      />
    </div>
  );
}

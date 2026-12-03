'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  Flag,
  History,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AnomalyType, AuditDecision, AuditSnapshot } from '@/lib/types';

interface DataDetectiveDrawerProps {
  open: boolean;
  onClose: () => void;
  initialSnapshot: AuditSnapshot;
}

interface ClientScenario {
  type: AnomalyType;
  shortTitle: string;
  label: string;
  description: string;
  compute: (snapshot: AuditSnapshot) => {
    corruptedTotal: number;
    correctedTotal: number;
    delta: number;
    explanation: string;
  };
}

const roundOne = (n: number) => Math.round(n * 10) / 10;

const SCENARIOS: ClientScenario[] = [
  {
    type: 'duplicate',
    shortTitle: 'Doublon',
    label: 'Doublon d’archive (ARNm 2020 compté 2 fois)',
    description:
      "La fiche « Plateforme vaccinale à ARN messager » (1 200 M) a été comptée en double dans la somme.",
    compute: (snap) => {
      const target = snap.sources.find((s) => s.id === 'arnm-2020') ?? snap.sources[0];
      const extra = target?.impactPeopleMillions ?? 1200;
      const corruptedTotal = roundOne(snap.totalImpactMillions + extra);
      return {
        corruptedTotal,
        correctedTotal: snap.totalImpactMillions,
        delta: roundOne(snap.totalImpactMillions - corruptedTotal),
        explanation: `Doublon identifié sur « ${target?.title ?? 'ARNm'} » (+${extra.toLocaleString('fr-FR')} M). En retirant le doublon, le total revient exactement à ${snap.totalImpactMillions.toLocaleString('fr-FR')} M.`,
      };
    },
  },
  {
    type: 'missing_value',
    shortTitle: 'Donnée manquante',
    label: 'Donnée manquante (Dessalinisation 2042 à 0)',
    description:
      "Le champ impact de « Membranes graphène de dessalinisation » (680 M) a été effacé et mis à 0.",
    compute: (snap) => {
      const target = snap.sources.find((s) => s.id === 'dessal-passif-2042') ?? snap.sources[0];
      const missing = target?.impactPeopleMillions ?? 680;
      const corruptedTotal = roundOne(snap.totalImpactMillions - missing);
      return {
        corruptedTotal,
        correctedTotal: snap.totalImpactMillions,
        delta: roundOne(snap.totalImpactMillions - corruptedTotal),
        explanation: `Valeur source absente pour « ${target?.title ?? 'Dessalinisation'} » (−${missing.toLocaleString('fr-FR')} M). Restaurer la source rétablit le bilan à ${snap.totalImpactMillions.toLocaleString('fr-FR')} M.`,
      };
    },
  },
  {
    type: 'outlier',
    shortTitle: 'Valeur ×10',
    label: 'Erreur d’unité ×10 (Condenseur Lépine 2025)',
    description:
      "Une erreur de virgule gonfle « Condenseur solaire de rosée » de 14 M à 140 M.",
    compute: (snap) => {
      const target = snap.sources.find((s) => s.id === 'lepine-eau-2025') ?? snap.sources[0];
      const realVal = target?.impactPeopleMillions ?? 14;
      const diff = roundOne(realVal * 9);
      const corruptedTotal = roundOne(snap.totalImpactMillions + diff);
      return {
        corruptedTotal,
        correctedTotal: snap.totalImpactMillions,
        delta: roundOne(snap.totalImpactMillions - corruptedTotal),
        explanation: `La source officielle mentionne ${realVal} M (et non ${realVal * 10} M). La correction retire +${diff.toLocaleString('fr-FR')} M surestimés.`,
      };
    },
  },
];

export function DataDetectiveDrawer({
  open,
  onClose,
  initialSnapshot,
}: DataDetectiveDrawerProps) {
  const [tab, setTab] = useState<'sources' | 'replay' | 'journal'>('replay');
  const [snapshot, setSnapshot] = useState<AuditSnapshot>(initialSnapshot);
  const [selectedAnomaly, setSelectedAnomaly] = useState<AnomalyType>('duplicate');
  const [reason, setReason] = useState('Doublon vérifié dans la table des sources officielles.');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setSnapshot(initialSnapshot);
  }, [initialSnapshot]);

  useEffect(() => {
    if (!open) return;
    fetch('/api/audit')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: AuditSnapshot | null) => {
        if (data) setSnapshot(data);
      })
      .catch(() => {});

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const activeScenario = useMemo(
    () => SCENARIOS.find((s) => s.type === selectedAnomaly) ?? SCENARIOS[0],
    [selectedAnomaly]
  );
  const sim = useMemo(() => activeScenario.compute(snapshot), [activeScenario, snapshot]);

  async function submitDecision(action: 'accepted_fix' | 'flagged_for_review') {
    if (reason.trim().length < 3) {
      setFeedback('Ajoutez un court motif (3 caractères min) pour tracer votre décision.');
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          anomalyType: selectedAnomaly,
          action,
          reason: reason.trim(),
        }),
      });
      if (!res.ok) throw new Error('Erreur réseau');
      const data = (await res.json()) as { decisions: AuditDecision[] };
      setSnapshot((prev) => ({ ...prev, decisions: data.decisions }));
      setFeedback(
        action === 'accepted_fix'
          ? 'Correction acceptée et enregistrée dans le journal d’audit.'
          : 'Anomalie laissée « à vérifier » et enregistrée dans le journal.'
      );
      setTab('journal');
    } catch {
      setFeedback("Impossible d'enregistrer la décision pour le moment.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-detective-title"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l border-slate-800 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Data Detective · Contrôle de fiabilité
            </span>
            <h2 id="data-detective-title" className="mt-1.5 text-lg font-bold text-white">
              Peut-on faire confiance à ce chiffre ?
            </h2>
            <p className="text-xs text-slate-400">
              Indicateur audité :{' '}
              <strong className="text-slate-200">
                {snapshot.totalImpactMillions.toLocaleString('fr-FR')} millions de vies améliorées
              </strong>{' '}
              ({snapshot.verifiedCount} archives vérifiées)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer Data Detective"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 3 onglets limpides */}
        <div className="flex border-b border-slate-800 bg-slate-950/60 px-6 pt-2" role="tablist">
          {[
            { id: 'replay' as const, label: '1. Rejouer une anomalie', icon: AlertTriangle },
            { id: 'sources' as const, label: '2. Sources & Formule', icon: Database },
            {
              id: 'journal' as const,
              label: `3. Journal (${snapshot.decisions.length})`,
              icon: History,
            },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition sm:text-sm ${
                tab === id
                  ? 'border-amber-400 text-amber-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'replay' && (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Choisissez une incohérence à simuler
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {SCENARIOS.map((sc) => (
                    <button
                      key={sc.type}
                      type="button"
                      onClick={() => {
                        setSelectedAnomaly(sc.type);
                        setReason(
                          sc.type === 'duplicate'
                            ? 'Doublon vérifié dans la table des sources officielles.'
                            : sc.type === 'missing_value'
                              ? 'Valeur source restaurée depuis l’archive 2042.'
                              : 'Correction d’unité (millions vs milliers) vérifiée.'
                        );
                      }}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                        selectedAnomaly === sc.type
                          ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                          : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {sc.shortTitle}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <p className="text-sm font-semibold text-white">{activeScenario.label}</p>
                <p className="mt-1 text-xs text-slate-400">{activeScenario.description}</p>

                <div className="mt-4 grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
                  <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3">
                    <span className="text-[11px] font-medium uppercase text-rose-300">
                      Résultat avec anomalie
                    </span>
                    <p className="mt-1 text-2xl font-bold text-rose-200">
                      {sim.corruptedTotal.toLocaleString('fr-FR')} M
                    </p>
                  </div>
                  <ArrowRight className="mx-auto h-5 w-5 text-slate-500" aria-hidden="true" />
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3">
                    <span className="text-[11px] font-medium uppercase text-emerald-300">
                      Résultat après correction
                    </span>
                    <p className="mt-1 text-2xl font-bold text-emerald-200">
                      {sim.correctedTotal.toLocaleString('fr-FR')} M
                    </p>
                  </div>
                </div>

                <p className="mt-3 rounded-lg bg-slate-900 p-3 text-xs leading-relaxed text-slate-300">
                  <strong className="text-amber-300">
                    Écart ({sim.delta > 0 ? `+${sim.delta}` : sim.delta} M) :
                  </strong>{' '}
                  {sim.explanation}
                </p>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <label htmlFor="audit-reason" className="block text-xs font-semibold text-slate-200">
                  Votre motif de décision (conservé dans le journal d&apos;audit)
                </label>
                <input
                  id="audit-reason"
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Expliquez brièvement pourquoi vous corrigez ou signalez..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500"
                />

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => submitDecision('accepted_fix')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Accepter la correction
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => submitDecision('flagged_for_review')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-400/10 px-4 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-400/20 disabled:opacity-60"
                  >
                    <Flag className="h-4 w-4" aria-hidden="true" />
                    Laisser à vérifier
                  </button>
                </div>
                {feedback && <p className="text-xs text-emerald-300">{feedback}</p>}
              </div>
            </div>
          )}

          {tab === 'sources' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  Règle de calcul exacte
                </p>
                <p className="mt-1 font-mono text-xs text-slate-200">{snapshot.formula}</p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400">
                    <tr>
                      <th className="px-3 py-2.5">Archive</th>
                      <th className="px-3 py-2.5">Impact (M)</th>
                      <th className="px-3 py-2.5">Statut</th>
                      <th className="px-3 py-2.5">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {snapshot.sources.map((src) => (
                      <tr key={src.id} className="bg-slate-900/50">
                        <td className="px-3 py-2 font-medium text-slate-100">
                          {src.title} <span className="text-slate-500">({src.year})</span>
                        </td>
                        <td className="px-3 py-2 font-mono text-emerald-300">
                          {src.impactPeopleMillions.toLocaleString('fr-FR')}
                        </td>
                        <td className="px-3 py-2">
                          {src.verified ? (
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                              Inclus
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-700/70 px-2 py-0.5 text-[11px] text-slate-300">
                              Exclu (éphémère)
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-slate-400">{src.sourceLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'journal' && (
            <div className="space-y-3">
              {snapshot.decisions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
                  Aucune décision enregistrée pour l&apos;instant. Allez dans l&apos;onglet{' '}
                  <button
                    type="button"
                    onClick={() => setTab('replay')}
                    className="font-semibold text-amber-300 underline"
                  >
                    Rejouer une anomalie
                  </button>{' '}
                  pour tester la traçabilité.
                </div>
              ) : (
                snapshot.decisions.map((d) => (
                  <article
                    key={d.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                          d.action === 'accepted_fix'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-400/15 text-amber-200'
                        }`}
                      >
                        {d.action === 'accepted_fix'
                          ? 'Correction acceptée'
                          : 'Laissée à vérifier'}
                      </span>
                      <time className="text-slate-500">
                        {new Date(d.createdAt).toLocaleString('fr-FR')}
                      </time>
                    </div>
                    <p className="mt-2 font-semibold text-slate-100">{d.anomalyLabel}</p>
                    <p className="mt-1 text-slate-300">
                      <span className="text-slate-400">Motif :</span> {d.reason}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-slate-400">
                      Avant : {d.initialValue.toLocaleString('fr-FR')} M → Après :{' '}
                      {d.correctedValue.toLocaleString('fr-FR')} M (écart {d.delta} M)
                    </p>
                  </article>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

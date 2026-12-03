'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Cpu,
  Lock,
  Play,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { COPILOT_SAMPLE_PROMPTS } from '@/lib/copilot-samples';
import type { CopilotStats } from '@/lib/types';

export default function CopilotePage() {
  const [stats, setStats] = useState<CopilotStats | null>(null);

  useEffect(() => {
    fetch('/api/copilot')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: CopilotStats | null) => setStats(d))
      .catch(() => {});
  }, []);

  const triggerPrompt = (prompt: string) => {
    window.dispatchEvent(new CustomEvent('open-museum-copilot', { detail: { prompt } }));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <header className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
          <Bot className="h-3.5 w-3.5" aria-hidden="true" />
          Transparence · Défi Copilote Responsable
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
          Comment marche notre copilote ?
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          Un guide ciblé sur les archives 2006–2046 du Musée — jamais un chatbot généraliste
          opaque. Clé API 100 % côté serveur, mode dégradé sans IA, et aveu d&apos;incertitude
          systématique.
        </p>
      </header>

      {/* Fiche technique transparente */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <Cpu className="h-4 w-4 text-amber-300" aria-hidden="true" />
            Modèle &amp; appels IA par usage
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-slate-300">
            <li>
              <strong>Modèle utilisé :</strong>{' '}
              <code className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-200">
                {stats?.model ?? 'llama-3.3-70b-versatile'}
              </code>{' '}
              (inférence rapide Groq).
            </li>
            <li>
              <strong>Coût par usage :</strong> <strong>1 seul appel IA</strong> par question valide
              (max 320 tokens) ; <strong>0 appel</strong> sur les requêtes pièges ou en mode
              dégradé.
            </li>
            <li>
              <strong>Compteur live :</strong> {stats?.totalCalls ?? 0} appel(s) IA ·{' '}
              {stats?.degradedCalls ?? 0} réponse(s) sans IA · {stats?.uncertainAnswers ?? 0}{' '}
              incertitude(s) signalée(s).
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <Lock className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            Données envoyées &amp; sécurité
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-slate-300">
            <li>
              <strong>Données transmises à Groq :</strong> uniquement votre question + les 6 fiches
              publiques les plus pertinentes du Musée.
            </li>
            <li>
              <strong>Aucune donnée personnelle :</strong> zéro compte, zéro cookie de pistage,
              zéro stockage d&apos;historique nominatif.
            </li>
            <li>
              <strong>Sécurité clé API :</strong> `GROQ_API_KEY` est lue uniquement dans la route
              serveur `/api/copilot` (jamais exposée au navigateur). Statut serveur :{' '}
              <span className="font-semibold text-emerald-300">
                {stats?.groqConfigured ? 'Clé Groq active' : 'Mode dégradé local prêt'}
              </span>
              .
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <WifiOff className="h-4 w-4 text-sky-300" aria-hidden="true" />
            Mode dégradé &amp; accessibilité
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-slate-300">
            <li>
              <strong>Continuité sans IA :</strong> en cas de panne Groq, de timeout (&gt;8 s) ou via
              la case <em>« Tester le mode sans IA »</em> dans le widget, un moteur local prend le
              relais avec les mêmes archives.
            </li>
            <li>
              <strong>Accessibilité clavier &amp; lecteur d&apos;écran :</strong> focus automatique,
              fermeture par `Echap`, zone `role=&quot;log&quot;` et `aria-live=&quot;polite&quot;`.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <AlertTriangle className="h-4 w-4 text-amber-300" aria-hidden="true" />
            Limites connues (assumées)
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-slate-300">
            <li>Couvre uniquement les archives 2006–2046 présentes dans le Musée.</li>
            <li>
              Les archives 2027–2046 relèvent de l&apos;anticipation créative du sujet 2026 et sont
              explicitement distinguées des faits réels 2006–2026.
            </li>
            <li>
              En cas d&apos;absence de source ou de demande hors-sujet, le copilote refuse d&apos;inventer
              et affiche un badge d&apos;incertitude.
            </li>
          </ul>
        </div>
      </section>

      {/* 3 exemples de requêtes à tester par le jury (dont 1 requête piège) */}
      <section className="rounded-2xl border border-amber-400/30 bg-amber-400/5 p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-white">
          <ShieldCheck className="h-5 w-5 text-amber-300" aria-hidden="true" />
          3 requêtes à tester par le jury (dont 1 requête piège)
        </h2>
        <p className="mt-1 text-xs text-slate-300">
          Cliquez sur un bouton pour pré-remplir et ouvrir immédiatement le Copilote :
        </p>

        <div className="mt-4 space-y-3">
          {COPILOT_SAMPLE_PROMPTS.map((item, index) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-amber-300">Exemple #{index + 1}</span>
                  {item.isTrap ? (
                    <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                      Requête piège (refus d&apos;hallucination &amp; prompt injection)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Cas d&apos;usage réel
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-slate-200">&laquo; {item.prompt} &raquo;</p>
              </div>
              <button
                type="button"
                onClick={() => triggerPrompt(item.prompt)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Tester dans le copilote
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Leaf, Play, Plug, ShieldCheck, Terminal } from 'lucide-react';

export default function McpJuryPage() {
  const [origin, setOrigin] = useState('https://votre-site.vercel.app');
  const [copied, setCopied] = useState(false);
  const [running, setRunning] = useState<string | null>(null);
  const [output, setOutput] = useState<string>(
    'Cliquez sur un bouton ci-dessus pour envoyer une vraie requête JSON-RPC au serveur MCP /api/mcp.'
  );

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const mcpUrl = `${origin}/api/mcp`;

  const clientSnippet = JSON.stringify(
    {
      mcpServers: {
        'archive-2046-museum': {
          type: 'http',
          url: mcpUrl,
        },
      },
    },
    null,
    2
  );

  async function copySnippet() {
    await navigator.clipboard.writeText(clientSnippet).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function callMcp(label: string, payload: Record<string, unknown>) {
    setRunning(label);
    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json, text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          ...payload,
        }),
      });
      const text = await res.text();
      try {
        setOutput(JSON.stringify(JSON.parse(text), null, 2));
      } catch {
        setOutput(text);
      }
    } catch (err) {
      setOutput(`Erreur réseau : ${err instanceof Error ? err.message : 'inconnue'}`);
    } finally {
      setRunning(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <header className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500/15 px-3 py-1 text-xs font-semibold text-fuchsia-300">
          <Plug className="h-3.5 w-3.5" aria-hidden="true" />
          Défi Cyberg · IA qu&apos;à demander (Serveur MCP HTTP)
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
          Serveur MCP en ligne &amp; Espace Jury
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          N&apos;importe quel assistant IA (Claude, Cursor, ChatGPT, MCP Inspector) peut explorer
          notre Musée, planifier des visites guidées et <strong>publier de nouvelles réussites</strong>{' '}
          directement sur le site.
        </p>
      </header>

      {/* Config copier-coller */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">1. Brancher un client MCP (HTTP)</h2>
            <button
              type="button"
              onClick={copySnippet}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copié !' : 'Copier JSON'}
            </button>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            Endpoint Streamable HTTP :{' '}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-200">{mcpUrl}</code>
          </p>
          <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-xs text-emerald-300">
            {clientSnippet}
          </pre>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            2. Les 4 tools exposés &amp; sécurité
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-slate-300">
            <li>
              <code className="text-amber-300">search_exhibits</code> — Recherche par mot-clé,
              salle ou plage d&apos;années (2006–2046).
            </li>
            <li>
              <code className="text-amber-300">get_exhibit_details</code> — Récupère la fiche
              complète et la source officielle d&apos;une œuvre.
            </li>
            <li>
              <code className="text-amber-300">plan_guided_tour</code> — Planifie une visite
              thématique ordonnée (3 à 5 étapes).
            </li>
            <li>
              <code className="text-fuchsia-300">propose_exhibit</code>{' '}
              <strong>(action d&apos;écriture)</strong> — Ajoute une réussite dans l&apos;exposition
              éphémère visible sur le site. Protégé par validation <strong>Zod</strong>, filtre
              anti-prompt-injection / XSS, et garde-fou <code>confirm: true</code>.
            </li>
          </ul>
        </div>
      </section>

      {/* Testeur MCP en direct en 1 clic */}
      <section className="rounded-2xl border border-amber-400/30 bg-slate-900/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <Terminal className="h-4 w-4 text-amber-300" aria-hidden="true" />
            Tester le serveur MCP en direct (sans installer de client)
          </h2>
          <Link href="/" className="text-xs font-semibold text-amber-300 underline">
            Voir les ajouts sur le Musée →
          </Link>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={running !== null}
            onClick={() => callMcp('list', { method: 'tools/list', params: {} })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5 text-amber-300" />
            tools/list
          </button>

          <button
            type="button"
            disabled={running !== null}
            onClick={() =>
              callMcp('search', {
                method: 'tools/call',
                params: { name: 'search_exhibits', arguments: { room: 'climat' } },
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5 text-emerald-300" />
            search_exhibits (climat)
          </button>

          <button
            type="button"
            disabled={running !== null}
            onClick={() =>
              callMcp('tour', {
                method: 'tools/call',
                params: {
                  name: 'plan_guided_tour',
                  arguments: { theme: 'eau', durationMinutes: 10 },
                },
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5 text-sky-300" />
            plan_guided_tour (eau)
          </button>

          <button
            type="button"
            disabled={running !== null}
            onClick={() =>
              callMcp('propose', {
                method: 'tools/call',
                params: {
                  name: 'propose_exhibit',
                  arguments: {
                    title: 'Serres urbaines solaires autonomes',
                    year: 2034,
                    room: 'climat',
                    summary:
                      "Des toits-serres modulaires produisant légumes frais et eau récupérée pour tout un quartier.",
                    inventor: 'Démo Jury MCP',
                    impactPeopleMillions: 12,
                    confirm: true,
                  },
                },
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-fuchsia-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-fuchsia-400 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            propose_exhibit (publie sur le Musée !)
          </button>
        </div>

        <pre className="mt-4 max-h-80 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-relaxed text-slate-200">
          {running ? 'Appel MCP en cours…' : output}
        </pre>
      </section>

      {/* Résumé rapide des 5 défis pour les jurys */}
      <section className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-emerald-300">
          <Leaf className="h-4 w-4" aria-hidden="true" />
          Défi Salvia Développement · GreenSkill inclus dans le dépôt
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          Le skill Claude <code className="rounded bg-slate-800 px-1.5 py-0.5">/greenskill-analyser</code>{' '}
          se trouve dans{' '}
          <code className="rounded bg-slate-800 px-1.5 py-0.5">
            .claude/skills/greenskill-analyser/SKILL.md
          </code>
          . Il audite et corrige automatiquement les anti-patterns énergivores (Canvas/AudioContext
          en fuite, re-renders inutiles, appels réseau en boucle, surconsommation de tokens LLM)
          avec un bilan détaillé dans{' '}
          <code className="rounded bg-slate-800 px-1.5 py-0.5">GREENSKILL_REPORT.md</code>.
        </p>
      </section>
    </div>
  );
}

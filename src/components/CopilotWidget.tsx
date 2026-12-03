'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Bot,
  Info,
  Send,
  WifiOff,
  X,
} from 'lucide-react';
import { COPILOT_SAMPLE_PROMPTS } from '@/lib/copilot-samples';
import type { CopilotResponse } from '@/lib/types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: 'groq' | 'degraded';
  uncertain?: boolean;
  calls?: number;
  cited?: CopilotResponse['citedExhibits'];
}

export function CopilotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [forceDegraded, setForceDegraded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        "Bonjour ! Je suis le Copilote Responsable de L'Archive 2046. Je réponds uniquement à partir de nos archives 2006–2046 et je signale toujours mes limites. Testez une requête ci-dessous !",
      mode: 'degraded',
      calls: 0,
    },
  ]);

  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpen = (evt: Event) => {
      setOpen(true);
      const custom = evt as CustomEvent<{ prompt?: string }>;
      if (custom.detail?.prompt) {
        setInput(custom.detail.prompt);
      }
    };
    window.addEventListener('open-museum-copilot', onOpen);
    return () => window.removeEventListener('open-museum-copilot', onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  async function sendQuestion(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, forceDegraded }),
      });
      const data = (await res.json()) as CopilotResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Erreur copilote');
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.answer,
          mode: data.mode,
          uncertain: data.uncertain,
          calls: data.stats.callsForThisRequest,
          cited: data.citedExhibits,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content:
            "Le serveur IA est momentanément indisponible. Vous pouvez continuer à explorer toutes les salles du Musée directement depuis la frise 2006–2046 ou activer le mode sans IA.",
          mode: 'degraded',
          uncertain: true,
          calls: 0,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ouvrir le Copilote Responsable du Musée"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 shadow-xl transition hover:bg-amber-300"
        >
          <Bot className="h-5 w-5" aria-hidden="true" />
          <span>Guide IA</span>
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="Copilote Responsable du Musée"
          className="fixed bottom-4 right-4 z-50 flex h-[540px] max-h-[85vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-300">
                <Bot className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-white">Copilote Responsable</h2>
                <Link
                  href="/copilote"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1 text-[11px] text-amber-300 underline hover:text-amber-200"
                >
                  <Info className="h-3 w-3" aria-hidden="true" />
                  Comment marche notre copilote ?
                </Link>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer le copilote"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Contrôle Mode Dégradé visible en 1 clic */}
          <div className="flex items-center justify-between border-b border-slate-800/80 bg-slate-900/90 px-4 py-2 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300">
              <input
                type="checkbox"
                checked={forceDegraded}
                onChange={(e) => setForceDegraded(e.target.checked)}
                className="h-3.5 w-3.5 accent-amber-400"
              />
              <WifiOff className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>Tester le mode sans IA (dégradé)</span>
            </label>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
              {forceDegraded ? '0 appel IA' : 'Groq serveur'}
            </span>
          </div>

          {/* 3 requêtes d'exemple cliquables (dont 1 piège) */}
          <div className="flex flex-wrap gap-1.5 border-b border-slate-800/80 bg-slate-950/40 px-4 py-2">
            {COPILOT_SAMPLE_PROMPTS.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={loading}
                onClick={() => sendQuestion(item.prompt)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  item.isTrap
                    ? 'border-amber-400/40 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20'
                    : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Zone de messages accessible lecteur d'écran */}
          <div
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            className="flex-1 space-y-3 overflow-y-auto p-4 text-xs"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-amber-400 font-medium text-slate-950'
                      : 'border border-slate-800 bg-slate-950/80 text-slate-200'
                  }`}
                >
                  {m.role === 'assistant' && m.uncertain && (
                    <div className="mb-1.5 inline-flex items-center gap-1 rounded bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                      <AlertCircle className="h-3 w-3" aria-hidden="true" />
                      Incertitude / limite signalée
                    </div>
                  )}
                  <p>{m.content}</p>
                  {m.cited && m.cited.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1 border-t border-slate-800 pt-1.5">
                      {m.cited.map((c) => (
                        <span
                          key={c.id}
                          className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-sky-300"
                        >
                          {c.year} · {c.title}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                {m.role === 'assistant' && m.mode && (
                  <span className="mt-1 px-1 text-[10px] text-slate-500">
                    {m.mode === 'groq'
                      ? `Groq IA · ${m.calls ?? 1} appel`
                      : `Mode dégradé local · ${m.calls ?? 0} appel IA`}
                  </span>
                )}
              </div>
            ))}
            {loading && (
              <p className="text-xs italic text-slate-400">Le copilote consulte les archives…</p>
            )}
            <div ref={endRef} />
          </div>

          {/* Formulaire */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="flex items-center gap-2 border-t border-slate-800 bg-slate-950 p-3"
          >
            <label htmlFor="copilot-input" className="sr-only">
              Votre question pour le copilote du musée
            </label>
            <input
              ref={inputRef}
              id="copilot-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Posez une question sur 2006–2046..."
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={loading || input.trim().length < 2}
              aria-label="Envoyer la question"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400 text-slate-950 transition hover:bg-amber-300 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}

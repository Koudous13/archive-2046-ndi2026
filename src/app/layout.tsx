import type { Metadata } from 'next';
import { CopilotWidget } from '@/components/CopilotWidget';
import { Navbar } from '@/components/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: "L'Archive 2046 — Musée des réussites de l'Humanité (2006–2046)",
  description:
    "Nuit de l'Info 2026 — Explorez les inventions, découvertes et réussites humaines entre 2006 et 2046 avant que vos souvenirs du futur ne s'effacent.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="flex min-h-screen flex-col antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-amber-400 focus:px-3 focus:py-2 focus:text-sm focus:font-bold focus:text-slate-950"
        >
          Aller au contenu principal
        </a>
        <Navbar />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <footer className="mt-12 border-t border-slate-800/80 bg-slate-950/80 py-6 text-center text-xs text-slate-400">
          <div className="mx-auto max-w-6xl px-4">
            L&apos;Archive 2046 · Équipe <strong>CHILL BREAKERS</strong> · La Nuit de l&apos;Info
            2026 (20ᵉ édition)
          </div>
        </footer>
        <CopilotWidget />
      </body>
    </html>
  );
}

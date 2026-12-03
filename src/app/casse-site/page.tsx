import { Gamepad2 } from 'lucide-react';
import { CasseSiteCanvas } from '@/components/CasseSiteCanvas';

export default function CasseSitePage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <header className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
          <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
          Défi Capgemini · Casse-site
        </span>
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
          Casse-Intox : brisez les fausses infos du futur
        </h1>
        <p className="text-sm text-slate-300">
          Chaque brique est une idée reçue qui brouille les archives 2006–2046. Cassez-la pour
          dévoiler la vraie réussite humaine !
        </p>
      </header>

      <CasseSiteCanvas />
    </div>
  );
}

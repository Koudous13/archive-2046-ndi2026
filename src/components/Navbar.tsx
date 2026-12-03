'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bot, Gamepad2, Landmark, Plug } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Le Musée', icon: Landmark },
  { href: '/copilote', label: 'Copilote', icon: Bot },
  { href: '/casse-site', label: 'Casse-Intox', icon: Gamepad2 },
  { href: '/mcp', label: 'MCP & Jury', icon: Plug },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg text-left transition hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30">
            <Landmark className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-white sm:text-base">
              L&apos;Archive 2046
            </span>
            <span className="hidden text-xs text-slate-400 sm:block">
              Musée des réussites · 2006–2046
            </span>
          </div>
        </Link>

        <nav aria-label="Navigation principale" className="flex items-center gap-1 sm:gap-1.5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition sm:px-3.5 sm:text-sm ${
                  active
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

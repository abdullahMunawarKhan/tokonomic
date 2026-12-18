const NAV_LINKS = [
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#five-levers', label: '5-Lever Engine' },
  { href: '#providers', label: 'Providers' },
] as const;

/** Glassmorphic sticky navigation shared across the landing page. */
export function NavBar() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#050a14]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <a href="#top" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 font-mono text-base font-bold text-slate-950">
            Tk
          </span>
          <span className="text-lg font-bold tracking-tight text-white">
            Toknomic
            <span className="ml-2 text-sm font-normal text-slate-400">by Meterline</span>
          </span>
        </a>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <a
          href="#live-audit"
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
        >
          Try Live Audit
          <span aria-hidden>→</span>
        </a>
      </div>
    </header>
  );
}

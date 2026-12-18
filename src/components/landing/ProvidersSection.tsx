import { Lock, ShieldCheck, Sigma } from 'lucide-react';

const PROVIDERS = ['OpenAI', 'Anthropic', 'Google', 'Mistral', 'DeepSeek', 'Groq'] as const;

const VALUE_CARDS = [
  {
    icon: Sigma,
    title: 'No Double-Counting',
    body: 'Each optimization applies only to the remaining spend left over from the previous layer.',
  },
  {
    icon: ShieldCheck,
    title: 'Strict Quality Floors',
    body: 'Never silently recommends a weaker model than your task guardrail allows.',
  },
  {
    icon: Lock,
    title: 'Privacy-First Sharing',
    body: 'Public /r/[slug] audit links strip personal emails and company names automatically.',
  },
] as const;

interface ProvidersSectionProps {
  id?: string;
}

export function ProvidersSection({ id = 'providers' }: ProvidersSectionProps) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-slate-200 bg-[#f8fafc] py-16 sm:py-20">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
            Verified Coverage
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            6 providers, 18 models, verified 2026 rates
          </h2>
          <p className="mt-3 text-base text-slate-600">3 tiers each · 18 models total</p>
        </div>

        <ul className="mt-8 flex flex-wrap gap-2.5">
          {PROVIDERS.map((provider) => (
            <li
              key={provider}
              className="inline-flex h-10 items-center rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm"
            >
              {provider}
            </li>
          ))}
        </ul>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {VALUE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{card.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{card.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

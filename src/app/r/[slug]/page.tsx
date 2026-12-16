import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ArrowLeft, CheckCircle2, FileCode2, Lock } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { calculateWorkloadOptimization } from '@/lib/cost-engine';
import { WorkloadIntakeResponseSchema } from '@/lib/schemas';
import { ReportUnlockForm } from '@/components/ReportUnlockForm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const report = await prisma.orm.public.AuditReport
    .where({ slug })
    .select('monthlySavings', 'annualSavings')
    .first();

  if (!report) notFound();

  const title = `Toknomic audit: ${formatUsd(report.monthlySavings)}/mo in projected savings`;
  const description = `This shared LLM cost audit estimates ${formatUsd(report.monthlySavings)} in monthly savings and ${formatUsd(report.annualSavings)} annually.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`/r/${encodeURIComponent(slug)}/opengraph-image`],
    },
  };
}

export default function SharedReportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-4 py-8 text-sm text-muted-foreground sm:px-6">
          Loading audit report…
        </main>
      }
    >
      <SharedReportContent params={params} />
    </Suspense>
  );
}

async function SharedReportContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const report = await prisma.orm.public.AuditReport
    .where({ slug })
    .select(
      'slug',
      // Used only to determine whether the private plan is unlocked; never rendered.
      'email',
      'currentMonthlySpend',
      'optimizedMonthlySpend',
      'monthlySavings',
      'annualSavings',
      'workloadLines'
    )
    .first();

  if (!report) {
    notFound();
  }

  const workloads = WorkloadIntakeResponseSchema.safeParse({
    lines: report.workloadLines,
  });
  if (!workloads.success) {
    console.error('Saved audit report contains invalid workload data:', workloads.error);
    throw new Error('This saved audit report contains invalid workload data.');
  }

  const summary = calculateWorkloadOptimization(workloads.data.lines);
  const savingsPercent =
    report.currentMonthlySpend > 0
      ? (report.monthlySavings / report.currentMonthlySpend) * 100
      : 0;
  const leadUnlocked = Boolean(report.email);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-slate-950 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              New Audit
            </Link>
            <span className="text-slate-600">|</span>
            <span className="font-bold tracking-tight">Toknomic Audit Report</span>
          </div>
          <span className="font-mono text-xs text-slate-400">
            ID: {report.slug}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs uppercase text-muted-foreground">
                Current monthly spend
              </p>
              <p className="mt-1 font-mono text-2xl font-bold">
                {formatUsd(report.currentMonthlySpend)}/mo
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs uppercase text-muted-foreground">
                Optimized monthly spend
              </p>
              <p className="mt-1 font-mono text-2xl font-bold">
                {formatUsd(report.optimizedMonthlySpend)}/mo
              </p>
            </CardContent>
          </Card>
          <Card className="border-emerald-500/40 bg-emerald-500/5">
            <CardContent className="pt-5">
              <p className="text-xs uppercase text-emerald-700 dark:text-emerald-400">
                Monthly savings
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-600">
                {formatUsd(report.monthlySavings)}/mo
              </p>
            </CardContent>
          </Card>
          <Card className="bg-slate-950 text-white">
            <CardContent className="pt-5">
              <p className="text-xs uppercase text-slate-400">
                Annualized savings ({savingsPercent.toFixed(0)}%)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-400">
                {formatUsd(report.annualSavings)}/yr
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Recommended architecture and workload breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {summary.lines.map((line) => (
              <div
                key={line.lineId}
                className="space-y-3 rounded-lg border border-border p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{line.label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {line.currentModel.name} →{' '}
                      <strong className="text-emerald-600">
                        {line.recommendedModel.name}
                      </strong>
                    </p>
                  </div>
                  <div className="text-right font-mono text-xs">
                    <p className="text-muted-foreground">
                      {formatUsd(line.currentMonthlyCost)} / mo
                    </p>
                    <p className="font-semibold text-emerald-600">
                      {formatUsd(line.optimizedMonthlyCost)} / mo
                    </p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">{line.reason}</p>
                {line.warnings.length > 0 && (
                  <ul className="list-inside list-disc space-y-1 text-xs text-amber-700 dark:text-amber-400">
                    {line.warnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-emerald-600/30">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileCode2 className="h-4 w-4 text-emerald-600" />
                4-Week Engineering Migration & Implementation Brief
              </CardTitle>
              <Badge variant={leadUnlocked ? 'default' : 'secondary'}>
                {leadUnlocked ? 'Unlocked' : 'Locked'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {leadUnlocked ? (
              <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                <div className="space-y-1.5 rounded-lg border border-border p-4">
                  <p className="font-semibold text-emerald-600">
                    Week 1: Shadow evals and prefix caching
                  </p>
                  <p className="text-muted-foreground">
                    Validate cache-hit assumptions against production traces before
                    changing models.
                  </p>
                </div>
                <div className="space-y-1.5 rounded-lg border border-border p-4">
                  <p className="font-semibold text-emerald-600">
                    Week 2: Shadow traffic and model right-sizing
                  </p>
                  <p className="text-muted-foreground">
                    Evaluate recommended models on representative traces before
                    cutting over production traffic.
                  </p>
                </div>
                <div className="space-y-1.5 rounded-lg border border-border p-4">
                  <p className="font-semibold text-emerald-600">
                    Week 3: Async batch migration
                  </p>
                  <p className="text-muted-foreground">
                    Move only latency-tolerant workloads to provider batch APIs and
                    confirm the applicable discount.
                  </p>
                </div>
                <div className="space-y-1.5 rounded-lg border border-border p-4">
                  <p className="font-semibold text-emerald-600">
                    Week 4: Committed-use routing
                  </p>
                  <p className="text-muted-foreground">
                    Confirm Meterline terms and validate projected committed-use
                    savings against actual routed traffic.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 rounded-lg border border-dashed border-border p-5">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Lock className="h-4 w-4 text-muted-foreground" />
                  Unlock the implementation plan
                </div>
                <ReportUnlockForm slug={report.slug} />
                <Button asChild size="sm" variant="outline">
                  <Link href="/">
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                    Run a new audit
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CalendarClock, CheckCircle2, Loader2, Save } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { type WorkloadLineInput } from '@/lib/schemas';
import { calculateWorkloadOptimization } from '@/lib/cost-engine';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface OptimizationDashboardProps {
  workloads: WorkloadLineInput[];
}

interface SaveReportOptions {
  workEmail?: string;
  priceDropAlertEnabled?: boolean;
  /** Navigate to the saved report once it is created (default true). */
  redirect?: boolean;
}

/** Configurable scheduling handoff for the high-savings Meterline review CTA. */
const METERLINE_BOOKING_URL = process.env.NEXT_PUBLIC_METERLINE_BOOKING_URL;

const LEVERS = [
  { key: 'downgrade', label: 'Model downgrade' },
  { key: 'caching', label: 'Prompt caching' },
  { key: 'batch', label: 'Batch pricing' },
  { key: 'routing', label: 'Complexity routing' },
  { key: 'meterlineDiscount', label: 'Meterline committed use' },
] as const;

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

function readErrorMessage(value: unknown): string | null {
  if (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof value.error === 'string'
  ) {
    return value.error;
  }
  return null;
}

export function OptimizationDashboard({
  workloads,
}: OptimizationDashboardProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [workEmail, setWorkEmail] = useState('');
  const [meterlineSavedSlug, setMeterlineSavedSlug] = useState<string | null>(
    null
  );
  const summary = useMemo(
    () =>
      workloads.length > 0
        ? calculateWorkloadOptimization(workloads)
        : null,
    [workloads]
  );
  const leverChartData = summary
    ? LEVERS.map(({ key, label }) => ({
        label,
        savings: summary.leverTotals[key],
      }))
    : [];

  const isAlreadyOptimal =
    summary !== null &&
    summary.lines.length > 0 &&
    summary.lines.every(
      (line) => line.recommendedModel.id === line.currentModel.id
    );
  const showPriceAlertSignup =
    summary !== null &&
    (summary.monthlySavings < 50 || isAlreadyOptimal);
  const showMeterlineReview =
    summary !== null &&
    summary.monthlySavings > 1000 &&
    !showPriceAlertSignup;

  async function saveReport(
    options: SaveReportOptions = {}
  ): Promise<string | null> {
    if (!workloads.length || isSaving) return null;

    const { redirect = true, ...payload } = options;
    setIsSaving(true);
    setSaveError(null);
    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workloads, ...payload }),
      });

      const body: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          readErrorMessage(body) ?? 'Unable to save this audit report.'
        );
      }

      if (
        typeof body !== 'object' ||
        body === null ||
        !('slug' in body) ||
        typeof body.slug !== 'string'
      ) {
        throw new Error('The report service returned an invalid response.');
      }

      if (redirect) {
        router.push(`/r/${encodeURIComponent(body.slug)}`);
      }
      return body.slug;
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Unable to save this audit report.'
      );
      return null;
    } finally {
      setIsSaving(false);
    }
  }

  function handleLeadSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void saveReport({
      workEmail: workEmail.trim(),
      priceDropAlertEnabled: showPriceAlertSignup,
    });
  }

  async function handleMeterlineSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const slug = await saveReport({
      workEmail: workEmail.trim(),
      redirect: false,
    });
    if (slug) {
      setMeterlineSavedSlug(slug);
    }
  }

  if (!summary) {
    return (
      <Card>
        <CardContent className="py-8 text-sm text-muted-foreground">
          Add a workload to see its cost estimate.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-sm text-muted-foreground">Current monthly spend</p>
            <p className="mt-1 font-mono text-2xl font-semibold">
              {formatUsd(summary.currentMonthlySpend)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-sm text-muted-foreground">Optimized monthly spend</p>
            <p className="mt-1 font-mono text-2xl font-semibold">
              {formatUsd(summary.optimizedMonthlySpend)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-emerald-500/40 bg-emerald-500/5">
          <CardContent className="pt-5">
            <p className="text-sm text-muted-foreground">Estimated monthly savings</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-emerald-600">
              {formatUsd(summary.monthlySavings)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-sm text-muted-foreground">Annualized savings</p>
            <p className="mt-1 font-mono text-2xl font-semibold">
              {formatUsd(summary.annualSavings)}
            </p>
            <p className="text-sm text-muted-foreground">
              {summary.savingsPercent.toFixed(1)}% of current spend
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Monthly savings by optimization lever</CardTitle>
        </CardHeader>
        <CardContent className="min-w-0 space-y-4">
          <div
            className="h-[340px] w-full min-w-0 overflow-hidden"
            role="img"
            aria-label="Bar chart showing monthly savings in US dollars for each optimization lever"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={leverChartData}
                layout="vertical"
                margin={{ top: 8, right: 20, bottom: 28, left: 0 }}
              >
                <CartesianGrid
                  horizontal={false}
                  stroke="currentColor"
                  strokeOpacity={0.15}
                />
                <XAxis
                  type="number"
                  tickFormatter={(value) => formatUsd(Number(value))}
                  tick={{ fill: 'currentColor', fontSize: 12 }}
                  axisLine={{ stroke: 'currentColor', strokeOpacity: 0.25 }}
                  tickLine={false}
                  label={{
                    value: 'Monthly savings (USD)',
                    position: 'insideBottom',
                    offset: -16,
                  }}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={165}
                  tick={{ fill: 'currentColor', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [
                    formatUsd(Number(value)),
                    'Monthly savings',
                  ]}
                />
                <Bar
                  dataKey="savings"
                  name="Monthly savings"
                  fill="#059669"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2">
            {leverChartData?.map(({ label, savings }) => (
              <div
                key={label}
                className="flex items-start justify-between gap-4 text-base"
              >
                <span className="min-w-0 break-words text-muted-foreground">{label}</span>
                <span className="shrink-0 font-mono">{formatUsd(savings)}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {summary.lines.map((line) => (
        <Card key={line.lineId}>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle>{line.label}</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  {line.currentModel.name} → {line.recommendedModel.name}
                </p>
              </div>
              <Badge variant="outline">{formatUsd(line.totalLineSavings)} saved / mo</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-base text-muted-foreground">{line.reason}</p>
            <div className="grid grid-cols-2 gap-2 text-base">
              <span className="text-muted-foreground">Current</span>
              <span className="text-right font-mono">
                {formatUsd(line.currentMonthlyCost)} / mo
              </span>
              <span className="text-muted-foreground">Optimized</span>
              <span className="text-right font-mono">
                {formatUsd(line.optimizedMonthlyCost)} / mo
              </span>
            </div>
            {line.warnings.length > 0 && (
              <ul className="list-inside list-disc space-y-1 text-sm text-amber-700 dark:text-amber-400">
                {line.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
            {line.topThreeOptions.length > 0 && (
              <div className="border-t pt-3">
                <p className="mb-2 text-sm font-medium">
                  Top eligible model options
                </p>
                <ul className="space-y-1.5">
                  {line.topThreeOptions.map((option) => (
                    <li
                      key={option.model.id}
                      className="rounded-md bg-muted/40 p-2"
                    >
                      <div className="flex flex-wrap justify-between gap-2 text-sm">
                        <span>
                          {option.model.name}
                          <span className="ml-1 text-muted-foreground">
                            ({option.qualityLabel})
                          </span>
                        </span>
                        <span className="font-mono">
                          {formatUsd(option.estimatedMonthlyCost)} / mo
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {option.tradeoff}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      {showMeterlineReview && (
        <Card className="border-emerald-500/60 bg-emerald-500/5">
          <CardHeader>
            <CardTitle>Significant savings: request a Meterline review</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-base">
              This workload is estimated to save {formatUsd(summary.monthlySavings)} per
              month. The estimate includes {formatUsd(summary.leverTotals.meterlineDiscount)} per
              month from Meterline&apos;s assumed 20% committed-use discount; actual
              eligibility and terms may vary.
            </p>
            {meterlineSavedSlug ? (
              <div className="space-y-3 rounded-md border border-emerald-500/40 bg-background/60 p-3">
                <p className="flex items-center gap-2 text-base font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Your Meterline review request is confirmed.
                </p>
                {METERLINE_BOOKING_URL ? (
                  <Button asChild className="w-full bg-emerald-600 text-white hover:bg-emerald-700">
                    <a
                      href={METERLINE_BOOKING_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <CalendarClock className="mr-2 h-4 w-4" />
                      Book 15-min Architecture Review
                    </a>
                  </Button>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    We&apos;ll follow up with a scheduling link shortly. Set{' '}
                    <code>NEXT_PUBLIC_METERLINE_BOOKING_URL</code> to offer instant
                    15-min architecture-review booking.
                  </p>
                )}
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href={`/r/${encodeURIComponent(meterlineSavedSlug)}`}>
                    Open your saved audit
                  </Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleMeterlineSubmit} className="space-y-2">
                <label htmlFor="meterline-work-email" className="text-base font-medium">
                  Work email
                </label>
                <input
                  id="meterline-work-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={workEmail}
                  onChange={(event) => setWorkEmail(event.target.value)}
                  className="h-11 w-full rounded-md border border-input bg-background px-3 text-base"
                  placeholder="you@company.com"
                />
                <Button type="submit" className="h-11 w-full text-base" disabled={isSaving}>
                  {isSaving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Save audit and request a Meterline review
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      )}

      {showPriceAlertSignup && (
        <Card className="border-sky-500/50 bg-sky-500/5">
          <CardHeader>
            <CardTitle>An honest read on this workload</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-base">
              {isAlreadyOptimal
                ? 'Your workloads already use their recommended models, so there is no model downgrade to push.'
                : `The estimated savings are ${formatUsd(summary.monthlySavings)} per month, so a sales call may not be worthwhile.`}
            </p>
            <p className="text-base text-muted-foreground">
              Save your audit with a work email to register a price-drop-alert
              preference. The preference is stored with the audit; automated
              price monitoring and alert delivery are not active yet.
            </p>
            <form onSubmit={handleLeadSubmit} className="space-y-2">
              <label htmlFor="price-alert-work-email" className="text-base font-medium">
                Work email
              </label>
              <input
                id="price-alert-work-email"
                type="email"
                autoComplete="email"
                required
                value={workEmail}
                onChange={(event) => setWorkEmail(event.target.value)}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-base"
                placeholder="you@company.com"
              />
              <Button type="submit" className="h-11 w-full text-base" disabled={isSaving}>
                {isSaving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save audit and register price-drop preference
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        <Button
          type="button"
          className="h-12 w-full bg-emerald-600 text-base text-white hover:bg-emerald-700"
          onClick={() => void saveReport()}
          disabled={isSaving}
        >
          {isSaving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          {isSaving ? 'Saving audit…' : 'Save and share this audit'}
        </Button>
        {saveError && (
          <p role="alert" className="text-sm text-destructive">
            {saveError}
          </p>
        )}
      </div>
    </div>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Save } from 'lucide-react';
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
  const summary = useMemo(
    () =>
      workloads.length > 0
        ? calculateWorkloadOptimization(workloads)
        : null,
    [workloads]
  );

  async function saveReport() {
    if (!workloads.length || isSaving) return;

    setIsSaving(true);
    setSaveError(null);
    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workloads }),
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

      router.push(`/r/${encodeURIComponent(body.slug)}`);
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Unable to save this audit report.'
      );
    } finally {
      setIsSaving(false);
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
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Current monthly spend</p>
            <p className="mt-1 font-mono text-xl font-semibold">
              {formatUsd(summary.currentMonthlySpend)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Optimized monthly spend</p>
            <p className="mt-1 font-mono text-xl font-semibold">
              {formatUsd(summary.optimizedMonthlySpend)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-emerald-500/40 bg-emerald-500/5">
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Estimated monthly savings</p>
            <p className="mt-1 font-mono text-xl font-semibold text-emerald-600">
              {formatUsd(summary.monthlySavings)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Annualized savings</p>
            <p className="mt-1 font-mono text-xl font-semibold">
              {formatUsd(summary.annualSavings)}
            </p>
            <p className="text-xs text-muted-foreground">
              {summary.savingsPercent.toFixed(1)}% of current spend
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Optimization breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {LEVERS.map(({ key, label }) => {
            const amount = summary.leverTotals[key];
            return (
              <div
                key={key}
                className="flex items-center justify-between gap-4 text-sm"
              >
                <span className="text-muted-foreground">{label}</span>
                <span className="font-mono">{formatUsd(amount)}</span>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {summary.lines.map((line) => (
        <Card key={line.lineId}>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle>{line.label}</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  {line.currentModel.name} → {line.recommendedModel.name}
                </p>
              </div>
              <Badge variant="outline">{formatUsd(line.totalLineSavings)} saved / mo</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">{line.reason}</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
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
              <ul className="list-inside list-disc space-y-1 text-xs text-amber-700 dark:text-amber-400">
                {line.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
            {line.topThreeOptions.length > 0 && (
              <div className="border-t pt-3">
                <p className="mb-2 text-xs font-medium">Eligible alternatives</p>
                <ul className="space-y-1.5">
                  {line.topThreeOptions.map((option) => (
                    <li
                      key={option.model.id}
                      className="flex flex-wrap justify-between gap-2 text-xs"
                    >
                      <span>
                        {option.model.name}
                        <span className="ml-1 text-muted-foreground">
                          ({option.qualityLabel})
                        </span>
                      </span>
                      <span className="font-mono">
                        {formatUsd(option.estimatedMonthlyCost)} / mo
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      <div className="space-y-2">
        <Button
          type="button"
          className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
          onClick={saveReport}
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

'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { MONTHLY_SPEND_BANDS } from '@/lib/schemas';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface ReportUnlockFormProps {
  slug: string;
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

export function ReportUnlockForm({ slug }: ReportUnlockFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [spendBand, setSpendBand] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/reports/${encodeURIComponent(slug)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workEmail: formData.get('workEmail'),
          companyName: formData.get('companyName') || undefined,
          roleTitle: formData.get('roleTitle') || undefined,
          spendBand: spendBand || undefined,
        }),
      });

      const body: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          readErrorMessage(body) ?? 'Unable to unlock this report.'
        );
      }

      if (
        typeof body !== 'object' ||
        body === null ||
        !('leadUnlocked' in body) ||
        body.leadUnlocked !== true
      ) {
        throw new Error('The report service returned an invalid response.');
      }

      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Unable to unlock this report.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Enter your work email to unlock the implementation plan.
      </p>
      <div className="space-y-1.5">
        <Label htmlFor="workEmail">Work email</Label>
        <Input
          id="workEmail"
          name="workEmail"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="companyName">Company (optional)</Label>
        <Input
          id="companyName"
          name="companyName"
          autoComplete="organization"
          maxLength={100}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="roleTitle">Role (optional)</Label>
        <Input
          id="roleTitle"
          name="roleTitle"
          autoComplete="organization-title"
          maxLength={80}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="spendBand">Monthly LLM spend (optional)</Label>
        <Select
          value={spendBand}
          onValueChange={setSpendBand}
        >
          <SelectTrigger id="spendBand" className="w-full">
            <SelectValue placeholder="Select a range" />
          </SelectTrigger>
          <SelectContent>
            {MONTHLY_SPEND_BANDS.map((band) => (
              <SelectItem key={band} value={band}>
                {band}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Unlocking…' : 'Unlock implementation plan'}
      </Button>
    </form>
  );
}

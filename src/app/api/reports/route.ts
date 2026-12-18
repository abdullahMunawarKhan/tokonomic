import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { prisma } from '@/lib/prisma';
import { CreateReportRequestSchema } from '@/lib/schemas';
import { calculateWorkloadOptimization } from '@/lib/cost-engine';
import { checkLeadRateLimit, getClientIp } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  try {
    let rateCheck: Awaited<ReturnType<typeof checkLeadRateLimit>>;
    try {
      rateCheck = await checkLeadRateLimit(getClientIp(req));
    } catch (error) {
      console.error('POST /api/reports rate limit error:', error);
      return NextResponse.json(
        { error: 'Report capture is temporarily unavailable.' },
        { status: 503 }
      );
    }

    if (!rateCheck.allowed) {
      const unavailable = rateCheck.reason === 'rate_limit_unavailable';
      return NextResponse.json(
        {
          error: unavailable
            ? 'Report capture is temporarily unavailable.'
            : 'Too many report requests. Please wait before trying again.',
        },
        {
          status: unavailable ? 503 : 429,
          ...(rateCheck.retryAfterSec
            ? { headers: { 'Retry-After': String(rateCheck.retryAfterSec) } }
            : {}),
        }
      );
    }

    const body = await req.json();
    const parsed = CreateReportRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Invalid report payload',
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const {
      workloads,
      companyName,
      workEmail,
      roleTitle,
      monthlySpendBand,
      priceDropAlertEnabled,
    } = parsed.data;
    const summary = calculateWorkloadOptimization(workloads);

    const report = await prisma.orm.public.AuditReport.create({
      slug: randomBytes(6).toString('base64url'),
      companyName: companyName ?? null,
      email: workEmail ?? null,
      role: roleTitle ?? null,
      monthlySpendBand: monthlySpendBand ?? null,
      priceDropAlertEnabled,
      currentMonthlySpend: summary.currentMonthlySpend,
      optimizedMonthlySpend: summary.optimizedMonthlySpend,
      monthlySavings: summary.monthlySavings,
      annualSavings: summary.annualSavings,
      downgradeSavings: summary.leverTotals.downgrade,
      cachingSavings: summary.leverTotals.caching,
      batchSavings: summary.leverTotals.batch,
      routingSavings: summary.leverTotals.routing,
      meterlineDiscount: summary.leverTotals.meterlineDiscount,
      workloadLines: workloads,
      recommendations: summary.lines.map((line) => ({
        lineId: line.lineId,
        label: line.label,
        recommendedModel: {
          id: line.recommendedModel.id,
          name: line.recommendedModel.name,
          provider: line.recommendedModel.provider,
          tier: line.recommendedModel.tier,
        },
        topThreeOptions: line.topThreeOptions.map((option) => ({
          modelId: option.model.id,
          modelName: option.model.name,
          provider: option.model.provider,
          tier: option.model.tier,
          estimatedMonthlyCost: option.estimatedMonthlyCost,
          qualityLabel: option.qualityLabel,
          tradeoff: option.tradeoff,
        })),
        reason: line.reason,
        warnings: line.warnings,
      })),
    });

    // Optional Resend email summary when workEmail is provided
    if (workEmail && process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const appUrl =
          process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
        const { error: emailError } = await resend.emails.send({
          from:
            process.env.RESEND_FROM_EMAIL ||
            'Toknomic by Meterline <onboarding@resend.dev>',
          to: workEmail,
          subject: `Your Toknomic LLM Cost Audit: Save $${Math.round(summary.annualSavings).toLocaleString()}/yr (${summary.savingsPercent.toFixed(0)}%)`,
          html: `
            <h2>Toknomic LLM Cost Audit Ready</h2>
            <p>We analyzed ${workloads.length} workload(s)${companyName ? ` for <strong>${companyName}</strong>` : ''}.</p>
            <ul>
              <li><strong>Current Spend:</strong> $${summary.currentMonthlySpend.toFixed(2)}/mo</li>
              <li><strong>Optimized Spend:</strong> $${summary.optimizedMonthlySpend.toFixed(2)}/mo</li>
              <li><strong>Projected Annual Savings:</strong> $${summary.annualSavings.toFixed(2)}/yr (${summary.savingsPercent.toFixed(1)}%)</li>
            </ul>
            <p><a href="${appUrl}/r/${report.slug}">Open your full interactive audit & implementation brief &rarr;</a></p>
          `,
        });

        // The Resend sandbox sender (onboarding@resend.dev) can only deliver to
        // the account owner's own address, so a live lead with any other email is
        // rejected. The SDK surfaces this in the response `error` field rather
        // than throwing, so log it as a warning and still return success — the
        // report is already saved and unlocked in the database.
        if (emailError) {
          console.warn(
            `Resend rejected the audit email to ${workEmail}; the report is still saved and unlocked:`,
            emailError
          );
        }
      } catch (error) {
        console.error('Failed to send audit report email:', error);
      }
    }

    return NextResponse.json({
      slug: report.slug,
      summary,
      leadUnlocked: Boolean(workEmail),
    });
  } catch (err) {
    console.error('POST /api/reports error:', err);
    return NextResponse.json(
      { error: 'Failed to save audit report' },
      { status: 500 }
    );
  }
}
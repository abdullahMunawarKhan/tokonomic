import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ReportUnlockRequestSchema } from '@/lib/schemas';
import { checkLeadRateLimit, getClientIp } from '@/lib/rate-limit';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  let rateCheck: Awaited<ReturnType<typeof checkLeadRateLimit>>;
  try {
    rateCheck = await checkLeadRateLimit(getClientIp(req));
  } catch (error) {
    console.error('PATCH /api/reports/[slug] rate limit error:', error);
    return NextResponse.json(
      { error: 'Report unlock is temporarily unavailable.' },
      { status: 503 }
    );
  }

  if (!rateCheck.allowed) {
    const unavailable = rateCheck.reason === 'rate_limit_unavailable';
    return NextResponse.json(
      {
        error: unavailable
          ? 'Report unlock is temporarily unavailable.'
          : 'Too many unlock requests. Please wait before trying again.',
      },
      {
        status: unavailable ? 503 : 429,
        ...(rateCheck.retryAfterSec
          ? { headers: { 'Retry-After': String(rateCheck.retryAfterSec) } }
          : {}),
      }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = ReportUnlockRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid lead details' },
      { status: 400 }
    );
  }

  try {
    const report = await prisma.orm.public.AuditReport
      .where({ slug })
      .select('slug')
      .first();

    if (!report) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    await prisma.orm.public.AuditReport.where({ slug }).update({
      email: parsed.data.workEmail,
      companyName: parsed.data.companyName || null,
      role: parsed.data.roleTitle || null,
      // Only overwrite the stored band when the visitor selected one.
      ...(parsed.data.spendBand
        ? { monthlySpendBand: parsed.data.spendBand }
        : {}),
    });

    return NextResponse.json({ slug, leadUnlocked: true });
  } catch (error) {
    console.error('PATCH /api/reports/[slug] error:', error);
    return NextResponse.json(
      { error: 'Unable to unlock report' },
      { status: 500 }
    );
  }
}

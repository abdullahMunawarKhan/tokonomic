import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

const UnlockSchema = z.object({
  workEmail: z.string().trim().email('Valid work email is required'),
  companyName: z.string().trim().max(100).optional(),
  roleTitle: z.string().trim().max(80).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const parsed = UnlockSchema.safeParse(body);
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

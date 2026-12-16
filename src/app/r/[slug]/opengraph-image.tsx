import { ImageResponse } from 'next/og';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';

export const alt = 'Toknomic LLM cost audit showing estimated monthly savings';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const report = await prisma.orm.public.AuditReport
    .where({ slug })
    .select('monthlySavings')
    .first();

  if (!report) notFound();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 64,
          backgroundColor: '#020617',
          color: '#f8fafc',
          fontFamily: 'Arial',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            fontSize: 26,
            fontWeight: 700,
            letterSpacing: 1,
          }}
        >
          <div
            style={{
              width: 16,
              height: 16,
              borderRadius: 8,
              backgroundColor: '#34d399',
            }}
          />
          TOKNOMIC
          <span style={{ color: '#94a3b8', fontSize: 18, fontWeight: 400 }}>
            BY METERLINE
          </span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            style={{
              color: '#94a3b8',
              fontSize: 28,
              letterSpacing: 2,
              textTransform: 'uppercase',
            }}
          >
            Estimated LLM cost savings
          </div>
          <div
            style={{
              color: '#34d399',
              fontSize: 104,
              fontWeight: 700,
              lineHeight: 1,
            }}
          >
            {formatUsd(report.monthlySavings)}
          </div>
          <div style={{ color: '#cbd5e1', fontSize: 32 }}>per month</div>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            borderTop: '1px solid #334155',
            paddingTop: 22,
            color: '#94a3b8',
            fontSize: 21,
          }}
        >
          <span>Deterministic, workload-based cost audit</span>
          <span>Shareable audit report</span>
        </div>
      </div>
    ),
    size
  );
}

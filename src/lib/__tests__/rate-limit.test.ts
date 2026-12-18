import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

let rateLimit: typeof import('../rate-limit');

beforeAll(async () => {
  vi.stubEnv('UPSTASH_REDIS_REST_URL', '');
  vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '');
  vi.stubEnv('NODE_ENV', 'test');
  vi.resetModules();
  rateLimit = await import('../rate-limit');
});

afterAll(() => {
  vi.unstubAllEnvs();
});

describe('API rate limits', () => {
  it('limits local parser requests to ten per IP in ten minutes', async () => {
    const ip = `parse-test-${Date.now()}`;

    for (let request = 0; request < 10; request += 1) {
      expect(await rateLimit.checkParseIpRateLimit(ip)).toEqual({
        allowed: true,
      });
    }

    expect(await rateLimit.checkParseIpRateLimit(ip)).toMatchObject({
      allowed: false,
      reason: 'ip_rate_limit',
    });
  });

  it('caps local parser reservations at the 4.50-dollar daily request budget', async () => {
    for (let request = 0; request < 900; request += 1) {
      expect(await rateLimit.reserveParseDailyBudget()).toEqual({
        allowed: true,
      });
    }

    expect(await rateLimit.reserveParseDailyBudget()).toMatchObject({
      allowed: false,
      reason: 'daily_budget_cap',
    });
  });

  it('limits local report and lead requests to ten per IP in ten minutes', async () => {
    const ip = `lead-test-${Date.now()}`;

    for (let request = 0; request < 10; request += 1) {
      expect(await rateLimit.checkLeadRateLimit(ip)).toEqual({
        allowed: true,
      });
    }

    expect(await rateLimit.checkLeadRateLimit(ip)).toMatchObject({
      allowed: false,
      reason: 'ip_rate_limit',
    });
  });

  it('fails closed for lead capture in production without shared Redis', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    expect(await rateLimit.checkLeadRateLimit('production-test')).toEqual({
      allowed: false,
      reason: 'rate_limit_unavailable',
    });
  });

  it('proves the daily cap keeps worst-case Gemini 2.5 Flash spend under five dollars', () => {
    const worstCaseDailySpend =
      rateLimit.MAX_DAILY_REQUESTS * rateLimit.WORST_CASE_COST_PER_REQ_USD;

    expect(worstCaseDailySpend).toBeLessThanOrEqual(5.0);
    expect(worstCaseDailySpend).toBeLessThan(5.0);
    // The budget divisor must over-estimate the real worst case so the cap is a
    // genuine ceiling; even that looser figure stays under $5/day.
    expect(rateLimit.WORST_CASE_COST_PER_REQ_USD).toBeLessThan(
      rateLimit.MAX_ESTIMATED_PARSE_COST_USD
    );
    expect(
      rateLimit.MAX_DAILY_REQUESTS * rateLimit.MAX_ESTIMATED_PARSE_COST_USD
    ).toBeLessThanOrEqual(5.0);
  });
});

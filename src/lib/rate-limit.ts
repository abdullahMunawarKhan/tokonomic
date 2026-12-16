import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const DAILY_CAP_USD = 4.5;
const ESTIMATED_PARSE_COST_USD = 0.002; // Gemini Flash structured parse cost

let redis: Redis | null = null;
let ipLimiter: Ratelimit | null = null;

if (
  process.env.UPSTASH_REDIS_REST_URL &&
  process.env.UPSTASH_REDIS_REST_TOKEN
) {
  redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });

  ipLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, '10 m'),
    prefix: 'tokonomic:ip',
  });
}

// Local dev fallback tracker
const memoryIpHits = new Map<string, { count: number; resetAt: number }>();
let memoryDailySpend = { date: '', usd: 0 };

export async function checkParseRateLimit(ip: string): Promise<{
  allowed: boolean;
  reason?: 'ip_rate_limit' | 'daily_budget_cap';
  retryAfterSec?: number;
}> {
  const todayKey = new Date().toISOString().slice(0, 10);

  if (redis && ipLimiter) {
    // 1. Check global daily spend cap first
    const spendKey = `tokonomic:daily_spend:${todayKey}`;
    const currentSpend = (await redis.get<number>(spendKey)) ?? 0;
    if (currentSpend + ESTIMATED_PARSE_COST_USD > DAILY_CAP_USD) {
      return { allowed: false, reason: 'daily_budget_cap', retryAfterSec: 3600 };
    }

    // 2. Check per-IP sliding window
    const { success, reset } = await ipLimiter.limit(ip);
    if (!success) {
      return {
        allowed: false,
        reason: 'ip_rate_limit',
        retryAfterSec: Math.max(1, Math.ceil((reset - Date.now()) / 1000)),
      };
    }

    // 3. Increment daily spend counter (26h TTL)
    await redis.incrbyfloat(spendKey, ESTIMATED_PARSE_COST_USD);
    await redis.expire(spendKey, 93600);
    return { allowed: true };
  }

  // Fallback for local testing without Upstash env vars
  if (memoryDailySpend.date !== todayKey) {
    memoryDailySpend = { date: todayKey, usd: 0 };
  }
  if (memoryDailySpend.usd + ESTIMATED_PARSE_COST_USD > DAILY_CAP_USD) {
    return { allowed: false, reason: 'daily_budget_cap', retryAfterSec: 3600 };
  }

  const now = Date.now();
  const entry = memoryIpHits.get(ip);
  if (!entry || entry.resetAt < now) {
    memoryIpHits.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
  } else if (entry.count >= 10) {
    return {
      allowed: false,
      reason: 'ip_rate_limit',
      retryAfterSec: Math.ceil((entry.resetAt - now) / 1000),
    };
  } else {
    entry.count += 1;
  }

  memoryDailySpend.usd += ESTIMATED_PARSE_COST_USD;
  return { allowed: true };
}
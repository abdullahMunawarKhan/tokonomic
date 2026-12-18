import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// ---------------------------------------------------------------------------
// Hard <$5.00/day Gemini 2.5 Flash spend cap
// ---------------------------------------------------------------------------
// The AI parser (POST /api/parse-workload) is the only endpoint that spends
// money per call, and it is gated by the atomic daily reservation below.
//
// Gemini 2.5 Flash standard pricing: $0.30 / 1M input tokens, $2.50 / 1M output.
//
// Worst-case tokens for a single parse request:
//   - user prompt:     1,500-char limit ≈ 450 input tokens (worst case ≈ 3.33 chars/token)
//   - system prompt:   catalog + rules, well under 1,000 input tokens → 1,000 ceiling
//   - maxOutputTokens: 800 output tokens (hard-coded in /api/parse-workload)
//   → ≤ 1,450 input tokens + 800 output tokens
//
// Worst-case cost per request:
//   1,450 / 1e6 * $0.30 + 800 / 1e6 * $2.50 = $0.000435 + $0.002 = $0.002435
//   → rounded up to a $0.0025/request ceiling, which is strictly below the
//     $0.005/request budget divisor used to size the cap.
//
// Daily hard bound:
//   900 requests/day * $0.0025 = $2.25/day   (real worst case)
//   900 requests/day * $0.0050 = $4.50/day   (budgeted ceiling)
// Both are strictly below the assignment's $5.00/day cap, so 900 requests/day
// is a hard upper bound.
// ---------------------------------------------------------------------------
const DAILY_PARSE_BUDGET_USD = 4.5;

/** Conservative ceiling on the real worst-case cost of one Gemini 2.5 Flash parse. */
export const WORST_CASE_COST_PER_REQ_USD = 0.0025;

/** Budget divisor used to size the cap; deliberately over-estimates the real worst case. */
export const MAX_ESTIMATED_PARSE_COST_USD = 0.005;

/** Atomic daily cap on paid parser calls (Upstash fixed window / in-memory fallback). */
export const MAX_DAILY_REQUESTS = Math.floor(
  DAILY_PARSE_BUDGET_USD / MAX_ESTIMATED_PARSE_COST_USD
); // 900

const REQUESTS_PER_IP_LIMIT = 10;
const IP_WINDOW_MS = 10 * 60 * 1000;

export type RateLimitDecision =
  | { allowed: true }
  | {
      allowed: false;
      reason:
        | 'ip_rate_limit'
        | 'daily_budget_cap'
        | 'rate_limit_unavailable';
      retryAfterSec?: number;
    };

let ipLimiter: Ratelimit | null = null;
let dailyParseLimiter: Ratelimit | null = null;
let leadLimiter: Ratelimit | null = null;

if (
  process.env.UPSTASH_REDIS_REST_URL &&
  process.env.UPSTASH_REDIS_REST_TOKEN
) {
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });

  ipLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(REQUESTS_PER_IP_LIMIT, '10 m'),
    prefix: 'tokonomic:parse:ip',
  });

  dailyParseLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.fixedWindow(MAX_DAILY_REQUESTS, '24 h'),
    prefix: 'tokonomic:parse:daily',
  });

  leadLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(REQUESTS_PER_IP_LIMIT, '10 m'),
    prefix: 'tokonomic:lead:ip',
  });
}

const memoryWindowHits = new Map<string, { count: number; resetAt: number }>();
let memoryDailyReservations = { date: '', count: 0 };

function isProductionWithoutRedis(): boolean {
  return process.env.NODE_ENV === 'production' && !ipLimiter;
}

function toDecision(
  success: boolean,
  resetAt: number,
  reason: 'ip_rate_limit' | 'daily_budget_cap'
): RateLimitDecision {
  return success
    ? { allowed: true }
    : {
        allowed: false,
        reason,
        retryAfterSec: Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)),
      };
}

function checkMemoryWindow(
  key: string,
  limit: number,
  windowMs: number,
  reason: 'ip_rate_limit'
): RateLimitDecision {
  const now = Date.now();
  const entry = memoryWindowHits.get(key);

  if (!entry || entry.resetAt <= now) {
    memoryWindowHits.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (entry.count >= limit) {
    return toDecision(false, entry.resetAt, reason);
  }

  entry.count += 1;
  return { allowed: true };
}

async function checkIpLimit(
  limiter: Ratelimit | null,
  prefix: string,
  ip: string
): Promise<RateLimitDecision> {
  if (limiter) {
    const { success, reset } = await limiter.limit(ip);
    return toDecision(success, reset, 'ip_rate_limit');
  }

  if (isProductionWithoutRedis()) {
    return { allowed: false, reason: 'rate_limit_unavailable' };
  }

  return checkMemoryWindow(
    `${prefix}:${ip}`,
    REQUESTS_PER_IP_LIMIT,
    IP_WINDOW_MS,
    'ip_rate_limit'
  );
}

export function getClientIp(request: Request): string {
  return (
    request.headers.get('x-real-ip')?.trim() ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

export function checkParseIpRateLimit(ip: string): Promise<RateLimitDecision> {
  return checkIpLimit(ipLimiter, 'parse', ip);
}

export async function reserveParseDailyBudget(): Promise<RateLimitDecision> {
  if (dailyParseLimiter) {
    const { success, reset } = await dailyParseLimiter.limit('global');
    return toDecision(success, reset, 'daily_budget_cap');
  }

  if (isProductionWithoutRedis()) {
    return { allowed: false, reason: 'rate_limit_unavailable' };
  }

  const today = new Date().toISOString().slice(0, 10);
  if (memoryDailyReservations.date !== today) {
    memoryDailyReservations = { date: today, count: 0 };
  }

  if (memoryDailyReservations.count >= MAX_DAILY_REQUESTS) {
    const resetAt =
      Date.parse(`${today}T00:00:00.000Z`) + 24 * 60 * 60 * 1000;
    return toDecision(false, resetAt, 'daily_budget_cap');
  }

  memoryDailyReservations.count += 1;
  return { allowed: true };
}

export function checkLeadRateLimit(ip: string): Promise<RateLimitDecision> {
  return checkIpLimit(leadLimiter, 'lead', ip);
}

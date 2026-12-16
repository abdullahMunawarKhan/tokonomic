import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const DAILY_PARSE_BUDGET_USD = 4.5;
const MAX_ESTIMATED_PARSE_COST_USD = 0.005;
const DAILY_PARSE_REQUEST_LIMIT = Math.floor(
  DAILY_PARSE_BUDGET_USD / MAX_ESTIMATED_PARSE_COST_USD
);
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
    limiter: Ratelimit.fixedWindow(DAILY_PARSE_REQUEST_LIMIT, '24 h'),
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

  if (memoryDailyReservations.count >= DAILY_PARSE_REQUEST_LIMIT) {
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

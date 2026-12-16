import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import {
  ParseWorkloadRequestSchema,
  LLMParseOutputSchema,
} from '@/lib/schemas';
import { MODEL_CATALOG } from '@/lib/models';
import {
  checkParseIpRateLimit,
  getClientIp,
  reserveParseDailyBudget,
  type RateLimitDecision,
} from '@/lib/rate-limit';

const PARSER_TIMEOUT_MS = 15_000;

function rateLimitResponse(
  check: Extract<RateLimitDecision, { allowed: false }>
) {
  const unavailable = check.reason === 'rate_limit_unavailable';
  const message =
    check.reason === 'daily_budget_cap'
      ? 'Daily AI parser budget reached. Please use the manual form below.'
      : check.reason === 'ip_rate_limit'
        ? 'Too many parse requests. Please wait a moment or use the manual form.'
        : 'AI parsing is temporarily unavailable. Please use the manual form.';

  return NextResponse.json(
    { error: message, fallbackToManual: true },
    {
      status: unavailable ? 503 : 429,
      ...(check.retryAfterSec
        ? { headers: { 'Retry-After': String(check.retryAfterSec) } }
        : {}),
    }
  );
}

const SYSTEM_PROMPT = `You are Toknomic's deterministic LLM workload parser.
Extract structured API workload lines from the user's plain-English description.

CRITICAL RULES:
1. Map every mentioned model ONLY to one of these exact canonical IDs:
${MODEL_CATALOG.map((m) => `   - "${m.id}" (${m.name} by ${m.provider})`).join('\n')}
2. If a user names an older/alias model (e.g. "GPT-4o", "Claude Sonnet", "Gemini Flash"), map it to the closest current equivalent in the list above and include "modelId" in "inferredFields".
3. Estimate reasonable defaults ONLY if omitted, and list every estimated field name in "inferredFields" (e.g. ["avgInputTokens", "avgOutputTokens", "repeatedPrefixPct", "batchablePct"]).
4. Classify "taskType" strictly as one of: "chat", "classification_extraction", "summarisation", "code_generation", "rag_qa", "agentic_multistep".
5. Classify "qualityRequirement" strictly as one of: "cheapest_that_works", "good_enough", "must_stay_frontier".
6. Output ONLY valid JSON matching:
{
  "workloads": [
    {
      "label": string,
      "modelId": string,
      "requestsPerMonth": number,
      "avgInputTokens": number,
      "avgOutputTokens": number,
      "taskType": string,
      "qualityRequirement": string,
      "repeatedPrefixPct": number,
      "batchablePct": number,
      "inferredFields": string[]
    }
  ],
  "confidenceNotes": string
}`;

export async function POST(req: NextRequest) {
  try {
    const ipRateCheck = await checkParseIpRateLimit(getClientIp(req));
    if (!ipRateCheck.allowed) {
      return rateLimitResponse(ipRateCheck);
    }

    const body = await req.json();
    const parsedReq = ParseWorkloadRequestSchema.safeParse(body);
    if (!parsedReq.success) {
      return NextResponse.json(
        {
          error: parsedReq.error.issues[0]?.message || 'Invalid workload text.',
          fallbackToManual: true,
        },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          error: 'GEMINI_API_KEY is not configured. Using manual input mode.',
          fallbackToManual: true,
        },
        { status: 503 }
      );
    }

    const budgetCheck = await reserveParseDailyBudget();
    if (!budgetCheck.allowed) {
      return rateLimitResponse(budgetCheck);
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      PARSER_TIMEOUT_MS
    );

    let rawText = '';
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            role: 'user',
            parts: [{ text: parsedReq.data.description }],
          },
        ],
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: 'application/json',
          temperature: 0.1,
          maxOutputTokens: 800,
          abortSignal: controller.signal,
          httpOptions: { timeout: PARSER_TIMEOUT_MS },
        },
      });
      rawText = response.text ?? '';
    } finally {
      clearTimeout(timeout);
    }

    const jsonOutput: unknown = JSON.parse(rawText);
    const validated = LLMParseOutputSchema.safeParse(jsonOutput);

    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            'AI parser returned an unrecognized model or format. Please review or enter manually.',
          fallbackToManual: true,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      workloads: validated.data.workloads.map((workload) => ({
        ...workload,
        id: randomUUID(),
      })),
      confidenceNotes: validated.data.confidenceNotes ?? null,
    });
  } catch (err) {
    const isAbort =
      err instanceof Error &&
      (err.name === 'AbortError' || err.name === 'TimeoutError');
    console.error('POST /api/parse-workload error:', err);
    return NextResponse.json(
      {
        error: isAbort
          ? 'AI parser timed out after 15 seconds. Please use the manual form.'
          : 'Unable to parse description automatically. Please use the manual form.',
        fallbackToManual: true,
      },
      { status: isAbort ? 504 : 500 }
    );
  }
}
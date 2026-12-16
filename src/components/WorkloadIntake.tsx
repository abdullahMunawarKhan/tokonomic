'use client';

import { useState } from 'react';
import {
  Sparkles,
  Plus,
  Trash2,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  MODEL_CATALOG,
  MODEL_MAP,
  type ModelSpec,
  type QualityRequirement,
  type TaskType,
} from '@/lib/models';
import {
  QualityRequirementSchema,
  TaskTypeSchema,
  WorkloadLineSchema,
  type WorkloadLineInput,
} from '@/lib/schemas';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface WorkloadIntakeProps {
  workloads: WorkloadLineInput[];
  onChange: (workloads: WorkloadLineInput[]) => void;
}

const ParseWorkloadSuccessSchema = z.object({
  workloads: z.array(WorkloadLineSchema).min(1).max(10),
  confidenceNotes: z.string().nullable().optional(),
});

const ParseWorkloadErrorSchema = z.object({
  error: z.string().optional(),
});

const SAMPLE_PRESETS = [
  {
    name: 'B2B SaaS Support Copilot',
    text: 'We handle 1.2M customer support chats a month on GPT-6.3 Astra with ~2,500 system/context input tokens and 350 output tokens. About 80% of the prompt prefix is static docs, and 20% of follow-ups can run async.',
  },
  {
    name: 'Legal Doc Classifier',
    text: 'Nightly pipeline extracting clauses from 400k contracts using Claude Opus 5.5 (4,000 input tokens, 300 output tokens). 100% batchable overnight, accuracy can use any strong extraction model.',
  },
  {
    name: 'Multi-Agent Coding Assistant',
    text: '850k developer coding requests/month on Claude Sonnet 5.5 (3,200 input, 900 output tokens). Must stay on frontier-grade reasoning models, 60% repeated repo context.',
  },
];

const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: 'Chat',
  classification_extraction: 'Classification & Extraction',
  summarisation: 'Summarisation',
  code_generation: 'Code Generation',
  rag_qa: 'RAG & Document Q&A',
  agentic_multistep: 'Agentic Multi-Step Workflows',
};

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  cheapest_that_works: 'Cheapest That Works (Max Savings)',
  good_enough: 'Good Enough Quality & Cost',
  must_stay_frontier: 'Must Stay Frontier (Strict Guardrail)',
};

// Group catalog models by provider for clean Select dropdowns
const MODELS_BY_PROVIDER = MODEL_CATALOG.reduce<Record<string, ModelSpec[]>>(
  (acc, model) => {
    if (!acc[model.provider]) acc[model.provider] = [];
    acc[model.provider].push(model);
    return acc;
  },
  {}
);

export function WorkloadIntake({ workloads, onChange }: WorkloadIntakeProps) {
  const [activeTab, setActiveTab] = useState<'ai' | 'manual'>('ai');
  const [description, setDescription] = useState(SAMPLE_PRESETS[0].text);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [confidenceNotes, setConfidenceNotes] = useState<string | null>(null);

  async function handleAiParse() {
    if (description.trim().length < 10) {
      setParseError('Please enter at least 10 characters describing your workload.');
      return;
    }

    setIsParsing(true);
    setParseError(null);
    setConfidenceNotes(null);

    try {
      const res = await fetch('/api/parse-workload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
      });

      const body: unknown = await res.json();

      if (!res.ok) {
        const errorBody = ParseWorkloadErrorSchema.safeParse(body);
        setParseError(
          (errorBody.success && errorBody.data.error) ||
            'Could not parse automatically. Switched to manual builder so you can configure directly.'
        );
        setActiveTab('manual');
        return;
      }

      const parsedResponse = ParseWorkloadSuccessSchema.safeParse(body);
      if (!parsedResponse.success) {
        setParseError(
          'AI parser returned invalid workload data. Please review or enter it manually.'
        );
        setActiveTab('manual');
        return;
      }

      onChange(parsedResponse.data.workloads);
      setConfidenceNotes(parsedResponse.data.confidenceNotes ?? null);
      setActiveTab('manual');
    } catch {
      setParseError(
        'Network error reaching AI parser. Switched to manual builder.'
      );
      setActiveTab('manual');
    } finally {
      setIsParsing(false);
    }
  }

  function updateLine<K extends keyof WorkloadLineInput>(
    id: string,
    field: K,
    value: WorkloadLineInput[K]
  ) {
    onChange(
      workloads.map((line) => {
        if (line.id !== id) return line;
        return {
          ...line,
          [field]: value,
          // Remove "Estimated" badge once the user manually edits that field
          inferredFields: (line.inferredFields || []).filter((f) => f !== field),
        };
      })
    );
  }

  function addLine() {
    if (workloads.length >= 10) return;
    const defaultModel = MODEL_CATALOG[0];
    const newLine: WorkloadLineInput = {
      id: `line-${Date.now()}`,
      label: `Workload #${workloads.length + 1}`,
      modelId: defaultModel.id,
      requestsPerMonth: 250_000,
      avgInputTokens: 1_500,
      avgOutputTokens: 300,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixPct: 40,
      batchablePct: 20,
      inferredFields: [],
    };
    onChange([...workloads, newLine]);
  }

  function removeLine(id: string) {
    if (workloads.length <= 1) return;
    onChange(workloads.filter((w) => w.id !== id));
  }

  function renderEstimatedBadge(line: WorkloadLineInput, fieldName: string) {
    if (!line.inferredFields?.includes(fieldName)) return null;
    return (
      <Badge
        variant="outline"
        className="ml-1.5 border-amber-500/40 bg-amber-500/10 px-1.5 py-0 text-[10px] font-medium text-amber-600 dark:text-amber-400"
      >
        Estimated
      </Badge>
    );
  }

  return (
    <Card className="border-slate-200/80 shadow-sm dark:border-slate-800">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-lg font-semibold tracking-tight">
            1. Define Your LLM Workloads
          </CardTitle>
          <Badge variant="secondary" className="font-mono text-xs">
            {workloads.length} {workloads.length === 1 ? 'Pipeline' : 'Pipelines'} Active
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'ai' | 'manual')}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="ai" className="gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Describe in Plain English
            </TabsTrigger>
            <TabsTrigger value="manual" className="gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Structured Builder ({workloads.length})
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: NATURAL-LANGUAGE AI PARSER */}
          <TabsContent value="ai" className="mt-4 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="nl-workload" className="text-sm font-medium">
                  Paste stack details, monthly request volumes, or rough token estimates
                </Label>
                <span className="font-mono text-xs text-muted-foreground">
                  {description.length} / 1,500
                </span>
              </div>
              <textarea
                id="nl-workload"
                rows={4}
                maxLength={1500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., 1M support tickets/mo on GPT-6.3 Astra, ~2k input tokens with an 800-token system prompt..."
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            {/* One-Click Presets */}
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Quick-fill sample workloads:
              </p>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_PRESETS.map((preset) => (
                  <Button
                    key={preset.name}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => {
                      setDescription(preset.text);
                      setParseError(null);
                    }}
                  >
                    {preset.name}
                  </Button>
                ))}
              </div>
            </div>

            <Button
              type="button"
              onClick={handleAiParse}
              disabled={isParsing || description.trim().length < 10}
              className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isParsing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Extracting Structured Workloads...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Parse Workload with AI
                </>
              )}
            </Button>
          </TabsContent>

          {/* TAB 2: STRUCTURED WORKLOAD BUILDER */}
          <TabsContent value="manual" className="mt-4 space-y-4">
            {parseError && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-xs">{parseError}</AlertDescription>
              </Alert>
            )}

            {confidenceNotes && (
              <Alert className="border-emerald-500/30 bg-emerald-500/5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <AlertDescription className="text-xs text-foreground">
                  <strong>AI Extraction Note:</strong> {confidenceNotes} Fields marked{' '}
                  <span className="font-semibold text-amber-600">Estimated</span> were
                  inferred—adjust any slider or number below.
                </AlertDescription>
              </Alert>
            )}

            <div className="space-y-4">
              {workloads.map((line, index) => (
                <div
                  key={line.id}
                  className="space-y-3 rounded-lg border border-border bg-muted/20 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1">
                      <Label className="text-xs text-muted-foreground">
                        Workload #{index + 1} Name
                      </Label>
                      <Input
                        value={line.label}
                        onChange={(e) => updateLine(line.id, 'label', e.target.value)}
                        className="mt-1 h-8 font-medium"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={workloads.length <= 1}
                      onClick={() => removeLine(line.id)}
                      className="mt-5 h-8 w-8 text-muted-foreground hover:text-destructive"
                      title="Remove workload"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Model & Task Row */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <Label className="text-xs">
                        Current Model
                        {renderEstimatedBadge(line, 'modelId')}
                      </Label>
                      <Select
                        value={line.modelId}
                        onValueChange={(value) => {
                          if (MODEL_MAP.has(value)) {
                            updateLine(line.id, 'modelId', value);
                          }
                        }}
                      >
                        <SelectTrigger className="mt-1 h-9 text-xs">
                          <SelectValue placeholder="Select model" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(MODELS_BY_PROVIDER).map(
                            ([provider, models]) => (
                              <SelectGroup key={provider}>
                                <SelectLabel>{provider}</SelectLabel>
                                {models.map((m) => (
                                  <SelectItem key={m.id} value={m.id} className="text-xs">
                                    {m.name} (${m.inputPer1M}/${m.outputPer1M})
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            )
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-xs">
                        Task Type
                        {renderEstimatedBadge(line, 'taskType')}
                      </Label>
                      <Select
                        value={line.taskType}
                        onValueChange={(value) => {
                          const taskType = TaskTypeSchema.safeParse(value);
                          if (taskType.success) {
                            updateLine(line.id, 'taskType', taskType.data);
                          }
                        }}
                      >
                        <SelectTrigger className="mt-1 h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(TASK_TYPE_LABELS).map(([key, label]) => (
                            <SelectItem key={key} value={key} className="text-xs">
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Quality Guardrail */}
                  <div>
                    <Label className="text-xs">
                      Quality Guardrail
                      {renderEstimatedBadge(line, 'qualityRequirement')}
                    </Label>
                    <Select
                      value={line.qualityRequirement}
                      onValueChange={(value) => {
                        const quality = QualityRequirementSchema.safeParse(value);
                        if (quality.success) {
                          updateLine(line.id, 'qualityRequirement', quality.data);
                        }
                      }}
                    >
                      <SelectTrigger className="mt-1 h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(QUALITY_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key} className="text-xs">
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Volume & Tokens Row */}
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <Label className="text-xs">
                        Requests / Mo
                        {renderEstimatedBadge(line, 'requestsPerMonth')}
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        value={line.requestsPerMonth}
                        onChange={(e) =>
                          updateLine(
                            line.id,
                            'requestsPerMonth',
                            Math.max(1, Number(e.target.value) || 0)
                          )
                        }
                        className="mt-1 h-8 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">
                        Input Tokens
                        {renderEstimatedBadge(line, 'avgInputTokens')}
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        value={line.avgInputTokens}
                        onChange={(e) =>
                          updateLine(
                            line.id,
                            'avgInputTokens',
                            Math.max(1, Number(e.target.value) || 0)
                          )
                        }
                        className="mt-1 h-8 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">
                        Output Tokens
                        {renderEstimatedBadge(line, 'avgOutputTokens')}
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        value={line.avgOutputTokens}
                        onChange={(e) =>
                          updateLine(
                            line.id,
                            'avgOutputTokens',
                            Math.max(1, Number(e.target.value) || 0)
                          )
                        }
                        className="mt-1 h-8 font-mono text-xs"
                      />
                    </div>
                  </div>

                  {/* Caching & Batch Percentages */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">
                          Repeated Prefix %
                          {renderEstimatedBadge(line, 'repeatedPrefixPct')}
                        </Label>
                        <span className="font-mono text-xs font-medium">
                          {line.repeatedPrefixPct}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={line.repeatedPrefixPct}
                        onChange={(e) =>
                          updateLine(
                            line.id,
                            'repeatedPrefixPct',
                            Number(e.target.value)
                          )
                        }
                        className="mt-1.5 h-1.5 w-full cursor-pointer accent-emerald-600"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">
                          Async Batchable %
                          {renderEstimatedBadge(line, 'batchablePct')}
                        </Label>
                        <span className="font-mono text-xs font-medium">
                          {line.batchablePct}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={line.batchablePct}
                        onChange={(e) =>
                          updateLine(line.id, 'batchablePct', Number(e.target.value))
                        }
                        className="mt-1.5 h-1.5 w-full cursor-pointer accent-emerald-600"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {workloads.length < 10 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addLine}
                className="w-full border-dashed"
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Add Another Workload Line
              </Button>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
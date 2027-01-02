/**
 * Verified API list prices (USD per 1M tokens) for the in-article API Cost Calculator.
 *
 * Rules:
 * - Core input/output rates are tied to published articles via `evidence` (validated read-only at build
 *   and render time by lib/api-cost-evidence.ts — no generated status file).
 * - Optional cached/long-context rates verified directly on official vendor pricing pages are dated via
 *   `checkedAt` alongside `vendorUrl`; `null` means unconfirmed (never estimated).
 * - Announced models without official pricing live in UNPRICED_MODELS and are never ranked.
 */

export type RateSet = {
  in: number
  cached: number | null
  out: number
}

export type PriceStep = RateSet & {
  /** UTC YYYY-MM-DD date from which this step applies, ascending. */
  from: string
}

export type LongRule =
  | { kind: "flat" }
  | { kind: "unstated" }
  | { kind: "tier"; at: number; inclusive: boolean; rates: RateSet }

export type Evidence = {
  file: string
  anchor: string
  has: readonly string[]
}

export type ContextLimits = {
  maxInput?: number | null
  maxOutput?: number | null
  maxCombined?: number | null
}

export type ApiModel = {
  id: string
  name: string
  vendor: string
  vendorUrl: string
  /** UTC YYYY-MM-DD when the list price was last verified. */
  checkedAt: string
  /** Optional localized deployment region qualifier (e.g., Alibaba International endpoint). */
  regionKey?: "alibabaIntl"
  limits: ContextLimits
  prices: readonly [PriceStep, ...PriceStep[]]
  long: LongRule
  /** Batch API multiplier on input & output (e.g. 0.5 = 50% off), or null if unconfirmed/unavailable. */
  batch: number | null
  /** Peak-hour multiplier when a vendor doubles rates during peak UTC windows (e.g. DeepSeek). */
  peakMultiplier?: number
  evidence: readonly Evidence[]
}

const START = "2026-01-01"
const flat: LongRule = { kind: "flat" }
const unstated: LongRule = { kind: "unstated" }
const one = (i: number, c: number | null, o: number): readonly [PriceStep] => [
  { from: START, in: i, cached: c, out: o },
]
const ev = (file: string, anchor: string, ...has: string[]): Evidence => ({ file, anchor, has })

const OPENAI = "https://developers.openai.com/api/docs/pricing"
const CLAUDE = "https://platform.claude.com/docs/en/about-claude/pricing"
const GOOGLE = "https://ai.google.dev/gemini-api/docs/pricing"
const XAI = "https://docs.x.ai/developers/pricing"
const DEEPSEEK = "https://api-docs.deepseek.com/quick_start/pricing"
const ALIBABA = "https://www.alibabacloud.com/help/en/model-studio/model-pricing"
const KIMI = "https://platform.kimi.ai/docs/pricing/chat"
const ZAI = "https://docs.z.ai/guides/overview/pricing"
const MINIMAX = "https://platform.minimax.io/docs/pricing/overview"
const MISTRAL = "https://docs.mistral.ai/models/mistral-large-4-0"

const OA_BATCH = ev("chatgpt-pricing", "The Batch API takes 50% off", "50%")
const CL_BATCH = ev("claude-pricing", "the Batch API takes 50% off both input and output", "50%")
const CL_FLAT = ev("claude-models-compared", "The others include the full 1M window at the standard rate")
const G_BATCH = ev("gemini-api-pricing", "Batch halves eligible token rates on supported models")
const X_BATCH = ev("grok-pricing", "<td>Batch API</td>", "20%")
const X_LONG = ev("grok-pricing", "from 200K tokens", "$4", "$12", "$0.50", "$1")
const K_BATCH = ev("kimi-api-pricing", "Batch inference is 40% off", "40%")
const K_FLAT = ev("kimi-api-pricing", "flat pay-as-you-go pricing with no tier by context length")
const DS_FLAT = ev("deepseek-v4", "no separate long-context surcharge")

export const API_MODELS: readonly ApiModel[] = [
  {
    id: "gpt-6-3-astra",
    name: "GPT-6.3 Astra",
    vendor: "OpenAI",
    vendorUrl: OPENAI,
    checkedAt: "2026-12-28",
    limits: { maxInput: 922_000, maxOutput: 128_000, maxCombined: 1_050_000 },
    prices: one(8, 0.4, 40),
    long: { kind: "tier", at: 272_000, inclusive: false, rates: { in: 16, cached: 0.8, out: 60 } },
    batch: 0.5,
    evidence: [
      ev("chatgpt-pricing", "GPT-6.3 Astra</strong>", "$8.00", "$40.00", "$0.40"),
      ev("ai-token-cost", "At the top sits GPT-6.3 Astra", "$16", "$60"),
      OA_BATCH,
    ],
  },
  {
    id: "gpt-6-2-sol",
    name: "GPT-6.2 Sol",
    vendor: "OpenAI",
    vendorUrl: OPENAI,
    checkedAt: "2026-12-28",
    limits: { maxInput: 922_000, maxOutput: 128_000, maxCombined: 1_050_000 },
    prices: one(2, 0.1, 10),
    long: { kind: "tier", at: 272_000, inclusive: false, rates: { in: 4, cached: 0.2, out: 15 } },
    batch: 0.5,
    evidence: [
      ev("gpt-6-2", "<td>GPT-6.2 Sol</td>", "$2.00", "$0.10", "$10.00", "$4.00", "$15.00"),
      OA_BATCH,
    ],
  },
  {
    id: "gpt-6-1-terra",
    name: "GPT-6.1 Terra",
    vendor: "OpenAI",
    vendorUrl: OPENAI,
    checkedAt: "2026-12-28",
    limits: { maxInput: 922_000, maxOutput: 128_000, maxCombined: 1_050_000 },
    prices: one(1, 0.05, 5),
    long: { kind: "tier", at: 272_000, inclusive: false, rates: { in: 2, cached: 0.1, out: 7.5 } },
    batch: 0.5,
    evidence: [ev("chatgpt-pricing", "GPT-6.1 Terra</strong>", "$1.00", "$5.00", "$0.05"), OA_BATCH],
  },
  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    vendor: "OpenAI",
    vendorUrl: OPENAI,
    checkedAt: "2026-12-28",
    limits: { maxInput: 922_000, maxOutput: 128_000, maxCombined: 1_050_000 },
    prices: one(0.1, 0.01, 0.5),
    long: { kind: "tier", at: 272_000, inclusive: false, rates: { in: 0.2, cached: 0.02, out: 0.75 } },
    batch: 0.5,
    evidence: [ev("chatgpt-pricing", "GPT-6 Luna</strong>", "$0.10", "$0.50"), OA_BATCH],
  },

  {
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    vendor: "Anthropic",
    vendorUrl: CLAUDE,
    checkedAt: "2026-12-22",
    limits: { maxCombined: 1_000_000, maxOutput: 128_000 },
    prices: one(8, 0.2, 40),
    long: flat,
    batch: 0.5,
    evidence: [ev("claude-models-compared", "<strong>Fable 5.2</strong>", "$8", "$40", "$0.20"), CL_FLAT, CL_BATCH],
  },
  {
    id: "claude-opus-5-6",
    name: "Claude Opus 5.6",
    vendor: "Anthropic",
    vendorUrl: CLAUDE,
    checkedAt: "2026-12-22",
    limits: { maxCombined: 1_000_000, maxOutput: 128_000 },
    prices: one(4, 0.2, 20),
    long: flat,
    batch: 0.5,
    evidence: [
      ev("claude-opus-5-6", "<td>Standard</td>", "$4", "$20"),
      ev("claude-opus-5-6", "<td>Cache read</td>", "$0.20"),
      ev("claude-opus-5-6", "<td>Batch API</td>", "$2", "$10"),
      CL_FLAT,
    ],
  },
  {
    id: "claude-sonnet-5-6",
    name: "Claude Sonnet 5.6",
    vendor: "Anthropic",
    vendorUrl: CLAUDE,
    checkedAt: "2026-12-22",
    limits: { maxCombined: 1_000_000, maxOutput: 128_000 },
    prices: one(2, 0.1, 10),
    long: flat,
    batch: 0.5,
    evidence: [ev("claude-models-compared", "<strong>Sonnet 5.6</strong>", "$2", "$10", "$0.10"), CL_FLAT, CL_BATCH],
  },
  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    vendor: "Anthropic",
    vendorUrl: CLAUDE,
    checkedAt: "2026-12-22",
    limits: { maxCombined: 1_000_000, maxOutput: 128_000 },
    prices: one(0.1, 0.01, 0.5),
    long: { kind: "tier", at: 100_000, inclusive: false, rates: { in: 0.5, cached: 0.05, out: 2.5 } },
    batch: 0.5,
    evidence: [
      ev("claude-models-compared", "<strong>Haiku 5.5</strong>", "$0.10", "$0.50", "$2.50", "$0.01", "$0.05"),
      CL_BATCH,
    ],
  },

  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    vendor: "Google",
    vendorUrl: GOOGLE,
    checkedAt: "2026-12-28",
    limits: { maxCombined: 1_048_576 },
    prices: one(4, 0.2, 20),
    long: flat,
    batch: 0.5,
    evidence: [
      ev("gemini-api-pricing", "<strong>Gemini 4 Carbon</strong>", "$4.00", "$20.00"),
      ev("gemini-api-pricing", "and Carbon have none"),
      G_BATCH,
    ],
  },
  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    vendor: "Google",
    vendorUrl: GOOGLE,
    checkedAt: "2026-12-28",
    limits: { maxCombined: 1_048_576, maxOutput: 65_536 },
    prices: one(3, 0.15, 15),
    long: unstated,
    batch: 0.5,
    evidence: [
      ev("gemini-4-neon", "On the API, Neon costs", "$3.00", "$15.00"),
      ev("gemini-4-neon", "- Cached input:", "$0.15"),
      ev("gemini-4-neon", "- Batch and Flex:", "$1.50", "$7.50"),
    ],
  },
  {
    id: "gemini-helium",
    name: "Gemini Helium",
    vendor: "Google",
    vendorUrl: GOOGLE,
    checkedAt: "2026-12-28",
    limits: { maxCombined: 1_048_576 },
    prices: one(1.5, 0.075, 7.5),
    long: unstated,
    batch: 0.5,
    evidence: [ev("gemini-api-pricing", "<strong>Gemini Helium</strong>", "$1.50", "$7.50"), G_BATCH],
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    vendor: "Google",
    vendorUrl: GOOGLE,
    checkedAt: "2026-12-28",
    limits: { maxCombined: 1_048_576, maxOutput: 65_536 },
    prices: one(1.5, 0.075, 7.5),
    long: flat,
    batch: 0.5,
    evidence: [
      ev("gemini-4-hydrogen", "flat across the whole 1M context", "$1.50", "$7.50"),
      ev("gemini-4-hydrogen", "cached input ($0.075)", "$0.075"),
      G_BATCH,
    ],
  },
  {
    id: "gemini-3-8-flash",
    name: "Gemini 3.8 Flash",
    vendor: "Google",
    vendorUrl: GOOGLE,
    checkedAt: "2026-12-28",
    limits: { maxInput: 1_048_576, maxOutput: 65_536 },
    prices: [
      { from: START, in: 0.75, cached: 0.075, out: 3.75 },
      { from: "2027-01-01", in: 1.5, cached: 0.15, out: 7.5 },
    ],
    long: unstated,
    batch: 0.5,
    evidence: [
      ev("gemini-api-pricing", "<strong>Gemini 3.8 Flash</strong>", "$1.50", "$7.50", "$0.75", "$3.75", "from Jan 1, 2027"),
      ev("gemini-4-hydrogen", "cached input ($0.075)", "$0.15"),
      G_BATCH,
    ],
  },
  {
    id: "gemini-3-5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    vendor: "Google",
    vendorUrl: GOOGLE,
    checkedAt: "2026-12-28",
    limits: { maxInput: 1_048_576, maxOutput: 65_536 },
    prices: one(0.3, 0.03, 2.5),
    long: unstated,
    batch: 0.5,
    evidence: [ev("gemini-4-hydrogen", "<strong>Gemini 3.5 Flash-Lite</strong>", "$0.30", "$2.50"), G_BATCH],
  },

  {
    id: "grok-5",
    name: "Grok 5 Beta",
    vendor: "xAI",
    vendorUrl: XAI,
    checkedAt: "2026-12-31",
    limits: { maxCombined: 576_000 },
    prices: one(2, 0.2, 6),
    long: { kind: "tier", at: 256_000, inclusive: true, rates: { in: 4, cached: 0.4, out: 12 } },
    batch: null,
    evidence: [
      ev("grok-5", "<strong>List price</strong>, prompt under 256K", "$2.00", "$0.20", "$6.00"),
      ev("grok-5", "<strong>List price</strong>, prompt of 256K or more", "$4.00", "$0.40", "$12.00"),
    ],
  },
  {
    id: "grok-4-7",
    name: "Grok 4.7",
    vendor: "xAI",
    vendorUrl: XAI,
    checkedAt: "2026-12-28",
    limits: { maxInput: 500_000, maxCombined: 500_000 },
    prices: one(2, 0.5, 6),
    long: { kind: "tier", at: 200_000, inclusive: true, rates: { in: 4, cached: 1, out: 12 } },
    batch: 0.8,
    evidence: [ev("grok-pricing", "<strong>grok-4.7</strong>", "$2.00", "$6.00"), X_LONG, X_BATCH],
  },
  {
    id: "grok-4-3",
    name: "Grok 4.3",
    vendor: "xAI",
    vendorUrl: XAI,
    checkedAt: "2026-12-28",
    limits: { maxInput: 1_000_000, maxCombined: 1_000_000 },
    prices: one(1.25, 0.2, 2.5),
    long: { kind: "tier", at: 200_000, inclusive: true, rates: { in: 2.5, cached: 0.4, out: 5 } },
    batch: 0.8,
    evidence: [
      ev("grok-pricing", "<strong>grok-4.3</strong>", "$1.25", "$2.50"),
      ev("grok-pricing", "Every xAI text model in the table doubles the same way"),
      X_BATCH,
    ],
  },

  {
    id: "deepseek-v4-1-flash",
    name: "DeepSeek V4.1 Flash",
    vendor: "DeepSeek",
    vendorUrl: DEEPSEEK,
    checkedAt: "2026-12-18",
    limits: { maxCombined: 1_000_000 },
    prices: one(0.15, 0.003, 0.6),
    long: flat,
    batch: null,
    peakMultiplier: 2,
    evidence: [
      ev("deepseek-v4", "<strong>V4.1-Flash</strong>, off-peak", "$0.15", "$0.003", "$0.60"),
      ev("deepseek-v4", "<strong>V4.1-Flash</strong>, peak", "$0.30", "$0.006", "$1.20"),
      DS_FLAT,
    ],
  },
  {
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    vendor: "DeepSeek",
    vendorUrl: DEEPSEEK,
    checkedAt: "2026-12-18",
    limits: { maxCombined: 1_000_000 },
    prices: one(0.66, 0.022, 1.98),
    long: flat,
    batch: null,
    peakMultiplier: 2,
    evidence: [
      ev("deepseek-v4", "<strong>V4-Pro</strong>, off-peak", "$0.66", "$0.022", "$1.98"),
      ev("deepseek-v4", "<strong>V4-Pro</strong>, peak", "$1.32", "$0.044", "$3.96"),
      DS_FLAT,
    ],
  },

  {
    id: "qwen4-max",
    name: "Qwen4-Max",
    vendor: "Alibaba",
    vendorUrl: ALIBABA,
    checkedAt: "2026-12-28",
    regionKey: "alibabaIntl",
    limits: { maxCombined: 1_000_000 },
    prices: one(1.5, 0.075, 4.5),
    long: flat,
    batch: null,
    evidence: [
      ev("qwen-4", "Qwen4-Max costs $1.50 per million input tokens", "$1.50", "$4.50"),
      ev("qwen-4", "lists cached input at", "$0.075"),
      ev("qwen-4", "Qwen4-Max keeps one rate up to 1M"),
    ],
  },
  {
    id: "qwen4-35b-a3b",
    name: "Qwen4-35B-A3B",
    vendor: "Alibaba",
    vendorUrl: ALIBABA,
    checkedAt: "2026-12-06",
    regionKey: "alibabaIntl",
    limits: {},
    prices: one(0.06, null, 0.36),
    long: unstated,
    batch: null,
    evidence: [ev("qwen-4", "<code>qwen4-35b-a3b</code>", "$0.06", "$0.36")],
  },

  {
    id: "kimi-k3-1-pro",
    name: "Kimi K3.1 Pro",
    vendor: "Moonshot AI",
    vendorUrl: KIMI,
    checkedAt: "2026-12-28",
    limits: { maxCombined: 1_048_576 },
    prices: one(2, 0.2, 10),
    long: flat,
    batch: 0.6,
    evidence: [ev("kimi-api-pricing", "<strong>kimi-k3.1-pro</strong>", "$2.00", "$0.20", "$10.00"), K_FLAT, K_BATCH],
  },
  {
    id: "kimi-k3",
    name: "Kimi K3",
    vendor: "Moonshot AI",
    vendorUrl: KIMI,
    checkedAt: "2026-12-28",
    limits: { maxCombined: 1_048_576 },
    prices: one(3, 0.3, 15),
    long: flat,
    batch: 0.6,
    evidence: [ev("kimi-api-pricing", "<strong>kimi-k3</strong>", "$3.00", "$0.30", "$15.00"), K_FLAT, K_BATCH],
  },

  {
    id: "glm-5-4",
    name: "GLM-5.4",
    vendor: "Z.ai",
    vendorUrl: ZAI,
    checkedAt: "2026-12-28",
    limits: { maxCombined: 1_000_000 },
    prices: one(1.4, 0.26, 4.4),
    long: unstated,
    batch: null,
    evidence: [ev("chinese-ai-models-compared", "a one-million-token context, at GLM-5.3", "$1.40", "$4.40")],
  },
  {
    id: "glm-5-3",
    name: "GLM-5.3",
    vendor: "Z.ai",
    vendorUrl: ZAI,
    checkedAt: "2026-12-28",
    limits: { maxCombined: 1_000_000 },
    prices: one(1.4, 0.26, 4.4),
    long: unstated,
    batch: null,
    evidence: [ev("what-is-glm-5-3", "The quickest way in is the standalone API", "$1.40", "$4.40", "$0.26")],
  },
  {
    id: "glm-5-3-flash",
    name: "GLM-5.3 Flash",
    vendor: "Z.ai",
    vendorUrl: ZAI,
    checkedAt: "2026-12-28",
    limits: { maxCombined: 1_000_000 },
    prices: one(0.15, 0.03, 0.5),
    long: unstated,
    batch: null,
    evidence: [ev("ai-token-cost", "Z.ai GLM-5.3 Flash</strong>", "$0.15", "$0.50")],
  },

  {
    id: "minimax-m3-1-flash",
    name: "MiniMax M3.1 Flash",
    vendor: "MiniMax",
    vendorUrl: MINIMAX,
    checkedAt: "2026-12-28",
    limits: { maxCombined: 1_000_000 },
    prices: one(0.15, 0.015, 0.6),
    long: unstated,
    batch: null,
    evidence: [ev("chinese-ai-models-compared", "MiniMax added M3.1 Flash at", "$0.15", "$0.60")],
  },
  {
    id: "mistral-large-4",
    name: "Mistral Large 4",
    vendor: "Mistral AI",
    vendorUrl: MISTRAL,
    checkedAt: "2026-12-28",
    limits: { maxCombined: 1_000_000 },
    prices: one(0.7, 0.07, 2.1),
    long: unstated,
    batch: null,
    evidence: [ev("ai-token-cost", "<strong>Mistral Large 4</strong>", "$0.70", "$2.10")],
  },
]

/** Announced models without published API pricing. Shown as unpriced, never ranked or estimated. */
export const UNPRICED_MODELS: readonly {
  id: string
  name: string
  siblingName: string
  evidence: Evidence
}[] = []

export type WorkloadId = "support" | "rag" | "coding" | "batch"
export type Workload = {
  requests: number
  inTok: number
  outTok: number
  cachePct: number
  batch: boolean
}

export const WORKLOADS: Record<WorkloadId, Workload> = {
  support: { requests: 300_000, inTok: 800, outTok: 300, cachePct: 0, batch: false },
  rag: { requests: 100_000, inTok: 20_500, outTok: 1_400, cachePct: 0, batch: false },
  coding: { requests: 600, inTok: 50_000, outTok: 5_000, cachePct: 85, batch: false },
  batch: { requests: 100_000, inTok: 3_000, outTok: 500, cachePct: 0, batch: true },
}

export type ApiCostPresetId =
  | "chinese"
  | "grok"
  | "qwen"
  | "open"
  | "gemini"
  | "openai"
  | "deepseek"
  | "kimi"
  | "general"
  | "grok-vs-gemini"
  | "grok-vs-chatgpt"
  | "grok-vs-claude"

export type ApiCostPreset = {
  models: readonly string[]
  baseline: string
  workload: WorkloadId
  unpriced?: string
  /** True only when the article compares engines directly included in the free scan (ChatGPT / Gemini). */
  directBridgeHook?: boolean
}

const A = "gpt-6-3-astra"

export const API_COST_PRESETS: Record<ApiCostPresetId, ApiCostPreset> = {
  chinese: {
    models: ["deepseek-v4-1-flash", "deepseek-v4-pro", "qwen4-max", "glm-5-4", "kimi-k3-1-pro", "minimax-m3-1-flash", A],
    baseline: A,
    workload: "support",
  },
  grok: {
    models: ["grok-5", "grok-4-7", "gpt-6-2-sol", "claude-sonnet-5-6", "gemini-helium", "deepseek-v4-1-flash", A],
    baseline: A,
    workload: "support",
  },
  qwen: {
    models: ["qwen4-max", "deepseek-v4-pro", "glm-5-4", "kimi-k3-1-pro", "gpt-6-2-sol", "claude-opus-5-6", A],
    baseline: A,
    workload: "coding",
  },
  open: {
    models: ["qwen4-35b-a3b", "glm-5-3-flash", "deepseek-v4-1-flash", "minimax-m3-1-flash", "mistral-large-4", "kimi-k3-1-pro", A],
    baseline: A,
    workload: "rag",
  },
  gemini: {
    models: ["gemini-3-5-flash-lite", "gemini-3-8-flash", "gemini-helium", "gemini-4-hydrogen", "gemini-4-neon", "gpt-6-2-sol", "gemini-4-carbon"],
    baseline: "gemini-4-carbon",
    workload: "support",
    directBridgeHook: true,
  },
  openai: {
    models: ["gpt-6-luna", "gpt-6-1-terra", "gpt-6-2-sol", "claude-sonnet-5-6", "gemini-helium", "grok-4-7", A],
    baseline: A,
    workload: "coding",
    directBridgeHook: true,
  },
  deepseek: {
    models: ["deepseek-v4-1-flash", "deepseek-v4-pro", "gpt-6-luna", "claude-haiku-5-5", "glm-5-3-flash", "gemini-3-5-flash-lite", A],
    baseline: A,
    workload: "coding",
  },
  kimi: {
    models: ["kimi-k3-1-pro", "kimi-k3", "deepseek-v4-pro", "glm-5-3", "gpt-6-2-sol", "claude-sonnet-5-6", A],
    baseline: A,
    workload: "coding",
  },
  general: {
    models: ["gpt-6-luna", "claude-haiku-5-5", "deepseek-v4-1-flash", "mistral-large-4", "gpt-6-2-sol", "claude-sonnet-5-6", A],
    baseline: A,
    workload: "support",
  },
  "grok-vs-gemini": {
    models: ["grok-4-7", "grok-5", "gemini-helium", "gemini-4-neon", "gemini-4-carbon"],
    baseline: "gemini-4-neon",
    workload: "coding",
    directBridgeHook: true,
  },
  "grok-vs-chatgpt": {
    models: ["grok-4-7", "grok-5", "gpt-6-luna", "gpt-6-2-sol", A],
    baseline: "gpt-6-2-sol",
    workload: "coding",
    directBridgeHook: true,
  },
  "grok-vs-claude": {
    models: ["grok-4-7", "grok-5", "claude-sonnet-5-6", "claude-opus-5-6", "claude-fable-5-2"],
    baseline: "claude-opus-5-6",
    workload: "coding",
  },
}

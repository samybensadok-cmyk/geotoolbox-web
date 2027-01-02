import type { Post } from "./content"
import type { ApiCostPresetId } from "./api-cost-data"

/**
 * In-article API Cost Calculator placements. Injected at render time — never written into MDX.
 * Each key maps `<locale>/<slug>` to the exact H2 the calculator renders directly before.
 */
export type ApiCostPlacement = {
  preset: ApiCostPresetId
  highlight?: string
  beforeHeading: string
}

export const API_COST_PLACEMENTS: Record<string, ApiCostPlacement> = {
  "en/chinese-ai-models-compared": {
    preset: "chinese",
    beforeHeading: "DeepSeek, Qwen, GLM, and Kimi: The Big Four",
  },
  "fr/ia-chinoise": {
    preset: "chinese",
    beforeHeading: "DeepSeek, Qwen, GLM et Kimi : le Big Four",
  },
  "es/ia-china": {
    preset: "chinese",
    beforeHeading: "DeepSeek, Qwen, GLM y Kimi: los cuatro grandes",
  },
  "de/chinesische-ki": {
    preset: "chinese",
    beforeHeading: "DeepSeek, Qwen, GLM und Kimi: die großen Vier",
  },
  "en/grok-5": {
    preset: "grok",
    highlight: "grok-5",
    beforeHeading: "Grok 5 Pricing and Access: Will It Be Free?",
  },
  "fr/grok-5": {
    preset: "grok",
    highlight: "grok-5",
    beforeHeading: "Prix et accès à Grok 5 : sera-t-il gratuit ?",
  },
  "de/grok-5": {
    preset: "grok",
    highlight: "grok-5",
    beforeHeading: "Was kostet Grok 5?",
  },
  "es/grok-5": {
    preset: "grok",
    highlight: "grok-5",
    beforeHeading: "¿Cuánto cuesta Grok 5?",
  },
  "en/grok-vs-gemini": {
    preset: "grok-vs-gemini",
    highlight: "grok-4-7",
    beforeHeading: "Pricing and Plans",
  },
  "en/grok-vs-chatgpt": {
    preset: "grok-vs-chatgpt",
    highlight: "grok-4-7",
    beforeHeading: "Pricing and Plans",
  },
  "fr/grok-ou-gemini": {
    preset: "grok-vs-gemini",
    highlight: "grok-4-7",
    beforeHeading: "Tarifs et formules",
  },
  "es/grok-vs-gemini": {
    preset: "grok-vs-gemini",
    highlight: "grok-4-7",
    beforeHeading: "Precios y planes",
  },
  "fr/grok-ou-chatgpt": {
    preset: "grok-vs-chatgpt",
    highlight: "grok-4-7",
    beforeHeading: "Tarifs et forfaits",
  },
  "de/grok-vs-chatgpt": {
    preset: "grok-vs-chatgpt",
    highlight: "grok-4-7",
    beforeHeading: "Preise und Tarife",
  },
  "en/grok-vs-claude": {
    preset: "grok-vs-claude",
    highlight: "grok-4-7",
    beforeHeading: "Pricing and Plans",
  },
  "de/grok-vs-claude": {
    preset: "grok-vs-claude",
    highlight: "grok-4-7",
    beforeHeading: "Was Grok und Claude in Deutschland kosten",
  },
  "fr/grok-vs-claude": {
    preset: "grok-vs-claude",
    highlight: "grok-4-7",
    beforeHeading: "Combien coûtent Grok et Claude en France ?",
  },
  "es/grok-vs-claude": {
    preset: "grok-vs-claude",
    highlight: "grok-4-7",
    beforeHeading: "Cuánto cuestan Grok y Claude",
  },
  "es/grok-vs-chatgpt": {
    preset: "grok-vs-chatgpt",
    highlight: "grok-4-7",
    beforeHeading: "Cuánto cuestan en España y en México",
  },
  "en/qwen-4": {
    preset: "qwen",
    highlight: "qwen4-max",
    beforeHeading: "How to Use Qwen4-Max Today",
  },
  "fr/qwen-4": {
    preset: "qwen",
    highlight: "qwen4-max",
    beforeHeading: "Comment utiliser Qwen4-Max aujourd'hui",
  },
  "de/qwen-4": {
    preset: "qwen",
    highlight: "qwen4-max",
    beforeHeading: "So nutzt du Qwen4-Max heute",
  },
  "en/best-open-source-llms": {
    preset: "open",
    beforeHeading: "Which Open Model for Which Job",
  },
  "de/beste-open-source-llms": {
    preset: "open",
    beforeHeading: "Welches offene Modell für welche Aufgabe",
  },
  "en/gemini-api-pricing": {
    preset: "gemini",
    highlight: "gemini-helium",
    beforeHeading: "Standard, Batch, Flex, and Priority: The Four Service Tiers",
  },
  "en/gemini-4-hydrogen": {
    preset: "gemini",
    highlight: "gemini-4-hydrogen",
    beforeHeading: "How Good Is Gemini 4 Hydrogen? Google vs Independent Benchmarks",
  },
  "fr/gemini-4-hydrogen": {
    preset: "gemini",
    highlight: "gemini-4-hydrogen",
    beforeHeading: "Que vaut Gemini 4 Hydrogen ? Benchmarks de Google et tests indépendants",
  },
  "es/gemini-4-hydrogen": {
    preset: "gemini",
    highlight: "gemini-4-hydrogen",
    beforeHeading: "¿Es bueno Gemini 4 Hydrogen? Benchmarks de Google frente a pruebas independientes",
  },
  "en/gemini-4-neon": {
    preset: "gemini",
    highlight: "gemini-4-neon",
    beforeHeading: "Gemini 4 Neon Benchmarks: Google's Claims vs Independent Boards Today",
  },
  "en/gpt-6-2": {
    preset: "openai",
    highlight: "gpt-6-2-sol",
    beforeHeading: "Where You Can Use GPT-6.2",
  },
  "en/deepseek-v4": {
    preset: "deepseek",
    highlight: "deepseek-v4-1-flash",
    beforeHeading: "How to Access V4: App, API, or Self-Host",
  },
  "es/deepseek-v4": {
    preset: "deepseek",
    highlight: "deepseek-v4-1-flash",
    beforeHeading: "Cómo acceder a V4: app, API o autoalojamiento",
  },
  "en/kimi-api-pricing": {
    preset: "kimi",
    highlight: "kimi-k3-1-pro",
    beforeHeading: "What the Bill Looks Like",
  },
  "en/ai-token-cost": {
    preset: "general",
    beforeHeading: "How to Estimate Your Monthly AI Bill",
  },
}

/** Exact cta_ref identifier accepted by signup provenance (validated <=64 chars & unique at build time). */
export function apiCostAttributionRef(locale: string, slug: string): string {
  return `blog-widget:api-cost:${locale.toLowerCase()}:${slug.toLowerCase()}`
}

/** Env kill-switch: API_COST_CALC_DISABLED_SLUGS="en/grok-5,qwen-4" or "*". Takes effect on redeploy. */
export function isApiCostDisabledByEnv(locale: string, slug: string): boolean {
  const raw = typeof process !== "undefined" ? process.env.API_COST_CALC_DISABLED_SLUGS ?? "" : ""
  if (!raw.trim()) return false
  const blocked = new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  )
  return blocked.has("*") || blocked.has(`${locale}/${slug}`.toLowerCase()) || blocked.has(slug.toLowerCase())
}

const ADJACENT = /<(ArticleWidget|ClaudeConnectorCard|BrandBattleWidget|InlineCta|ApiCostCalculator|[A-Z][A-Za-z]*Widget)\b/

function nearestNonBlank(lines: string[], start: number, dir: -1 | 1): string {
  let i = start + dir
  while (i >= 0 && i < lines.length && lines[i].trim() === "") i += dir
  return lines[i] ?? ""
}

export function injectApiCostCalculator(
  post: Pick<Post, "slug" | "locale">,
  source: string,
  opts?: { ignoreEnvKillSwitch?: boolean }
): { source: string; injected: boolean; preset?: ApiCostPresetId } {
  if (!opts?.ignoreEnvKillSwitch && isApiCostDisabledByEnv(post.locale, post.slug)) {
    return { source, injected: false }
  }
  const p = API_COST_PLACEMENTS[`${post.locale}/${post.slug}`]
  if (!p || /<(ApiCostCalculator|ClaudeConnectorCard|BrandBattleWidget)\b/.test(source)) {
    return { source, injected: false }
  }
  const lines = source.split("\n")
  let inFence = false
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith("```")) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const m = /^##\s+(.+?)\s*$/.exec(lines[i])
    if (!m || m[1] !== p.beforeHeading) continue
    if (ADJACENT.test(nearestNonBlank(lines, i, -1)) || ADJACENT.test(nearestNonBlank(lines, i, 1))) {
      return { source, injected: false }
    }
    const hl = p.highlight ? ` highlight="${p.highlight}"` : ""
    const out = [...lines]
    out.splice(i, 0, "", `<ApiCostCalculator preset="${p.preset}"${hl} />`, "")
    return { source: out.join("\n"), injected: true, preset: p.preset }
  }
  return { source, injected: false }
}

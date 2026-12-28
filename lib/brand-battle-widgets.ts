import type { Post } from "./content"

/**
 * In-article Brand Battle widget placements (2026-12-27).
 * Injected at render time (like lib/article-widgets.ts), never written into MDX, so there is
 * no content diff and no `updated:` bump. Each placement maps `<locale>/<slug>` to the exact H2
 * it renders directly before (immediately after the post's comparison summary table).
 * scripts/check-article-widgets.mjs fails the build if any mapped post or heading is missing,
 * or if a placement overlaps another widget or card.
 */
export type BrandBattleEngine = "chatgpt" | "gemini" | "copilot"

export type BrandBattlePlacement = {
  engines: readonly [BrandBattleEngine, BrandBattleEngine]
  beforeHeading: string
}

export const BRAND_BATTLE_WIDGETS: Record<string, BrandBattlePlacement> = {
  // Microsoft Copilot vs ChatGPT (4 locales)
  "en/microsoft-copilot-vs-chatgpt": { engines: ["copilot", "chatgpt"], beforeHeading: "Is Microsoft Copilot Just ChatGPT With Bing?" },
  "fr/copilot-ou-chatgpt": { engines: ["copilot", "chatgpt"], beforeHeading: "Microsoft Copilot, est-ce juste ChatGPT avec Bing ?" },
  "es/copilot-vs-chatgpt": { engines: ["copilot", "chatgpt"], beforeHeading: "¿Microsoft Copilot es ChatGPT con Bing?" },
  "de/copilot-vs-chatgpt": { engines: ["copilot", "chatgpt"], beforeHeading: "Ist Microsoft Copilot nur ChatGPT mit Bing?" },
  // Copilot vs Gemini (3 locales)
  "en/copilot-vs-gemini": { engines: ["copilot", "gemini"], beforeHeading: "What You're Actually Comparing" },
  "fr/copilot-vs-gemini": { engines: ["copilot", "gemini"], beforeHeading: "Ce que vous comparez vraiment" },
  "es/copilot-vs-gemini": { engines: ["copilot", "gemini"], beforeHeading: "Qué estás comparando: las versiones de Copilot y de Gemini" },
  // Gemini vs ChatGPT (4 locales)
  "en/gemini-vs-chatgpt": { engines: ["gemini", "chatgpt"], beforeHeading: "Pricing: What You Actually Get Free and Paid" },
  "fr/gemini-ou-chatgpt": { engines: ["gemini", "chatgpt"], beforeHeading: "Prix : ce que vous obtenez en gratuit et en payant" },
  "es/gemini-vs-chatgpt": { engines: ["gemini", "chatgpt"], beforeHeading: "Cuánto cuestan en España, México, Argentina y Colombia" },
  "de/gemini-vs-chatgpt": { engines: ["gemini", "chatgpt"], beforeHeading: "Preise: Was du wirklich bekommst, kostenlos und bezahlt" },
  // Best AI Model (4 locales)
  "en/best-ai-model": { engines: ["chatgpt", "gemini"], beforeHeading: "The Current Lineup" },
  "fr/meilleure-ia": { engines: ["chatgpt", "gemini"], beforeHeading: "Les modèles qui comptent actuellement" },
  "es/mejor-ia": { engines: ["chatgpt", "gemini"], beforeHeading: "Los principales modelos de IA" },
  "de/ki-modelle-vergleich": { engines: ["chatgpt", "gemini"], beforeHeading: "Die wichtigsten KI-Modelle" },
}

/** Optional env kill-switch (`BRAND_BATTLE_DISABLED_SLUGS=en/best-ai-model,...`).
 *  Evaluated at render time, so on ISR/static blog routes changes take effect on rebuild or revalidation. */
export function isBrandBattleDisabledByEnv(locale: string, slug: string): boolean {
  const raw = typeof process !== "undefined" ? process.env.BRAND_BATTLE_DISABLED_SLUGS ?? "" : ""
  if (!raw.trim()) return false
  const blocked = new Set(raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean))
  return blocked.has(`${locale}/${slug}`.toLowerCase()) || blocked.has(slug.toLowerCase())
}

export function brandBattleFor(
  post: Pick<Post, "slug" | "locale">,
  opts?: { ignoreEnvKillSwitch?: boolean }
): BrandBattlePlacement | undefined {
  if (!opts?.ignoreEnvKillSwitch && isBrandBattleDisabledByEnv(post.locale, post.slug)) return undefined
  return BRAND_BATTLE_WIDGETS[`${post.locale}/${post.slug}`]
}

function nearestNonBlank(lines: string[], startIdx: number, dir: -1 | 1): string {
  let i = startIdx + dir
  while (i >= 0 && i < lines.length && lines[i].trim() === "") i += dir
  return i >= 0 && i < lines.length ? lines[i] : ""
}

/** Inserts `<BrandBattleWidget e1="…" e2="…" />` before the mapped H2. Returns source unchanged when
 *  unmapped, disabled, already present, heading missing, or directly adjacent to another widget/CTA. */
export function injectBrandBattleWidget(
  post: Pick<Post, "slug" | "locale">,
  source: string,
  opts?: { ignoreEnvKillSwitch?: boolean }
): { source: string; injected: boolean; engines?: readonly [BrandBattleEngine, BrandBattleEngine] } {
  const p = brandBattleFor(post, opts)
  if (!p || /<BrandBattleWidget\b/.test(source)) return { source, injected: false }
  const lines = source.split("\n")
  let inFence = false
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith("```")) { inFence = !inFence; continue }
    if (inFence) continue
    const m = /^##\s+(.+?)\s*$/.exec(lines[i])
    if (m && m[1] === p.beforeHeading) {
      const prev = nearestNonBlank(lines, i, -1)
      const next = nearestNonBlank(lines, i, 1)
      if (
        /<(ArticleWidget|ClaudeConnectorCard|InlineCta|[A-Z][A-Za-z]*Widget)\b/.test(prev) ||
        /<(ArticleWidget|ClaudeConnectorCard|InlineCta|[A-Z][A-Za-z]*Widget)\b/.test(next)
      ) {
        return { source, injected: false }
      }
      const out = [...lines]
      // Blank lines on both sides so MDX parses the tag as a block element, never inside a <p>.
      out.splice(i, 0, "", `<BrandBattleWidget e1="${p.engines[0]}" e2="${p.engines[1]}" />`, "")
      return { source: out.join("\n"), injected: true, engines: p.engines }
    }
  }
  return { source, injected: false }
}

import type { Post } from "./content"

/**
 * In-article Claude Connector Audit Kit Card (2026-12-27).
 * Injected at render time (like lib/article-widgets.ts), never written into MDX, so there is
 * no content diff and no `updated:` bump. Each placement maps `<locale>/<slug>` to the exact H2
 * it renders directly before. scripts/check-article-widgets.mjs fails the build if any mapped
 * post or heading is missing, or if the card collides adjacently with an in-article widget.
 */
export type ClaudeConnectorPlacement = { beforeHeading: string }

/** Pricing pages where the Claude Connector Card co-exists with Plan Picker (>=3 H2s apart) and suppresses InlineCta. */
export const CLAUDE_CONNECTOR_PRICING_KEYS = new Set<string>([
  "en/claude-pricing",
  "fr/prix-claude",
  "es/precio-claude",
  "de/claude-kosten",
])

export const CLAUDE_CONNECTOR_CARDS: Record<string, ClaudeConnectorPlacement> = {
  // Claude comparison pages (15 pages across EN/FR/ES/DE; en/grok-vs-claude carries the API cost calculator since 2027-01-01)
  "en/claude-vs-gemini": { beforeHeading: "Claude vs Gemini for Writing, Coding, and Research" },
  "fr/claude-ou-gemini": { beforeHeading: "Claude ou Gemini pour la rédaction, le code et la recherche" },
  "es/claude-vs-gemini": { beforeHeading: "Claude o Gemini para redactar, programar e investigar" },
  "de/claude-vs-gemini": { beforeHeading: "Claude vs. Gemini beim Schreiben, Programmieren und Recherchieren" },
  "en/claude-vs-copilot": { beforeHeading: "Pricing and the Real Cost to Expect" },
  "fr/claude-vs-copilot": { beforeHeading: "Prix et coût réel à prévoir" },
  "de/claude-vs-copilot": { beforeHeading: "Preise: Was Copilot und Claude in Deutschland wirklich kosten" },
  "en/claude-vs-chatgpt": { beforeHeading: "How Each One Searches the Web and Cites Its Sources" },
  "fr/claude-ou-chatgpt": { beforeHeading: "Comment chacun cherche sur le Web et cite ses sources" },
  "es/claude-vs-chatgpt": { beforeHeading: "Cómo busca cada uno en la web y cita sus fuentes" },
  "de/claude-vs-chatgpt": { beforeHeading: "Wie beide im Web suchen und Quellen zitieren" },
  "en/kimi-k3-vs-claude": { beforeHeading: "The Benchmarks: Who Wins What" },
  "en/perplexity-vs-claude": { beforeHeading: "Research and Citations: Which One Gets Sources Right?" },
  "en/claude-code-vs-codex": { beforeHeading: "Pricing and Usage Limits Compared" },
  "de/codex-vs-claude-code": { beforeHeading: "Preise und Nutzungslimits im Vergleich" },
  // Claude pricing pages (4 pages across EN/FR/ES/DE; placed >=3 H2s after Plan Picker and after "Is Claude free?")
  "en/claude-pricing": { beforeHeading: "Claude Code Pricing: Is the $20 Tier Worth It?" },
  "fr/prix-claude": { beforeHeading: "Claude Max (108 € TTC) contre Ultra (216 € TTC)" },
  "es/precio-claude": { beforeHeading: "Claude Max (100 $) frente a Ultra (200 $)" },
  "de/claude-kosten": { beforeHeading: "Claude Code Preise: Lohnt sich die 18-Euro-Stufe?" },
  // Claude models, launches & explainers (17 pages across EN/FR/ES/DE)
  "en/claude-models-compared": { beforeHeading: "Effort Is Often a Better Lever Than Switching Tiers" },
  "de/claude-modelle-vergleich": { beforeHeading: "Effort statt Modellwechsel: oft der bessere Hebel" },
  "en/claude-fable-5-2": { beforeHeading: "Fable 5.2 Benchmarks: Vendor-Reported vs Independent" },
  "fr/claude-fable-5-2": { beforeHeading: "Benchmarks de Fable 5.2 : chiffres d'Anthropic et classements indépendants" },
  "es/claude-fable-5-2": { beforeHeading: "Benchmarks de Fable 5.2: datos de Anthropic y rankings independientes" },
  "de/claude-fable-5-2": { beforeHeading: "Benchmarks zu Fable 5.2: Herstellerangaben und unabhängige Ranglisten" },
  "en/claude-fable-5-5": { beforeHeading: "What to use today" },
  "en/claude-opus-5-6": { beforeHeading: "Our Test: The Same SEO Tasks at Every Effort Level" },
  "fr/claude-opus-5-6": { beforeHeading: "Notre test : les mêmes tâches SEO à chaque niveau d'effort" },
  "es/claude-opus-5-6": { beforeHeading: "Nuestra prueba: las mismas tareas de SEO en cada nivel" },
  "de/claude-opus-5-6": { beforeHeading: "Unser Test: dieselben SEO-Aufgaben auf jeder Stufe" },
  "fr/claude-opus-5": { beforeHeading: "Benchmarks : les chiffres d'Anthropic face à ceux mesurés ailleurs" },
  "fr/claude-sonnet-5": { beforeHeading: "Benchmarks de Claude Sonnet 5 : face à Sonnet 4.6 et Opus 4.8" },
  "en/what-is-claude-ai": { beforeHeading: "The Claude Model Lineup: Haiku, Sonnet, Opus, and Fable" },
  "es/que-es-claude": { beforeHeading: "La gama Claude: Haiku, Sonnet, Opus y Fable" },
  "de/was-ist-claude": { beforeHeading: "Die Claude-Modellreihe: Haiku, Sonnet, Opus und Fable" },
  "fr/comment-fonctionne-claude": { beforeHeading: "Ce qu'est réellement l'IA constitutionnelle" },
  // Claude Code & Claude SEO guides (7 pages across EN/FR/ES)
  "en/claude-seo": { beforeHeading: "First, Can Claude Reach Your Pages?" },
  "en/claude-code-context-window": { beforeHeading: "How to Read the /context Meter" },
  "en/reduce-claude-code-token-costs": { beforeHeading: "The Levers That Actually Move Your Token Bill" },
  "en/claude-code-open-source-tools": { beforeHeading: "MCP Servers That Give Claude Code New Senses" },
  "en/what-is-claude-code": { beforeHeading: "Where You Can Actually Use It" },
  "fr/quest-ce-que-claude-code": { beforeHeading: "Où peut-on vraiment l'utiliser ?" },
  "es/que-es-claude-code": { beforeHeading: "Dónde puedes usarlo de verdad" },
}

/** Optional env kill-switch (`CLAUDE_CONNECTOR_DISABLED_SLUGS=en/claude-vs-gemini,...`).
 *  Evaluated at render time, so on ISR/static blog routes changes take effect on rebuild or revalidation. */
export function isClaudeConnectorDisabledByEnv(locale: string, slug: string): boolean {
  const raw = typeof process !== "undefined" ? process.env.CLAUDE_CONNECTOR_DISABLED_SLUGS ?? "" : ""
  if (!raw.trim()) return false
  const blocked = new Set(raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean))
  return blocked.has(`${locale}/${slug}`.toLowerCase()) || blocked.has(slug.toLowerCase())
}

export function claudeConnectorCardFor(
  post: Pick<Post, "slug" | "locale">,
  opts?: { ignoreEnvKillSwitch?: boolean }
): ClaudeConnectorPlacement | undefined {
  if (!opts?.ignoreEnvKillSwitch && isClaudeConnectorDisabledByEnv(post.locale, post.slug)) return undefined
  return CLAUDE_CONNECTOR_CARDS[`${post.locale}/${post.slug}`]
}

function nearestNonBlank(lines: string[], startIdx: number, dir: -1 | 1): string {
  let i = startIdx + dir
  while (i >= 0 && i < lines.length && lines[i].trim() === "") i += dir
  return i >= 0 && i < lines.length ? lines[i] : ""
}

/** Inserts `<ClaudeConnectorCard />` before the mapped H2. Returns source unchanged when unmapped,
 *  disabled, already present, heading missing, or directly adjacent to an existing widget/CTA. */
export function injectClaudeConnectorCard(
  post: Pick<Post, "slug" | "locale">,
  source: string,
  opts?: { ignoreEnvKillSwitch?: boolean }
): { source: string; injected: boolean } {
  const p = claudeConnectorCardFor(post, opts)
  if (!p || /<ClaudeConnectorCard\b/.test(source)) return { source, injected: false }
  const lines = source.split("\n")
  let inFence = false
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith("```")) { inFence = !inFence; continue }
    if (inFence) continue
    const m = /^##\s+(.+?)\s*$/.exec(lines[i])
    if (m && m[1] === p.beforeHeading) {
      const prev = nearestNonBlank(lines, i, -1)
      const next = nearestNonBlank(lines, i, 1)
      if (/<(ArticleWidget|InlineCta|[A-Z][A-Za-z]*Widget)\b/.test(prev) || /<(ArticleWidget|InlineCta|[A-Z][A-Za-z]*Widget)\b/.test(next)) {
        return { source, injected: false }
      }
      const out = [...lines]
      // Blank lines on both sides so MDX parses the tag as a block element, never inside a <p>.
      out.splice(i, 0, "", "<ClaudeConnectorCard />", "")
      return { source: out.join("\n"), injected: true }
    }
  }
  return { source, injected: false }
}

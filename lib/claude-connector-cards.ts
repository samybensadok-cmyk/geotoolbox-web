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
  // Claude comparison pages (8 pages across EN/FR/ES/DE)
  "en/grok-vs-claude": { beforeHeading: "Writing and Tone" },
  "en/claude-vs-gemini": { beforeHeading: "Claude vs Gemini for Writing, Coding, and Research" },
  "fr/claude-ou-gemini": { beforeHeading: "Claude ou Gemini pour la rédaction, le code et la recherche" },
  "de/claude-vs-gemini": { beforeHeading: "Claude vs. Gemini beim Schreiben, Programmieren und Recherchieren" },
  "en/claude-vs-copilot": { beforeHeading: "Pricing and the Real Cost to Expect" },
  "fr/claude-vs-copilot": { beforeHeading: "Prix et coût réel à prévoir" },
  "de/claude-vs-copilot": { beforeHeading: "Preise: Was Copilot und Claude in Deutschland wirklich kosten" },
  "es/claude-vs-chatgpt": { beforeHeading: "Cómo busca cada uno en la web y cita sus fuentes" },
  // Claude pricing pages (4 pages across EN/FR/ES/DE; placed >=3 H2s after Plan Picker and after "Is Claude free?")
  "en/claude-pricing": { beforeHeading: "Claude Code Pricing: Is the $20 Tier Worth It?" },
  "fr/prix-claude": { beforeHeading: "Claude Max (108 € TTC) contre Ultra (216 € TTC)" },
  "es/precio-claude": { beforeHeading: "Claude Max (100 $) frente a Ultra (200 $)" },
  "de/claude-kosten": { beforeHeading: "Claude Code Preise: Lohnt sich die 18-Euro-Stufe?" },
}

/** Optional env kill-switch (`CLAUDE_CONNECTOR_DISABLED_SLUGS=en/grok-vs-claude,...`).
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

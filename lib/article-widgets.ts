import type { Post } from "./content"

/**
 * In-article tool widgets (2026-12-10). A live free tool embedded in the post at the point where
 * the reader needs it, injected at RENDER time (like lib/inline-cta.ts), never written into the
 * MDX: one place to add, move or remove a placement, no content diff, no `updated:` bump.
 *
 * Placement = the exact text of an H2 in the post; the widget renders directly BEFORE it, i.e. at
 * the end of the previous section. scripts/check-article-widgets.mjs fails the build when a mapped
 * post or heading no longer exists, so a renamed heading cannot silently drop a widget.
 *
 * Locales: the widgets' own UI is English. A placement renders only in the locales listed for its
 * tool (twins resolve through `post.donorSlug`); add a locale here once that widget's UI is
 * translated.
 */
export type ArticleWidgetTool =
  | "ai-crawler-checker"
  | "llms-txt-checker"
  | "agent-readiness-scanner"

export const WIDGET_LOCALES: Record<ArticleWidgetTool, readonly string[]> = {
  "ai-crawler-checker": ["en"],
  "llms-txt-checker": ["en"],
  "agent-readiness-scanner": ["en"],
}

export type ArticleWidgetPlacement = { tool: ArticleWidgetTool; beforeHeading: string }

/** EN slug -> placement. */
export const ARTICLE_WIDGETS: Record<string, ArticleWidgetPlacement> = {
  "llms-txt": { tool: "llms-txt-checker", beforeHeading: "llms.txt vs robots.txt vs Sitemap" },
  "agent-ready-website": {
    tool: "agent-readiness-scanner",
    beforeHeading: "Agent-Ready Is the New Table Stakes",
  },
}

export function articleWidgetFor(post: Pick<Post, "slug" | "locale" | "donorSlug">): ArticleWidgetPlacement | undefined {
  const enSlug = post.locale === "en" ? post.slug : post.donorSlug
  if (!enSlug) return undefined
  const p = ARTICLE_WIDGETS[enSlug]
  if (!p || !WIDGET_LOCALES[p.tool].includes(post.locale)) return undefined
  return p
}

/** Inserts `<ArticleWidget tool="…" />` before the mapped H2. Returns the source unchanged when the
 *  post has no placement, the heading is missing, or the post already embeds a widget by hand. */
export function injectArticleWidget(
  post: Pick<Post, "slug" | "locale" | "donorSlug">,
  source: string
): { source: string; injected: boolean; tool?: ArticleWidgetTool } {
  const p = articleWidgetFor(post)
  if (!p || /<(ArticleWidget|[A-Z][A-Za-z]*Widget)\b/.test(source)) return { source, injected: false }
  const lines = source.split("\n")
  let inFence = false
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith("```")) { inFence = !inFence; continue }
    if (inFence) continue
    const m = /^##\s+(.+?)\s*$/.exec(lines[i])
    if (m && m[1] === p.beforeHeading) {
      const out = [...lines]
      // Blank lines on both sides: MDX must parse the tag as a block, never inside the previous <p>.
      out.splice(i, 0, "", `<ArticleWidget tool="${p.tool}" />`, "")
      return { source: out.join("\n"), injected: true, tool: p.tool }
    }
  }
  return { source, injected: false }
}

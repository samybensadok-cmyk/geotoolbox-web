"use client"

import Link from "next/link"
import type { ComponentType } from "react"
import tk from "@/components/tools/tools-dark.module.css"
import dynamic from "next/dynamic"
import { ToolPlacementProvider } from "@/components/tools/tool-placement"
import type { ArticleWidgetTool } from "@/lib/article-widgets"
import { trackEvent } from "@/lib/analytics"
import s from "./article-widget.module.css"

/**
 * A live free tool inside a blog post (2026-12-10, v2 light). The widgets read the /tools dark-kit
 * tokens; `.light` (article-widget.module.css) re-maps them to the article's light palette. No h1-h3
 * here: the label is a <p>, so the post's heading outline and TOC stay untouched.
 */
// Lazy: a post without a widget must not download any widget code (they share one route bundle).
const AiCrawlerCheckerWidget = dynamic(() => import("@/components/tools/ai-crawler-checker-widget").then((m) => m.AiCrawlerCheckerWidget))
const LlmsTxtCheckerWidget = dynamic(() => import("@/components/tools/llms-txt-checker-widget").then((m) => m.LlmsTxtCheckerWidget))
const AgentReadinessScannerWidget = dynamic(() =>
  import("@/components/tools/agent-readiness-scanner-widget").then((m) => m.AgentReadinessScannerWidget)
)

const TOOLS: Record<ArticleWidgetTool, { Widget: ComponentType; href: string; name: string }> = {
  "ai-crawler-checker": { Widget: AiCrawlerCheckerWidget, href: "/tools/ai-crawler-checker", name: "AI Crawler Checker" },
  "llms-txt-checker": { Widget: LlmsTxtCheckerWidget, href: "/tools/llms-txt-checker", name: "llms.txt Checker" },
  "agent-readiness-scanner": { Widget: AgentReadinessScannerWidget, href: "/tools/agent-readiness-scanner", name: "Agent Readiness Scanner" },
}

// Same breadcrumb format as InlineCta's refParam (components/blog/inline-cta.tsx): `ref=<base>:<slug>`,
// sanitised and capped at the PHP allowlist's 120 chars, with its own base so GA4 can split the two.
const REF_BASE = "blog-widget"
function widgetRef(slug: string): string {
  const v = slug.replace(/[^A-Za-z0-9._-]/g, "").slice(0, 120 - REF_BASE.length - 1)
  return v ? `ref=${REF_BASE}:${v}` : `ref=${REF_BASE}`
}

const CHROME: Record<string, { kicker: string; open: string }> = {
  en: { kicker: "Free tool", open: "Open the full tool" },
  fr: { kicker: "Outil gratuit", open: "Ouvrir l'outil complet" },
  es: { kicker: "Herramienta gratuita", open: "Abrir la herramienta completa" },
  de: { kicker: "Kostenloses Tool", open: "Vollständiges Tool öffnen" },
}

export function ArticleWidget({ tool, locale = "en", slug = "" }: { tool: ArticleWidgetTool; locale?: string; slug?: string }) {
  const t = TOOLS[tool]
  if (!t) return null
  const c = CHROME[locale] ?? CHROME.en
  const { Widget } = t
  return (
    <aside
      className={`not-prose ${s.light} ${s.slab}`}
      aria-label={`${c.kicker}: ${t.name}`}
      data-article-widget={tool}
    >
      <div className={s.bar}>
        <p className={s.kicker}>
          <span className={s.dot} aria-hidden="true" />
          {c.kicker} <span className={s.pipe} aria-hidden="true">|</span> <strong>{t.name}</strong>
        </p>
        <Link
          href={`${t.href}?${widgetRef(slug)}`}
          prefetch={false}
          className={s.open}
          onClick={() => trackEvent("blog_cta_click", { placement: "article_widget", cta_target: tool, article: slug, locale })}
        >
          {c.open} <span aria-hidden="true">→</span>
        </Link>
      </div>
      <div className={`${tk.mount} ${s.body}`}>
        <ToolPlacementProvider value={{ placement: "article", article: slug, locale }}>
          <Widget />
        </ToolPlacementProvider>
      </div>
    </aside>
  )
}

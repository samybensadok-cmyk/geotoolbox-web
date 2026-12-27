"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type ComponentType } from "react"
import tk from "@/components/tools/tools-dark.module.css"
import dynamic from "next/dynamic"
import { ToolPlacementProvider } from "@/components/tools/tool-placement"
import { bridgeBeacon } from "@/components/tools/bridge-beacon"
import type { ArticleWidgetTool } from "@/lib/article-widgets"
import { trackEvent } from "@/lib/analytics"
import s from "./article-widget.module.css"
import { l10n, widgetLocale, type L10n } from "@/components/tools/widget-i18n"
import { ARTICLE_WIDGET_INTROS } from "@/lib/article-widget-intros"
import { frenchTypography } from "@/lib/french-typography"
import { PLAN_PICKER_MAX_AGE_DAYS, planPickerFreshDate } from "@/lib/plan-picker-fresh"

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
const AiReadinessWidget = dynamic(() => import("@/components/tools/ai-readiness-widget").then((m) => m.AiReadinessWidget))
const SitemapExtractorWidget = dynamic(() => import("@/components/tools/sitemap-extractor-widget").then((m) => m.SitemapExtractorWidget))
const KeywordToPromptsWidget = dynamic(() => import("@/components/tools/keyword-to-prompts-widget").then((m) => m.KeywordToPromptsWidget))
const QueryFanoutWidget = dynamic(() => import("@/components/tools/query-fanout-widget").then((m) => m.QueryFanoutWidget))
const PlanPickerWidget = dynamic(() => import("@/components/tools/plan-picker-widget").then((m) => m.PlanPickerWidget))

const TOOLS: Record<ArticleWidgetTool, { Widget: ComponentType; href: string; name: string }> = {
  "ai-crawler-checker": { Widget: AiCrawlerCheckerWidget, href: "/tools/ai-crawler-checker", name: "AI Crawler Checker" },
  "llms-txt-checker": { Widget: LlmsTxtCheckerWidget, href: "/tools/llms-txt-checker", name: "llms.txt Checker" },
  "agent-readiness-scanner": { Widget: AgentReadinessScannerWidget, href: "/tools/agent-readiness-scanner", name: "Agent Readiness Scanner" },
  "ai-readiness": { Widget: AiReadinessWidget, href: "/tools/ai-readiness", name: "AI-Readiness Score" },
  "sitemap-extractor": { Widget: SitemapExtractorWidget, href: "/tools/sitemap-extractor", name: "Sitemap URL Extractor" },
  "keyword-to-prompts": { Widget: KeywordToPromptsWidget, href: "/tools/keyword-to-prompts", name: "Keyword → AI Prompts" },
  "query-fanout": { Widget: QueryFanoutWidget, href: "/tools/query-fanout", name: "AI Query Fan-Out" },
  // Article-only (no /tools page): no footer link; the name is translated (NAME_L10N).
  "plan-picker": { Widget: PlanPickerWidget, href: "", name: "Plan picker" },
}

// Tools without a /tools page carry a translated name (the others keep their English product name).
const NAME_L10N: Partial<Record<ArticleWidgetTool, L10n<string>>> = {
  "plan-picker": l10n({ en: "Plan picker", fr: "Choix de formule", es: "Elige tu plan", de: "Tarif-Finder" }),
}

// Same breadcrumb format as InlineCta's refParam (components/blog/inline-cta.tsx): `ref=<base>:<slug>`,
// sanitised to the signup allowlist (inc/signup_provenance.php:191), with its own base so the two split.
const REF_BASE = "blog-widget"
function widgetRef(slug: string): string {
  // signup_provenance.php keeps a ref only if it matches ^(blog|tools|…)[a-z0-9:_-]*$ and fits 64 chars.
  const v = slug.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 64 - REF_BASE.length - 1)
  return v ? `ref=${REF_BASE}:${v}` : `ref=${REF_BASE}`
}

// The /tools pages exist in English only, so the footer link says so in FR/ES/DE.
const CHROME: L10n<{ kicker: string; open: string }> = l10n({
  en: { kicker: "Free tool", open: "Standalone page:" },
  fr: { kicker: "Outil gratuit", open: "Page de l'outil (en anglais) :" },
  es: { kicker: "Herramienta gratuita", open: "Página de la herramienta (en inglés):" },
  de: { kicker: "Kostenloses Tool", open: "Zur Tool-Seite (auf Englisch):" },
})

export function ArticleWidget({
  tool,
  locale = "en",
  slug = "",
  checkedAt,
}: {
  tool: ArticleWidgetTool
  locale?: string
  slug?: string
  /** Plan picker only: the date its prices were checked (passed by the server page, so the frame never bundles the price data). */
  checkedAt?: string
}) {
  const t = TOOLS[tool]
  const wl = widgetLocale(locale)
  // Plan picker: prices expire PLAN_PICKER_MAX_AGE_DAYS after their check. The build only places a fresh
  // picker; a page served longer than that without a rebuild hides it in the browser.
  const [expired, setExpired] = useState(false)
  const slabRef = useRef<HTMLElement>(null)
  const sentImp = useRef(false)
  useEffect(() => {
    if (tool !== "plan-picker") return
    const check = () => setExpired(!planPickerFreshDate(checkedAt, Date.now()))
    check()
    // A tab left open across the expiry date (Sol r1/r2): re-check hourly, at the exact deadline, and
    // whenever the tab comes back.
    const id = window.setInterval(check, 3_600_000)
    const deadline = checkedAt ? Date.parse(`${checkedAt}T00:00:00Z`) + (PLAN_PICKER_MAX_AGE_DAYS * 86_400_000) + 1 : NaN
    const wait = deadline - Date.now()
    const timer = Number.isFinite(wait) && wait > 0 && wait < 2_147_000_000 ? window.setTimeout(check, wait) : undefined
    const onVis = () => { if (document.visibilityState === "visible") check() }
    document.addEventListener("visibilitychange", onVis)
    window.addEventListener("pageshow", check) // bfcache restore / wake from sleep (Neon r2)
    return () => { window.clearInterval(id); if (timer) window.clearTimeout(timer); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("pageshow", check) }
  }, [tool, checkedAt])
  useEffect(() => {
    const el = slabRef.current
    if (!t || expired || !el || sentImp.current || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver((entries) => {
      const visible = entries.some(
        (x) =>
          x.isIntersecting &&
          (x.intersectionRatio >= 0.5 || (x.rootBounds !== null && x.intersectionRect.height >= 0.5 * x.rootBounds.height))
      )
      if (visible && !sentImp.current) {
        sentImp.current = true
        bridgeBeacon("imp", tool, { locale: wl, slug })
        io.disconnect()
      }
    }, { threshold: [0.1, 0.5] })
    io.observe(el)
    return () => io.disconnect()
  }, [t, expired, tool, wl, slug])
  if (!t || expired) return null
  const c = CHROME[wl]
  const name = NAME_L10N[tool]?.[wl] ?? t.name
  // Only the locales the tool is enabled for have a line (build check); none = no line, never English.
  const raw = ARTICLE_WIDGET_INTROS[tool]?.[wl]
  const intro = raw && wl === "fr" ? { ask: frenchTypography(raw.ask), get: frenchTypography(raw.get) } : raw
  const { Widget } = t
  return (
    <aside
      ref={slabRef}
      className={`not-prose ${s.light} ${s.slab}`}
      aria-label={`${c.kicker}: ${name}`}
      data-article-widget={tool}
    >
      <div className={s.bar}>
        <p className={s.kicker}>
          <span className={s.mark}>{c.kicker}</span>
          <strong className={s.name}>{name}</strong>
        </p>
        {intro && (
          <p className={s.intro}>
            <span className={s.ask}>{intro.ask}</span> {intro.get}
          </p>
        )}
      </div>
      {/* In an article the tool's own brochure bridge (.bridgeIn) gives way to the trial bridge. */}
      <style>{`[data-article-widget] .${tk.bridgeIn}{display:none}`}</style>
      <div className={`${tk.mount} ${s.body}`}>
        <ToolPlacementProvider value={{ placement: "article", article: slug, locale }}>
          <Widget />
        </ToolPlacementProvider>
      </div>
      {t.href && <div className={s.foot}>
        <Link
          href={`${t.href}?${widgetRef(slug)}`}
          prefetch={false}
          className={s.open}
          onClick={() => trackEvent("blog_cta_click", { placement: "article_widget", cta_target: tool, article: slug, locale })}
        >
          {c.open} geotoolbox.ai{t.href} <span aria-hidden="true">→</span>
        </Link>
      </div>}
    </aside>
  )
}

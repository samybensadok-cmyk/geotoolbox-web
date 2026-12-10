"use client"

import { useEffect, useRef } from "react"
import { bridgeBeacon } from "@/components/tools/bridge-beacon"
import { signupHrefWithRef } from "@/components/blog/inline-cta"
import { trackEvent } from "@/lib/analytics"
import { useToolPlacement } from "@/components/tools/tool-placement"
import s from "./trial-bridge.module.css"
import { cleanHost } from "./clean-host"

/**
 * Result → trial bridge (2026-12-10). Replaces the newsletter capture and the brochure bridge
 * when a tool runs inside an article. The free check answers "can AI READ this site"; the paid
 * product answers "do AI answers RECOMMEND it", so the bridge states the reader's own result and
 * hands them to the trial page with their domain attached.
 *
 * Copy rules: one sentence from the reader's result, no causal claim we can't back, and the money
 * line copied from the live trial page (geotoolbox.ai/app/?page=signup, read 2026-12-10).
 * Shown only for a domain the reader typed: the example chips get no "your site" ask.
 */
export type BridgeResult =
  | { tool: "ai-crawler-checker"; host: string; blocked: number; allowed: number; total: number }
  | { tool: "llms-txt-checker"; host: string; validity: "valid" | "invalid" | "not_found" }
  | { tool: "agent-readiness-scanner"; host: string; score: number }
  | { tool: "ai-readiness"; host: string; pct: number }
  | { tool: "sitemap-extractor"; host: string; urls: number }

const EXAMPLE_HOSTS = new Set([
  "nytimes.com", "www.nytimes.com", "stripe.com", "docs.stripe.com", "cloudflare.com", "developers.cloudflare.com",
  "anthropic.com", "www.anthropic.com",
])

function line(r: BridgeResult): string {
  switch (r.tool) {
    case "ai-crawler-checker":
      if (r.blocked > 0) return `${r.host} blocks ${r.blocked} of ${r.total} AI crawlers. Blocking decides who can read you, not who recommends you.`
      if (r.total > 0 && r.allowed === r.total) return `${r.host}'s robots.txt lets all ${r.total} AI crawlers in. Being allowed in is not the same as being recommended.`
      return `We checked ${r.host}'s robots.txt. Being allowed in is not the same as being recommended.`
    case "llms-txt-checker":
      return r.validity === "valid"
        ? `${r.host} has a valid llms.txt. No AI engine has confirmed it reads one, so it can't tell you whether answers name you.`
        : r.validity === "invalid"
          ? `${r.host}'s llms.txt has errors. Even a perfect file can't tell you whether AI answers name you.`
          : `${r.host} has no llms.txt. No AI engine has confirmed it reads one: what matters is whether answers name you.`
    case "agent-readiness-scanner":
      return r.score >= 80
        ? `${r.host} scored ${r.score}/100 on agent readiness. That doesn't tell you whether AI answers recommend it.`
        : `${r.host} scored ${r.score}/100. The next question is whether AI answers mention it at all.`
    case "ai-readiness":
      return r.pct >= 80
        ? `${r.host} scores ${r.pct}% on the free AI-readiness checks. Being readable doesn't tell you whether AI answers recommend it.`
        : `${r.host} scores ${r.pct}% on the free AI-readiness checks. The next question is whether AI answers mention it at all.`
    case "sitemap-extractor":
      return r.urls > 0
        ? `${r.host}'s sitemap lists ${r.urls.toLocaleString("en-US")} URLs. A sitemap helps crawlers find pages; it doesn't tell you whether AI answers cite any of them.`
        : `We read ${r.host}'s sitemap. Being found by crawlers is not the same as being cited in AI answers.`
  }
}

export function TrialBridge({ result }: { result: BridgeResult }) {
  const { article = "", locale = "en" } = useToolPlacement()
  const host = cleanHost(result.host)
  // EN only: the copy and the money line are English/USD (locale twins get no bridge until translated).
  const shown = locale === "en" && !!host && !EXAMPLE_HOSTS.has(host)
  const ref = useRef<HTMLElement>(null)
  const sentView = useRef(false)
  useEffect(() => {
    const el = ref.current
    if (!shown || !el || sentView.current || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver((entries) => {
      if (entries.some((x) => x.isIntersecting && x.intersectionRatio >= 0.5) && !sentView.current) {
        sentView.current = true
        bridgeBeacon("view", result.tool)
        io.disconnect()
      }
    }, { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [shown, result.tool])
  if (!shown) return null
  const slug = article.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 64 - "blog-widget:".length)
  const refTag = slug ? `blog-widget:${slug}` : "blog-widget"
  const href = signupHrefWithRef(locale, refTag, `&site=${encodeURIComponent(host)}`)
  return (
    <section ref={ref} className={s.bridge} data-trial-bridge={result.tool} aria-label="Next step">
      <p className={s.kicker}>
        <span className={s.mark}>Next question</span>
      </p>
      <p className={s.line}>{line({ ...result, host })}</p>
      {/* Plain <a>: /app is the PHP app behind a rewrite, not a Next route (a <Link> would fetch it twice). */}
      <a
        href={href}
        className={s.cta}
        onClick={() => { bridgeBeacon("click", result.tool); trackEvent("blog_cta_click", { placement: "article_widget_bridge", cta_target: result.tool, article, locale }) }}
      >
        See how ChatGPT, Gemini and AI Overviews talk about {host}
        <span aria-hidden="true"> →</span>
      </a>
      <p className={s.money}>7-day free trial · $0 today · card required. We email you before the trial ends; cancel before then and you pay nothing.</p>
    </section>
  )
}

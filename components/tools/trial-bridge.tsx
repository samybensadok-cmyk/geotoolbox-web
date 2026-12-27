"use client"

import { useEffect, useRef } from "react"
import { bridgeBeacon } from "@/components/tools/bridge-beacon"
import { signupHrefWithRef } from "@/components/blog/inline-cta"
import { trackEvent } from "@/lib/analytics"
import { useToolPlacement } from "@/components/tools/tool-placement"
import s from "./trial-bridge.module.css"
import { cleanHost } from "./clean-host"
import { l10n, NUMBER_LOCALE, WIDGET_UI_LOCALES, widgetLocale, type L10n } from "./widget-i18n"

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

type BridgeCopy = {
  kicker: string
  aria: string
  cta: (host: string) => string
  money: string
  crawlerBlocked: (h: string, b: number, t: number) => string
  crawlerAll: (h: string, t: number) => string
  crawlerChecked: (h: string) => string
  llmsValid: (h: string) => string
  llmsInvalid: (h: string) => string
  llmsMissing: (h: string) => string
  agentHigh: (h: string, s: number) => string
  agentLow: (h: string, s: number) => string
  readinessHigh: (h: string, p: number) => string
  readinessLow: (h: string, p: number) => string
  sitemapUrls: (h: string, n: string, one: boolean) => string
  sitemapNone: (h: string) => string
}

// Money line: adapted from the live trial page (geotoolbox.ai/app/?page=signup, read 2026-12-10). The
// currency follows checkout billing (lib/i18n/currency.ts: fr/de bill in EUR, en/es in USD); no locale
// states the plan price after the trial.
const COPY: L10n<BridgeCopy> = l10n({
  en: {
    kicker: "Next question",
    aria: "Next step",
    cta: (h) => `See how ChatGPT, Gemini and AI Overviews talk about ${h}`,
    money: "7-day free trial · $0 today · card required. We email you before the trial ends; cancel before then and you pay nothing.",
    crawlerBlocked: (h, b, t) => `${h} blocks ${b} of ${t} AI crawlers. Blocking decides who can read you, not who recommends you.`,
    crawlerAll: (h, t) => `${h}'s robots.txt lets all ${t} AI crawlers in. Being allowed in is not the same as being recommended.`,
    crawlerChecked: (h) => `We checked ${h}'s robots.txt. Being allowed in is not the same as being recommended.`,
    llmsValid: (h) => `${h} has a valid llms.txt. No AI engine has confirmed it reads one, so it can't tell you whether answers name you.`,
    llmsInvalid: (h) => `${h}'s llms.txt has errors. Even a perfect file can't tell you whether AI answers name you.`,
    llmsMissing: (h) => `${h} has no llms.txt. No AI engine has confirmed it reads one: what matters is whether answers name you.`,
    agentHigh: (h, s) => `${h} scored ${s}/100 on agent readiness. That doesn't tell you whether AI answers recommend it.`,
    agentLow: (h, s) => `${h} scored ${s}/100. The next question is whether AI answers mention it at all.`,
    readinessHigh: (h, p) => `${h} scores ${p}% on the free AI-readiness checks. That score doesn't tell you whether AI answers recommend it.`,
    readinessLow: (h, p) => `${h} scores ${p}% on the free AI-readiness checks. The next question is whether AI answers mention it at all.`,
    sitemapUrls: (h, n, one) => `We extracted ${n} ${one ? "URL" : "URLs"} from ${h}'s sitemap. A sitemap doesn't tell you whether AI answers cite any of them.`,
    sitemapNone: (h) => `We read ${h}'s sitemap. A sitemap doesn't tell you whether AI answers cite the site.`,
  },
  fr: {
    kicker: "Question suivante",
    aria: "Étape suivante",
    cta: (h) => `Voyez ce que ChatGPT, Gemini et les Aperçus IA disent de ${h}`,
    money: "Essai gratuit de 7 jours · 0 € aujourd'hui · carte bancaire requise. Nous vous envoyons un e-mail avant la fin de l'essai ; annulez d'ici là et vous ne payez rien.",
    crawlerBlocked: (h, b, t) => `${h} bloque ${b} ${b > 1 ? "robots" : "robot"} IA sur ${t}. Le blocage détermine qui peut vous lire, pas qui vous recommande.`,
    crawlerAll: (h, t) => `Le robots.txt de ${h} laisse entrer les ${t} robots IA. Autoriser l'accès ne veut pas dire être recommandé.`,
    crawlerChecked: (h) => `Nous avons vérifié le robots.txt de ${h}. Autoriser l'accès ne veut pas dire être recommandé.`,
    llmsValid: (h) => `${h} a un llms.txt valide. Aucun moteur IA n'a confirmé lire ce type de fichier : il ne dit donc pas si les réponses vous citent.`,
    llmsInvalid: (h) => `Le llms.txt de ${h} contient des erreurs. Même un fichier parfait ne vous dirait pas si les réponses IA vous citent.`,
    llmsMissing: (h) => `${h} n'a pas de llms.txt. Aucun moteur IA n'a confirmé lire ce type de fichier : ce qui compte, c'est de savoir si les réponses vous citent.`,
    agentHigh: (h, s) => `${h} obtient ${s}/100 en préparation aux agents IA. Ce score ne dit pas si les réponses IA le recommandent.`,
    agentLow: (h, s) => `${h} obtient ${s}/100. La vraie question : les réponses IA le mentionnent-elles seulement ?`,
    readinessHigh: (h, p) => `${h} obtient ${p} % aux contrôles gratuits de préparation à l'IA. Ce score ne dit pas si les réponses IA le recommandent.`,
    readinessLow: (h, p) => `${h} obtient ${p} % aux contrôles gratuits de préparation à l'IA. La vraie question : les réponses IA le mentionnent-elles seulement ?`,
    sitemapUrls: (h, n) => `Nous avons extrait ${n} URL du sitemap de ${h}. Un sitemap ne dit pas si les réponses IA en citent une seule.`,
    sitemapNone: (h) => `Nous avons lu le sitemap de ${h}. Un sitemap ne dit pas si les réponses IA citent le site.`,
  },
  es: {
    kicker: "Siguiente pregunta",
    aria: "Siguiente paso",
    cta: (h) => `Mira qué dicen ChatGPT, Gemini y las AI Overviews sobre ${h}`,
    money: "Prueba gratuita de 7 días · $0 hoy · se requiere tarjeta. Te avisamos por email antes de que termine la prueba; si cancelas antes, no pagas nada.",
    crawlerBlocked: (h, b, t) => `${h} bloquea ${b} de ${t} rastreadores de IA. Bloquear decide quién puede leerte, no quién te recomienda.`,
    crawlerAll: (h, t) => `El robots.txt de ${h} deja entrar a los ${t} rastreadores de IA. Que puedan entrar no significa que te recomienden.`,
    crawlerChecked: (h) => `Hemos revisado el robots.txt de ${h}. Que puedan entrar no significa que te recomienden.`,
    llmsValid: (h) => `${h} tiene un llms.txt válido. Ningún motor de IA ha confirmado que lea estos archivos, así que no te dice si las respuestas te mencionan.`,
    llmsInvalid: (h) => `El llms.txt de ${h} tiene errores. Ni un archivo perfecto te diría si las respuestas de la IA te mencionan.`,
    llmsMissing: (h) => `${h} no tiene llms.txt. Ningún motor de IA ha confirmado que lea estos archivos: lo que importa es si las respuestas te mencionan.`,
    agentHigh: (h, s) => `${h} obtiene ${s}/100 en preparación para agentes de IA. Eso no te dice si las respuestas de la IA lo recomiendan.`,
    agentLow: (h, s) => `${h} obtiene ${s}/100. La siguiente pregunta es si las respuestas de la IA lo mencionan siquiera.`,
    readinessHigh: (h, p) => `${h} obtiene un ${p} % en las comprobaciones gratuitas de preparación para la IA. Esa puntuación no te dice si las respuestas de la IA lo recomiendan.`,
    readinessLow: (h, p) => `${h} obtiene un ${p} % en las comprobaciones gratuitas de preparación para la IA. La siguiente pregunta es si las respuestas de la IA lo mencionan siquiera.`,
    sitemapUrls: (h, n) => `Hemos extraído ${n} URL del sitemap de ${h}. Un sitemap no te dice si las respuestas de la IA citan alguna.`,
    sitemapNone: (h) => `Hemos leído el sitemap de ${h}. Un sitemap no te dice si las respuestas de la IA citan el sitio.`,
  },
  de: {
    kicker: "Die nächste Frage",
    aria: "Nächster Schritt",
    cta: (h) => `Sieh dir an, wie ChatGPT, Gemini und AI Overviews über ${h} sprechen`,
    money: "7 Tage kostenlos testen · heute 0 € · Karte erforderlich. Wir schreiben dir vor Ende der Testphase eine E-Mail; kündigst du vorher, zahlst du nichts.",
    crawlerBlocked: (h, b, t) => `${h} blockiert ${b} von ${t} KI-Crawlern. Blockieren entscheidet, wer dich lesen kann, nicht, wer dich empfiehlt.`,
    crawlerAll: (h, t) => `Die robots.txt von ${h} lässt alle ${t} KI-Crawler zu. Crawler zuzulassen heißt nicht, empfohlen zu werden.`,
    crawlerChecked: (h) => `Wir haben die robots.txt von ${h} geprüft. Crawler zuzulassen heißt nicht, empfohlen zu werden.`,
    llmsValid: (h) => `${h} hat eine gültige llms.txt. Keine KI-Engine hat bestätigt, dass sie solche Dateien liest. Das verrät dir also nicht, ob Antworten dich nennen.`,
    llmsInvalid: (h) => `Die llms.txt von ${h} enthält Fehler. Selbst eine perfekte Datei verrät dir nicht, ob KI-Antworten dich nennen.`,
    llmsMissing: (h) => `${h} hat keine llms.txt. Keine KI-Engine hat bestätigt, dass sie solche Dateien liest: Entscheidend ist, ob Antworten dich nennen.`,
    agentHigh: (h, s) => `${h} erreicht ${s}/100 bei der Agent Readiness. Das verrät dir nicht, ob KI-Antworten die Website empfehlen.`,
    agentLow: (h, s) => `${h} erreicht ${s}/100. Die nächste Frage: Erwähnen KI-Antworten die Website überhaupt?`,
    readinessHigh: (h, p) => `${h} erreicht ${p} % bei den kostenlosen AI-Readiness-Checks. Der Wert verrät dir nicht, ob KI-Antworten die Website empfehlen.`,
    readinessLow: (h, p) => `${h} erreicht ${p} % bei den kostenlosen AI-Readiness-Checks. Die nächste Frage: Erwähnen KI-Antworten die Website überhaupt?`,
    sitemapUrls: (h, n, one) => `Wir haben ${n} ${one ? "URL" : "URLs"} aus der Sitemap von ${h} ausgelesen. Eine Sitemap verrät dir nicht, ob KI-Antworten auch nur eine davon zitieren.`,
    sitemapNone: (h) => `Wir haben die Sitemap von ${h} gelesen. Eine Sitemap verrät dir nicht, ob KI-Antworten die Website zitieren.`,
  },
})

function line(r: BridgeResult, c: BridgeCopy, numLocale: string): string {
  switch (r.tool) {
    case "ai-crawler-checker":
      if (r.blocked > 0) return c.crawlerBlocked(r.host, r.blocked, r.total)
      if (r.total > 0 && r.allowed === r.total) return c.crawlerAll(r.host, r.total)
      return c.crawlerChecked(r.host)
    case "llms-txt-checker":
      return r.validity === "valid" ? c.llmsValid(r.host) : r.validity === "invalid" ? c.llmsInvalid(r.host) : c.llmsMissing(r.host)
    case "agent-readiness-scanner":
      return r.score >= 80 ? c.agentHigh(r.host, r.score) : c.agentLow(r.host, r.score)
    case "ai-readiness":
      return r.pct >= 80 ? c.readinessHigh(r.host, r.pct) : c.readinessLow(r.host, r.pct)
    case "sitemap-extractor":
      return r.urls > 0 ? c.sitemapUrls(r.host, r.urls.toLocaleString(numLocale), r.urls === 1) : c.sitemapNone(r.host)
  }
}

export function TrialBridge({ result }: { result: BridgeResult }) {
  const { article = "", locale = "en" } = useToolPlacement()
  const host = cleanHost(result.host)
  const wl = widgetLocale(locale)
  const c = COPY[wl]
  // Only locales with a translated bridge (an untranslated locale would get the English/USD money line).
  const shown = (WIDGET_UI_LOCALES as readonly string[]).includes(locale) && !!host && !EXAMPLE_HOSTS.has(host)
  const ref = useRef<HTMLElement>(null)
  const sentView = useRef(false)
  useEffect(() => {
    const el = ref.current
    if (!shown || !el || sentView.current || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver((entries) => {
      if (entries.some((x) => x.isIntersecting && x.intersectionRatio >= 0.5) && !sentView.current) {
        sentView.current = true
        bridgeBeacon("view", result.tool, { locale: wl, slug: article })
        io.disconnect()
      }
    }, { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [shown, result.tool, wl, article])
  if (!shown) return null
  const slug = article.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 64 - "blog-widget:".length)
  const refTag = slug ? `blog-widget:${slug}` : "blog-widget"
  const href = signupHrefWithRef(locale, refTag, `&site=${encodeURIComponent(host)}`)
  return (
    <section ref={ref} className={s.bridge} data-trial-bridge={result.tool} aria-label={c.aria}>
      <p className={s.kicker}>
        <span className={s.mark}>{c.kicker}</span>
      </p>
      <p className={s.line}>{line({ ...result, host }, c, NUMBER_LOCALE[wl])}</p>
      {/* Plain <a>: /app is the PHP app behind a rewrite, not a Next route (a <Link> would fetch it twice). */}
      <a
        href={href}
        className={s.cta}
        onClick={() => { bridgeBeacon("click", result.tool, { locale: wl, slug: article }); trackEvent("blog_cta_click", { placement: "article_widget_bridge", cta_target: result.tool, article, locale }) }}
      >
        {c.cta(host)}
        <span aria-hidden="true"> →</span>
      </a>
      <p className={s.money}>{c.money}</p>
    </section>
  )
}

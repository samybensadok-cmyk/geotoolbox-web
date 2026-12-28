"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { Component, useEffect, useRef, type ReactNode } from "react"
import { bridgeBeacon } from "@/components/tools/bridge-beacon"
import { l10n, widgetLocale, type L10n, type WidgetLocale } from "@/components/tools/widget-i18n"
import type { ApiCostPresetId } from "@/lib/api-cost-data"
import s from "@/components/tools/api-cost-calculator.module.css"

const ApiCostCalculatorLazy = dynamic(
  () => import("@/components/tools/api-cost-calculator").then((m) => m.ApiCostCalculator),
  {
    ssr: true,
    loading: () => (
      <div className={s.skeleton} aria-hidden="true">
        <div className={s.skeletonBar} />
        <div className={s.skeletonBar} />
        <div className={s.skeletonBar} />
      </div>
    ),
  }
)

type FrameCopy = {
  kicker: string
  title: string
  ask: string
  get: string
  fallbackText: string
  fallbackLink: string
}

const FRAME_COPY: L10n<FrameCopy> = l10n({
  en: {
    kicker: "API cost",
    title: "API cost calculator",
    ask: "What would each model cost you per month?",
    get: "Pick an example workload or enter your own numbers.",
    fallbackText: "The interactive calculator could not load.",
    fallbackLink: "Read our AI token cost guide →",
  },
  fr: {
    kicker: "Coût API",
    title: "Calculateur de coût API",
    ask: "Combien vous coûterait chaque modèle par mois ?",
    get: "Choisissez un exemple ou saisissez vos propres chiffres.",
    fallbackText: "Le calculateur interactif n'a pas pu se charger.",
    fallbackLink: "Lire notre guide sur le coût des tokens IA →",
  },
  es: {
    kicker: "Coste de API",
    title: "Calculadora de costes de API",
    ask: "¿Cuánto te costaría cada modelo al mes?",
    get: "Elige un ejemplo o introduce tus propias cifras.",
    fallbackText: "La calculadora interactiva no se pudo cargar.",
    fallbackLink: "Leer nuestra guía sobre el coste de los tokens de IA →",
  },
  de: {
    kicker: "API-Kosten",
    title: "API-Kostenrechner",
    ask: "Was würde dich jedes Modell pro Monat kosten?",
    get: "Wähle ein Beispiel oder gib eigene Zahlen ein.",
    fallbackText: "Der interaktive Rechner konnte nicht geladen werden.",
    fallbackLink: "Unseren Leitfaden zu KI-Token-Kosten lesen →",
  },
})

class CalculatorErrorBoundary extends Component<
  { fallbackText: string; fallbackLink: string; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className={s.fallback}>
          <p>{this.props.fallbackText}</p>
          <Link href="/blog/ai-token-cost" className={s.fallbackLink}>
            {this.props.fallbackLink}
          </Link>
        </div>
      )
    }
    return this.props.children
  }
}

/**
 * Light-slab frame around the in-article API Cost Calculator.
 * Uses <p> labels (zero h1-h6) so the article's heading outline and TOC stay untouched,
 * adapts IntersectionObserver thresholds to tall mobile slabs, and fires one `imp` beacon per mount.
 */
export function ApiCostFrame({
  preset,
  highlight,
  locale = "en",
  slug = "",
  asOf,
  drifted = [],
  unpricedMissing = [],
}: {
  preset: ApiCostPresetId
  highlight?: string
  locale?: string
  slug?: string
  asOf: string
  drifted?: readonly string[]
  unpricedMissing?: readonly string[]
}) {
  const wl: WidgetLocale = widgetLocale(locale)
  const c = FRAME_COPY[wl]
  const slabRef = useRef<HTMLElement>(null)
  const sentImp = useRef(false)

  useEffect(() => {
    const el = slabRef.current
    if (!el || sentImp.current || typeof IntersectionObserver === "undefined") return

    let io: IntersectionObserver | null = null
    const computeThreshold = () => {
      const vh = typeof window !== "undefined" ? window.innerHeight || 800 : 800
      const h = el.getBoundingClientRect().height || 600
      const targetRatio = Math.min(0.5, (vh * 0.45) / Math.max(h, 1))
      return Math.max(0.05, Math.min(0.5, Number(targetRatio.toFixed(2))))
    }

    const connect = () => {
      if (sentImp.current) return
      if (io) io.disconnect()
      const thresh = computeThreshold()
      io = new IntersectionObserver(
        (entries) => {
          const visible = entries.some(
            (x) =>
              x.isIntersecting &&
              (x.intersectionRatio >= 0.5 ||
                (x.rootBounds !== null && x.intersectionRect.height >= 0.45 * x.rootBounds.height))
          )
          if (visible && !sentImp.current) {
            sentImp.current = true
            bridgeBeacon("imp", "api-cost-calculator", { locale: wl, slug })
            io?.disconnect()
          }
        },
        { threshold: [thresh, 0.25, 0.5] }
      )
      io.observe(el)
    }

    connect()
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => connect()) : null
    ro?.observe(el)
    return () => {
      io?.disconnect()
      ro?.disconnect()
    }
  }, [wl, slug])

  return (
    <aside
      ref={slabRef}
      className={`not-prose ${s.slab}`}
      aria-label={`${c.kicker}: ${c.title}`}
      data-api-cost={preset}
    >
      <div className={s.bar}>
        <p className={s.kicker}>
          <span className={s.mark}>{c.kicker}</span>
          <strong className={s.name}>{c.title}</strong>
        </p>
        <p className={s.intro}>
          <span className={s.ask}>{c.ask}</span> {c.get}
        </p>
      </div>

      <CalculatorErrorBoundary fallbackText={c.fallbackText} fallbackLink={c.fallbackLink}>
        <ApiCostCalculatorLazy
          preset={preset}
          highlight={highlight}
          locale={wl}
          slug={slug}
          asOf={asOf}
          drifted={drifted}
          unpricedMissing={unpricedMissing}
        />
      </CalculatorErrorBoundary>
    </aside>
  )
}

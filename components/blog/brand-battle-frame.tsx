"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef } from "react"
import { bridgeBeacon } from "@/components/tools/bridge-beacon"
import { l10n, widgetLocale, type L10n } from "@/components/tools/widget-i18n"
import type { BrandBattleEngine } from "@/lib/brand-battle-widgets"
import s from "@/components/tools/brand-battle-widget.module.css"

// Lazy-loaded: posts without a Brand Battle placement never download the interactive widget bundle.
const BrandBattleWidgetLazy = dynamic(
  () => import("@/components/tools/brand-battle-widget").then((m) => m.BrandBattleWidget),
  {
    loading: () => (
      <div className={s.skeleton} aria-hidden="true">
        <div className={s.skeletonBar} />
        <div className={s.skeletonBar} />
        <div className={s.skeletonBar} />
      </div>
    ),
  }
)

const ENGINE_LABELS: Record<BrandBattleEngine, string> = {
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  copilot: "Bing Copilot",
}

type FrameCopy = {
  kicker: string
  ask: (e1: string, e2: string) => string
  get: string
}

const FRAME_COPY: L10n<FrameCopy> = l10n({
  en: {
    kicker: "AI comparison",
    ask: (e1, e2) => `Which brands do ${e1} and ${e2} actually recommend?`,
    get: "Pick a category (or enter yours and your site) to compare real answers side by side.",
  },
  fr: {
    kicker: "Comparatif IA",
    ask: (e1, e2) => `Quelles marques ${e1} et ${e2} recommandent-ils vraiment ?`,
    get: "Choisissez une catégorie (ou indiquez la vôtre et votre site) pour comparer leurs réponses côte à côte.",
  },
  es: {
    kicker: "Comparación de IA",
    ask: (e1, e2) => `¿Qué marcas recomiendan realmente ${e1} y ${e2}?`,
    get: "Elige una categoría (o escribe la tuya y tu web) para comparar sus respuestas lado a lado.",
  },
  de: {
    kicker: "KI-Vergleich",
    ask: (e1, e2) => `Welche Marken empfehlen ${e1} und ${e2} wirklich?`,
    get: "Wähle eine Kategorie (oder gib deine eigene samt Website ein), um echte Antworten direkt zu vergleichen.",
  },
})

/**
 * Light-slab frame around the lazy Brand Battle widget (2026-12-27; hardened 2026-12-28).
 * Uses <p> labels (zero h1-h6) so the article's heading outline and TOC stay untouched,
 * reserves breakpoint-matched heights to prevent CLS, and fires one viewport `imp` beacon per mount.
 */
export function BrandBattleFrame({
  e1,
  e2,
  locale = "en",
  slug = "",
}: {
  e1: BrandBattleEngine
  e2: BrandBattleEngine
  locale?: string
  slug?: string
}) {
  const wl = widgetLocale(locale)
  const c = FRAME_COPY[wl]
  const n1 = ENGINE_LABELS[e1]
  const n2 = ENGINE_LABELS[e2]
  const title = `${n1} vs ${n2}`
  const slabRef = useRef<HTMLElement>(null)
  const sentImp = useRef(false)

  useEffect(() => {
    const el = slabRef.current
    if (!el || sentImp.current || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some(
          (x) =>
            x.isIntersecting &&
            (x.intersectionRatio >= 0.5 ||
              (x.rootBounds !== null && x.intersectionRect.height >= 0.5 * x.rootBounds.height))
        )
        if (visible && !sentImp.current) {
          sentImp.current = true
          bridgeBeacon("imp", "brand-battle", { locale: wl, slug })
          io.disconnect()
        }
      },
      { threshold: [0.1, 0.5] }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [wl, slug])

  return (
    <aside
      ref={slabRef}
      className={`not-prose ${s.slab}`}
      aria-label={`${c.kicker}: ${title}`}
      data-brand-battle={`${e1}-vs-${e2}`}
    >
      <div className={s.bar}>
        <p className={s.kicker}>
          <span className={s.mark}>{c.kicker}</span>
          <strong className={s.name}>{title}</strong>
        </p>
        <p className={s.intro}>
          <span className={s.ask}>{c.ask(n1, n2)}</span> {c.get}
        </p>
      </div>
      <BrandBattleWidgetLazy e1={e1} e2={e2} locale={wl} slug={slug} />
    </aside>
  )
}

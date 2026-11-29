"use client"

import { useEffect, useLayoutEffect, useState } from "react"
import { trackEvent } from "@/lib/analytics"
import { PLANS } from "@/lib/plans"
import { fmtPromoAmount } from "@/lib/promo"
import { currencyParam } from "@/lib/i18n/currency"
import {
  CM_TAKEOVER,
  CM_TAKEOVER_COPY,
  bfAnnualPct,
  bfAnnualYear,
  bfCopy,
  bfLocale,
  cmTakeoverOn,
  formatBfCountdown,
} from "@/lib/black-friday"
import { useCountdown } from "@/components/promo/use-countdown"
import { bfParts } from "@/components/promo/bf-countdown"
import s from "./cyber-takeover.module.css"

/**
 * SG_BF2026_CM_TAKEOVER — the 48 h Cyber Monday hero on top of /pricing (see CM_TAKEOVER in lib/black-friday.ts).
 * The server always renders it hidden; CM_TAKEOVER_SCRIPT (inline in the page) sets the <html> attribute before
 * first paint, the layout effect does the same on client-side navigation, and a 30 s tick removes it at the end.
 * Numbers: the year-one price is bfAnnualYear(priceYearly), exactly what Stripe charges with BF40-2026.
 */
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

const LONG: Record<"en" | "fr" | "es" | "de", [string, string, string, string]> = {
  en: ["days", "hours", "mins", "secs"],
  fr: ["jours", "heures", "min", "s"],
  es: ["días", "horas", "min", "s"],
  de: ["Tage", "Std", "Min", "Sek"],
}

export function CyberTakeover({
  locale = "en",
  money,
  mostPopular,
  trialCta,
}: {
  locale?: string
  money: string
  mostPopular: string
  /** "Start 7-day free trial" in the page locale (pricing.cards.cta.startTrial). */
  trialCta: string
}) {
  const loc = bfLocale(locale)
  const [on, setOn] = useState(false)
  const t = CM_TAKEOVER_COPY[loc]
  const offer = bfCopy(loc, new Date(CM_TAKEOVER.startMs))
  const msLeft = useCountdown(on ? Math.floor(CM_TAKEOVER.endMs / 1000) : null)

  useIsoLayoutEffect(() => {
    const html = document.documentElement
    const sync = () => {
      const live = cmTakeoverOn(Date.now(), window.location.search)
      if (live) html.setAttribute(CM_TAKEOVER.attr, "1")
      else html.removeAttribute(CM_TAKEOVER.attr)
      setOn(live)
    }
    sync()
    const id = window.setInterval(sync, 30_000)
    return () => {
      window.clearInterval(id)
      html.removeAttribute(CM_TAKEOVER.attr)
    }
  }, [])

  useEffect(() => {
    if (on) trackEvent("promo_banner_view", { promo_variant: CM_TAKEOVER.campaign, locale: loc })
  }, [on, loc])

  const fmt = (n: number) => money.replace("{amount}", fmtPromoAmount(n, locale))
  const featured = "consultant"
  const cards = CM_TAKEOVER.planIds
    .map((id) => PLANS.find((p) => p.id === id))
    .filter((p): p is (typeof PLANS)[number] => !!p && !!p.priceYearly)
  const parts = msLeft !== null ? bfParts(msLeft) : null
  const units = LONG[loc]
  const click = (where: string) => trackEvent("promo_banner_click", { promo_variant: CM_TAKEOVER.campaign, locale: loc, cta: where })

  return (
    // Server HTML = the empty, hidden shell only (no offer copy or prices frozen into static HTML, same rule as
    // use-bf-live.ts); the content renders once the client confirms the window is open. The shell reserves its
    // height (CSS min-height) so the pricing hero below does not jump when the content arrives.
    <section className={s.takeover} aria-label={on ? `${t.title}: ${offer.headline}` : undefined} data-bf-campaign={CM_TAKEOVER.campaign}>
      <div className={s.sky} aria-hidden="true">
        <span className={s.orbit} />
        <span className={`${s.orbit} ${s.orbit2}`} />
        <span className={`${s.orbit} ${s.orbit3}`} />
        <span className={s.sweep} />
        <span className={s.glow} />
      </div>

      {on && (
      <div className={s.inner}>
        <p className={s.title}>{t.title}</p>
        <p className={s.headline}>{offer.headline}</p>
        <p className={s.bonus}>{offer.rushSub}</p>

        <p className={s.endsIn}>{t.endsIn}</p>
        <div className={s.timer} aria-hidden="true">
          {units.map((u, i) => (
            <span key={u} className={s.tile}>
              <span className={s.num}>{parts ? String(parts[i]).padStart(2, "0") : "--"}</span>
              <span className={s.unit}>{u}</span>
            </span>
          ))}
        </div>
        {msLeft !== null && <span className="sr-only">{formatBfCountdown(msLeft, loc)}</span>}

        <ul className={s.cards}>
          {cards.map((p) => {
            const isFeatured = p.id === featured
            // SG_BF2026_CM_TIERS: the plan's own % (TradingView escalation); price as the monthly equivalent of year one.
            // The takeover only shows inside the tier window, so the tier % at its start is the % it shows.
            const pct = bfAnnualPct(p.id, new Date(CM_TAKEOVER.startMs))
            const yearOne = bfAnnualYear(p.priceYearly as number, pct)
            const perMo = Math.round((yearOne / 12) * 100) / 100
            const listMo = Math.round(((p.priceYearly as number) / 12) * 100) / 100
            // Same signup deep link as the regular cards (pricing-cards.tsx), annual preselected.
            const href = `${p.cta.href}&plan=${p.id}&interval=annual${currencyParam(locale)}`
            return (
              <li key={p.id} className={`${s.card} ${isFeatured ? s.cardFeatured : ""}`}>
                {isFeatured && <span className={s.pill}>{mostPopular}</span>}
                <div className={s.cardLink}>
                  <span className={s.planName}>{p.name}</span>
                  <span className={s.pct}>
                    <span className={s.minus}>−</span>
                    {pct}
                    <sup className={s.sup}>%</sup>
                  </span>
                  <span className={s.price}>
                    <s className={s.wasInline}>{fmt(listMo)}</s>
                    {fmt(perMo)}
                    <span className={s.priceUnit}>{t.perMo}</span>
                  </span>
                  <a href={href} className={`${s.cardCta} ${isFeatured ? s.cardCtaPrimary : ""}`} onClick={() => click(p.id)}>
                    {trialCta} <span aria-hidden="true">→</span>
                  </a>
                </div>
              </li>
            )
          })}
        </ul>

        <p className={s.monthly}>{t.monthly}</p>
        <p className={s.terms}>{offer.stripLive(endLabel(loc))}</p>
      </div>
      )}
    </section>
  )
}

/** "Tuesday, December 1": the takeover's own end, in the visitor's language (Pacific date). */
function endLabel(loc: "en" | "fr" | "es" | "de"): string {
  const l = loc === "fr" ? "fr-FR" : loc === "es" ? "es-ES" : loc === "de" ? "de-DE" : "en-US"
  const s = new Intl.DateTimeFormat(l, { weekday: "long", month: "long", day: "numeric", timeZone: "America/Los_Angeles" }).format(
    new Date(CM_TAKEOVER.endMs)
  )
  return loc === "fr" ? s.replace(/ 1 /, " 1er ") : s
}

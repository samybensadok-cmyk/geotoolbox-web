"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { usePathname } from "next/navigation"
import { trackEvent } from "@/lib/analytics"
import { campaignCopy, cmpLocale, endLabel, fill, getCampaign, keepLead, keepVars, offerCtaLabel, oneOffer, refreshCampaign, type Campaign } from "@/lib/campaign"
import { useCampaign } from "./use-campaign"
import { CampaignCountdown } from "./campaign-countdown"
import css from "./campaign.module.css"

/**
 * Flash campaign bar (2026-12-05, operator verdict on the first prototype: "Bolder"). Full lime bar, near-black
 * text, segmented countdown tiles, black CTA. Mounted once in RootShell, so it also drives the campaign fetch on
 * every page view (each pathname). Renders nothing on the server, nothing when no campaign is shown, and nothing
 * on /app* and /services*. Dismissal hides this bar only (per campaign slug); the /pricing strip, the cards and
 * the header label keep the offer.
 */
const DISMISS_EVENT = "cmp-banner-dismiss"
const dismissKey = (slug: string) => `cmpDismissed:${slug}`

function subscribeDismiss(cb: () => void): () => void {
  window.addEventListener("storage", cb)
  window.addEventListener(DISMISS_EVENT, cb)
  return () => {
    window.removeEventListener("storage", cb)
    window.removeEventListener(DISMISS_EVENT, cb)
  }
}
/** Slugs dismissed in this browser (only the current campaign's key is read). Server snapshot: dismissed. */
function readDismissed(): string {
  const c = getCampaign()
  if (!c) return ""
  try {
    return localStorage.getItem(dismissKey(c.slug)) === "1" ? c.slug : ""
  } catch {
    return ""
  }
}

function isSuppressedPath(pathname: string | null): boolean {
  if (!pathname) return false
  return pathname.startsWith("/app") || /^\/(?:(?:fr|es|de)\/)?services(?:\/|$)/.test(pathname)
}

export function CampaignBanner({ locale = "en" }: { locale?: string }) {
  const pathname = usePathname()
  const c = useCampaign()
  const dismissedSlug = useSyncExternalStore(subscribeDismiss, readDismissed, () => "*")
  const [closedSlug, setClosedSlug] = useState<string | null>(null)

  // Every page view re-reads the campaign (public state + this visitor's eligibility).
  useEffect(() => {
    void refreshCampaign()
  }, [pathname])

  const visible = !!c && dismissedSlug !== "*" && dismissedSlug !== c.slug && closedSlug !== c.slug && !isSuppressedPath(pathname)
  const loc = cmpLocale(locale)

  useEffect(() => {
    if (!visible || !c) return
    trackEvent("promo_banner_view", { promo_variant: c.slug, locale: loc, page_path: pathname })
  }, [visible, c, loc, pathname])

  if (!visible || !c) return null
  return <Bar c={c} locale={loc} pathname={pathname} onClose={() => setClosedSlug(c.slug)} />
}

function Bar({ c, locale, pathname, onClose }: { c: Campaign; locale: string; pathname: string | null; onClose: () => void }) {
  const t = campaignCopy(locale)
  const a = c.offers.annual
  const m = c.offers.monthly
  const big = a ? fill(t.barAnnual, { pct: t.pct(a.pct) }) : fill(t.barMonthly, { pct: t.pct(m!.pct), first: t.firstMonths(m!.months) })
  const short = a ? fill(t.barShortAnnual, { pct: t.pct(a.pct) }) : fill(t.barShortMonthly, { pct: t.pct(m!.pct), months: t.months(m!.months) })
  const one = oneOffer(c)
  const v = one ? keepVars(c, locale) : {}
  const more = [one ? `${fill(t.keep.barShort, v)}.` : a && m ? fill(t.barMoreMonthly, { pct: t.pct(m.pct), months: t.months(m.months) }) : "", c.trialOff ? t.barNoTrial : ""].filter(Boolean)
  const pricingPath = `${locale === "en" ? "" : `/${locale}`}/pricing#plans`
  const end = fill(t.ends, { end: endLabel(c, locale) })

  return (
    <div role="region" aria-label={t.kicker} className={one ? `${css.bar} ${css.barOne}` : css.bar} data-campaign={c.slug}>
      <div className={css.barRow}>
        <p className={css.barKick}>
          <i className={css.dot} aria-hidden="true" />
          {one ? t.kicker.split(" · ")[0] : t.kicker}
        </p>
        <p className={css.barMsg}>
          <b>{one ? keepLead(locale) : big}</b>
          {more.length > 0 && <span className={css.barMore}>{one ? more[0] : `· ${more.join(" · ")}`}</span>}
        </p>
        <p className={css.barShort}>{one ? fill(t.keep.barShort, v) : short}</p>
        <CampaignCountdown c={c} locale={locale} />
        <span className="sr-only">{end}</span>
        <a
          href={pricingPath}
          className={css.barCta}
          onClick={() => trackEvent("promo_banner_click", { promo_variant: c.slug, locale, page_path: pathname })}
        >
          <span className={css.barCtaLong}>{one ? offerCtaLabel(c, locale) : t.barCta}</span>
          <span className={css.barCtaShort}>{t.barCtaShort}</span>
          <span className={css.barArrow} aria-hidden="true">→</span>
        </a>
      </div>
      <button
        type="button"
        aria-label={t.dismiss}
        className={css.barX}
        onClick={() => {
          try {
            localStorage.setItem(dismissKey(c.slug), "1")
          } catch {
            /* ignore */
          }
          trackEvent("promo_banner_dismiss", { promo_variant: c.slug, locale, page_path: pathname })
          onClose()
          window.dispatchEvent(new Event(DISMISS_EVENT))
        }}
      >
        <span aria-hidden="true">✕</span>
      </button>
    </div>
  )
}

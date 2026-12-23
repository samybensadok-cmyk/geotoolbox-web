"use client"

import { campaignCopy, endLabel, fill, keepVars, oneOffer } from "@/lib/campaign"
import { useCampaign } from "./use-campaign"
import { CampaignCountdown } from "./campaign-countdown"
import css from "./campaign.module.css"

/**
 * /pricing offer strip, above the audience/billing controls. Ruled panel with the headline number
 * highlighted, the terms in one row, and the countdown on a full-lime block. Renders nothing unless an
 * eligible campaign is shown (and nothing on the server).
 */
export function CampaignStrip({ locale }: { locale: string }) {
  const c = useCampaign()
  if (!c) return null
  const t = campaignCopy(locale)
  const a = c.offers.annual
  const m = c.offers.monthly
  const lead = a ? t.stripAnnual : t.stripMonthlyOnly
  const leadPct = t.pct(a ? a.pct : m!.pct)
  const leadVars = { pct: leadPct, first: m ? t.firstMonths(m.months) : "" }
  const second = a && m ? fill(t.stripMonthlySecond, { pct: t.pct(m.pct), first: t.firstMonths(m.months) }) : ""

  if (oneOffer(c)) {
    const v = keepVars(c, locale)
    const strikes = ["", v.list, v.yList]
    return (
      <section className={css.strip} aria-labelledby="cmp-strip-title" data-campaign={c.slug}>
        <div className={css.stripMain}>
          <p className={css.stripKick}>
            <i className={css.dot} aria-hidden="true" />
            <span>{t.kicker}</span>
          </p>
          <h2 id="cmp-strip-title" className={css.stripH}>
            {t.keep.lead[0]}
            <em>{t.keep.lead[1]}</em>
            {t.keep.lead[2]}
          </h2>
          <p className={css.keepSub}>{t.keep.sub}</p>
          <ul className={css.keepPrices}>
            {t.keep.prices.map(([big, text], i) => (
              <li key={i}>
                <b>{fill(big, v)}</b>
                {strikes[i] && <s>{strikes[i]}</s>}
                <span>{fill(text, v)}</span>
              </li>
            ))}
          </ul>
          <p className={css.keepWhy}>{t.keep.why}</p>
        </div>
        <div className={css.stripCd}>
          <p className={css.stripCdLabel}>{t.cdLabel}</p>
          <CampaignCountdown c={c} locale={locale} long />
          <p className={css.keepEnds}>{fill(t.ends, { end: endLabel(c, locale) })}</p>
        </div>
      </section>
    )
  }

  return (
    <section className={css.strip} aria-labelledby="cmp-strip-title" data-campaign={c.slug}>
      <div className={css.stripMain}>
        <p className={css.stripKick}>
          <i className={css.dot} aria-hidden="true" />
          <span>{t.kicker}</span>
        </p>
        {/* the end date is its own line: no line ever starts or ends with a separator */}
        <p className={css.stripEnds}>{fill(t.ends, { end: endLabel(c, locale) })}</p>
        <h2 id="cmp-strip-title" className={css.stripH}>
          <em>{fill(lead.em, leadVars)}</em>
          {fill(lead.rest, leadVars)}
          {second}
        </h2>
        <ul className={css.terms}>
          <li><b>{t.termNew}</b></li>
          {c.trialOff && (
            <li>
              <b>{t.termBilled}</b>
              {t.termBilledRest}
            </li>
          )}
          {!c.trialOff && <li><b>{t.termTrial}</b></li>}
          <li>{t.termThen}</li>
        </ul>
      </div>
      <div className={css.stripCd}>
        <p className={css.stripCdLabel}>{t.cdLabel}</p>
        <CampaignCountdown c={c} locale={locale} long />
      </div>
    </section>
  )
}

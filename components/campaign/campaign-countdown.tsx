"use client"

import { Fragment } from "react"
import { campaignCopy, type Campaign } from "@/lib/campaign"
import { useCampaignMsLeft } from "./use-campaign"
import css from "./campaign.module.css"

const pad = (n: number) => String(n).padStart(2, "0")

/**
 * Segmented tiles (black tiles, lime digits): days, hours, minutes while more than two days are left, then HH:MM:SS. Decorative for screen readers: the parent
 * prints the end time as text instead of a ticking value. The seconds tile is hidden under
 * prefers-reduced-motion (CSS), so nothing changes faster than once a minute for those visitors.
 */
export function CampaignCountdown({ c, locale, long = false }: { c: Campaign; locale: string; long?: boolean }) {
  const ms = useCampaignMsLeft(c)
  const t = campaignCopy(locale)
  const s = Math.floor(ms / 1000)
  const days = s >= 2 * 86400
  const parts = days
    ? [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60]
    : [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
  const units = days ? (long ? t.cdDaysLong : t.cdDays) : long ? t.cdUnitsLong : t.cdUnits
  const isSeconds = (i: number) => !days && i === 2
  return (
    <div className={days ? `${css.cd} ${css.cdDays}` : css.cd} aria-hidden="true">
      {parts.map((n, i) => (
        <Fragment key={i}>
          {i > 0 && <span className={isSeconds(i) ? `${css.sep} ${css.secSep}` : days && i === 2 ? `${css.sep} ${css.minPart}` : css.sep}>:</span>}
          <span className={isSeconds(i) ? `${css.tile} ${css.secTile}` : days && i === 2 ? `${css.tile} ${css.minPart}` : css.tile}>
            <b>{days && i === 0 ? n : pad(n)}</b>
            <small>{units[i]}</small>
          </span>
        </Fragment>
      ))}
    </div>
  )
}

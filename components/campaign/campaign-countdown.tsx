"use client"

import { Fragment } from "react"
import { campaignCopy, type Campaign } from "@/lib/campaign"
import { useCampaignMsLeft } from "./use-campaign"
import css from "./campaign.module.css"

const pad = (n: number) => String(n).padStart(2, "0")

/**
 * Segmented tiles (black tiles, lime digits): days, hours, minutes and seconds while more than two days are left,
 * then HH:MM:SS. The seconds always show, on every screen size and in every phase: without them a countdown looks
 * frozen (operator, Black Friday 2026 and again 2026-12-27). Decorative for screen readers: the parent prints the
 * end time as text instead of a ticking value.
 */
export function CampaignCountdown({ c, locale, long = false }: { c: Campaign; locale: string; long?: boolean }) {
  const ms = useCampaignMsLeft(c)
  const t = campaignCopy(locale)
  const s = Math.floor(ms / 1000)
  const days = s >= 2 * 86400
  const hms = [days ? Math.floor(s / 3600) % 24 : Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
  const parts = days ? [Math.floor(s / 86400), ...hms] : hms
  const clock = long ? t.cdUnitsLong : t.cdUnits
  const units = days ? [...(long ? t.cdDaysLong : t.cdDays), clock[2]] : clock
  return (
    <div className={days ? `${css.cd} ${css.cdDays}` : css.cd} aria-hidden="true">
      {parts.map((n, i) => (
        <Fragment key={i}>
          {i > 0 && <span className={css.sep}>:</span>}
          <span className={css.tile}>
            <b>{days && i === 0 ? n : pad(n)}</b>
            <small>{units[i]}</small>
          </span>
        </Fragment>
      ))}
    </div>
  )
}

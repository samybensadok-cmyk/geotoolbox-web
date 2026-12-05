"use client"

import { Fragment } from "react"
import { campaignCopy, type Campaign } from "@/lib/campaign"
import { useCampaignMsLeft } from "./use-campaign"
import css from "./campaign.module.css"

const pad = (n: number) => String(n).padStart(2, "0")

/**
 * Segmented HH:MM:SS tiles (black tiles, lime digits). Decorative for screen readers: the parent
 * prints the end time as text instead of a ticking value. The seconds tile is hidden under
 * prefers-reduced-motion (CSS), so nothing changes faster than once a minute for those visitors.
 */
export function CampaignCountdown({ c, locale, long = false }: { c: Campaign; locale: string; long?: boolean }) {
  const ms = useCampaignMsLeft(c)
  const t = campaignCopy(locale)
  const s = Math.floor(ms / 1000)
  const parts = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
  const units = long ? t.cdUnitsLong : t.cdUnits
  return (
    <div className={css.cd} aria-hidden="true">
      {parts.map((n, i) => (
        <Fragment key={i}>
          {i > 0 && <span className={i === 2 ? `${css.sep} ${css.secSep}` : css.sep}>:</span>}
          <span className={i === 2 ? `${css.tile} ${css.secTile}` : css.tile}>
            <b>{pad(n)}</b>
            <small>{units[i]}</small>
          </span>
        </Fragment>
      ))}
    </div>
  )
}

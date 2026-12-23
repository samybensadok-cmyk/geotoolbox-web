"use client"

import type { ReactNode } from "react"
import { heroPriceText, oneOffer, swapText, trialGoneEverywhere, withoutTrialSentences, type SwapKey } from "@/lib/campaign"
import { useCampaign } from "./use-campaign"

/**
 * Swaps static (server-rendered) copy while an eligible trial-off campaign is shown. The server
 * HTML and the first client render are always `children`, so static pages and their JSON-LD stay
 * byte-identical; the swap happens after the campaign fetch.
 *  - `k`: a template from lib/campaign.ts filled with the live offer.
 *  - `alt`: a ready string computed on the server (e.g. a paragraph minus its trial sentence).
 */
export function CampaignSwap({ k, alt, locale, className, children }: { k?: SwapKey; alt?: string | null; locale: string; className?: string; children: ReactNode }) {
  const c = useCampaign()
  if (!c || (!c.trialOff && !oneOffer(c))) return <>{children}</>
  // A server-computed `alt` drops page-wide trial statements: only when no interval keeps the trial.
  if (alt) return <>{trialGoneEverywhere(c) ? alt : children}</>
  const text = k ? swapText(k, c, locale) : null
  if (text === null) return <>{children}</>
  return className ? <span className={className}>{text}</span> : <>{text}</>
}

/**
 * /pricing hero sub during a run: the "plans from $99/month, or $79/month billed yearly" fragment becomes the
 * offer prices (computed from lib/plans.ts), and the free-trial sentence (fr/es/de) is dropped when no interval
 * keeps a trial. Server HTML and first render: the static text.
 */
export function CampaignHeroSub({ text, locale }: { text: string; locale: string }) {
  const c = useCampaign()
  if (!c) return <>{text}</>
  const base = trialGoneEverywhere(c) ? (withoutTrialSentences(text) ?? text) : text
  return <>{heroPriceText(base, c, locale)}</>
}

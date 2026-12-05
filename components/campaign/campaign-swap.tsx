"use client"

import type { ReactNode } from "react"
import { swapText, trialGoneEverywhere, type SwapKey } from "@/lib/campaign"
import { useCampaign } from "./use-campaign"

/**
 * Swaps static (server-rendered) copy while an eligible trial-off campaign is shown. The server
 * HTML and the first client render are always `children`, so static pages and their JSON-LD stay
 * byte-identical; the swap happens after the campaign fetch.
 *  - `k`: a template from lib/campaign.ts filled with the live offer.
 *  - `alt`: a ready string computed on the server (e.g. a paragraph minus its trial sentence).
 */
export function CampaignSwap({ k, alt, locale, children }: { k?: SwapKey; alt?: string | null; locale: string; children: ReactNode }) {
  const c = useCampaign()
  if (!c || !c.trialOff) return <>{children}</>
  // A server-computed `alt` drops page-wide trial statements: only when no interval keeps the trial.
  if (alt) return <>{trialGoneEverywhere(c) ? alt : children}</>
  const text = k ? swapText(k, c, locale) : null
  return <>{text ?? children}</>
}

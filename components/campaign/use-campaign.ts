"use client"

import { useSyncExternalStore } from "react"
import { getCampaign, getServerCampaign, msLeft, subscribeCampaign, type Campaign } from "@/lib/campaign"

/** The live campaign this visitor is eligible for, or null. Always null on the server and at hydration. */
export function useCampaign(): Campaign | null {
  return useSyncExternalStore(subscribeCampaign, getCampaign, getServerCampaign)
}

// One-second clock, subscribed only while a campaign is shown (no interval runs when there is none).
const subscribeTick = (cb: () => void) => {
  const id = window.setInterval(cb, 1000)
  return () => window.clearInterval(id)
}
const subscribeNone = () => () => {}
const nowSecond = () => Math.floor(Date.now() / 1000)
const serverSecond = () => 0

/** Milliseconds left on the server's clock, re-read every second while a campaign is shown. */
export function useCampaignMsLeft(c: Campaign | null): number {
  const sec = useSyncExternalStore(c ? subscribeTick : subscribeNone, nowSecond, serverSecond)
  return c && sec ? msLeft(c, sec * 1000) : 0
}

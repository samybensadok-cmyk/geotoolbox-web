"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { trackEvent } from "@/lib/analytics"
import { useCampaign } from "@/components/campaign/use-campaign"
import { campaignHref } from "@/lib/campaign"

/** Uses the existing consent-gated analytics helper. Clicks are not conversions. */
export function HomeAction({ href: baseHref, placement, locale, className, children, campaignOffer = false }: {
  href: string; placement: string; locale: string; className?: string; children: ReactNode
  /** signup CTA: opens on the flash campaign's interval while one is shown (href unchanged otherwise) */
  campaignOffer?: boolean
}) {
  const campaign = useCampaign()
  const href = campaignOffer ? campaignHref(baseHref, campaign) : baseHref
  return <Link href={href} prefetch={false} className={className}
    onClick={() => trackEvent("app_cta_click", { placement, cta_target: href, locale, design_version: "home_v4" })}>
    {children}
  </Link>
}

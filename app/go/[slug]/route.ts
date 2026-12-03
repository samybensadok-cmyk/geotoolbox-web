import { NextResponse, type NextRequest } from "next/server"
import { getAffiliateLink } from "@/lib/affiliate-links"

/**
 * Affiliate redirect handler — `/go/<slug>` → 302 to the partner's tracking URL.
 *
 * Why a redirect layer (not raw links in MDX): swap a partner / fix a dead
 * deep-link in one file (`lib/affiliate-links.ts`), measure clicks, and keep the
 * registry as the single source of truth. Links in articles are written as
 * `/go/<slug>` and rendered `rel="sponsored nofollow"` + new tab by the MDX `<a>`
 * override.
 *
 * SEO/spam hygiene: emits `X-Robots-Tag: noindex` and `/go/` is Disallow-ed in
 * robots.ts, so redirects never enter the index. A clean server 302 (no JS/meta
 * cloaking) keeps this clearly legitimate under Google's sneaky-redirect policy.
 */

export const dynamic = "force-dynamic"

// Crude bot/tool classifier for the `go_click` log line (crawlers, HTTP libraries,
// headless browsers, link checkers, preview fetchers). A label, never a block.
const BOT_UA =
  /bot|crawl|spider|slurp|preview|fetch|scan|check|monitor|curl|wget|python|node-fetch|axios|go-http|java\/|okhttp|libwww|httpclient|headless|phantom|playwright|puppeteer|lighthouse|facebookexternalhit|embedly|whatsapp|telegram|discord|slack/i

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const link = getAffiliateLink(slug)

  if (!link) {
    return new NextResponse("Unknown link", {
      status: 404,
      headers: { "X-Robots-Tag": "noindex, nofollow" },
    })
  }

  let dest = link.url
  if (!link.noUtm) {
    try {
      const u = new URL(dest)
      // `?ref=<post-slug>` lets a post tag its own clicks for per-page EPC.
      const campaign = req.nextUrl.searchParams.get("ref") || "blog"
      if (!u.searchParams.has("utm_source")) u.searchParams.set("utm_source", "geotoolbox")
      if (!u.searchParams.has("utm_medium")) u.searchParams.set("utm_medium", "affiliate")
      if (!u.searchParams.has("utm_campaign")) u.searchParams.set("utm_campaign", campaign)
      dest = u.toString()
    } catch {
      // Malformed URL in the registry — fall back to the raw value rather than 500.
    }
  }

  // Network SubId (e.g. Impact `sharedid`) for per-article attribution in the
  // network's own reporting — works even when noUtm skips the utm_* block.
  if (link.subIdParam) {
    try {
      const u = new URL(dest)
      const ref = req.nextUrl.searchParams.get("ref") || "blog"
      if (!u.searchParams.has(link.subIdParam)) {
        u.searchParams.set(link.subIdParam, `gtb-${ref}`)
      }
      dest = u.toString()
    } catch {
      // Malformed URL — keep the raw dest rather than 500.
    }
  }

  // SG_AFFILIATE_CLICKS_V1 (2026-12-03): one structured line per redirect, read
  // from the Vercel runtime logs (`go_click`). This is the RAW count: bots, link
  // checkers and prefetchers included, which is why `bot` is classified here.
  // The human floor is the client-side GA4 `affiliate_click` event
  // (components/analytics/cta-click-tracker.tsx). No IP is logged.
  try {
    const ua = req.headers.get("user-agent") || ""
    console.log(
      JSON.stringify({
        evt: "go_click",
        slug: slug.toLowerCase(),
        ref: (req.nextUrl.searchParams.get("ref") || "").slice(0, 120),
        country: req.headers.get("x-vercel-ip-country") || "",
        referer: Boolean(req.headers.get("referer")),
        bot: BOT_UA.test(ua) || ua === "",
        ua: ua.slice(0, 160),
      }),
    )
  } catch {
    // Logging must never block the redirect.
  }

  const res = NextResponse.redirect(dest, 302)
  res.headers.set("X-Robots-Tag", "noindex, nofollow")
  res.headers.set("Cache-Control", "no-store")
  return res
}

import type { NextFetchEvent, NextRequest } from "next/server"

/*
 * Agent traffic from the edge: when a known AI crawler / AI assistant fetches a page, send ONE event
 * (time, host, path, client IP, user agent) to the app's agent-traffic ingest so Analytics can count
 * AI fetches per page. Human visits are never sent (only the user agents below match, and the ingest
 * drops anything outside its own bot list). Fire-and-forget after the response: it can never delay
 * or break the page. No-op unless the key and brand env vars are set, outside production, or for
 * another host. A per-instance cap bounds what a spoofed user agent can send.
 * The list mirrors the server-side bot taxonomy minus general search crawlers (Googlebot, bingbot)
 * and link-preview fetchers, which would dominate the volume.
 * Only pages and documents are reported (HTML pages, .md, .txt, .xml, .json): see isReportablePath.
 */
const AI_BOT_UA =
  /(ChatGPT-User|OAI-SearchBot|GPTBot|Claude-User|Claude-SearchBot|ClaudeBot|anthropic-ai|Perplexity-User|PerplexityBot|MistralAI-User|Google-CloudVertexBot|Google-GeminiNotebook|Google-NotebookLM|Google-Agent|Applebot|Amazonbot|Bytespider|CCBot|Meta-ExternalAgent|Meta-WebIndexer|Meta-ExternalFetcher|DuckAssistBot|ExaUser|ExaSearchBot|LinkupBot|Linkup-User|ShapBot|Shap-User|YouBot|AzureAI-SearchBot)/i
const INGEST_URL = "https://sg-geo-tool.replit.app/?action=agent_traffic_ingest"
const HOSTS = new Set(["geotoolbox.ai", "www.geotoolbox.ai"])
const MAX_PER_MINUTE = 120

// Files that are part of a page, not a page: images, icons, styles, scripts, fonts, media.
// The image optimizer fetches its source file with the visitor's user agent, so one crawler
// loading article images would otherwise outnumber every page fetch.
const ASSET_FILE = /\.(?:png|jpe?g|webp|gif|svg|ico|avif|bmp|css|m?js|map|woff2?|ttf|otf|eot|mp4|webm|mp3)$/i
// The same kind of file served by a route without a file extension.
const ASSET_ROUTE = /\/(?:opengraph-image|twitter-image)(?:\/[^/.]+|-[a-z0-9]{4,12})?$|\/(?:thumbnail|apple-icon)$/
// Proxied app, its API and background calls of the page: not content an AI reads.
const NOT_CONTENT = /^\/(?:app|api|consent)(?:\/|$)|^\/(?:index\.php|router\.php|assets\.php|campaign-public\.json|cbd-check)$/

export function isReportablePath(pathname: string): boolean {
  return !ASSET_FILE.test(pathname) && !ASSET_ROUTE.test(pathname) && !NOT_CONTENT.test(pathname)
}

let windowStart = 0
let sentInWindow = 0

export function reportAiBotHit(request: NextRequest, event?: NextFetchEvent): void {
  try {
    const key = process.env.SG_AGENT_TRAFFIC_KEY ?? ""
    const brandId = Number(process.env.SG_AGENT_TRAFFIC_BRAND_ID ?? "0")
    if (!key || !Number.isInteger(brandId) || brandId <= 0 || !event) return
    if (process.env.VERCEL_ENV !== "production") return
    const ua = request.headers.get("user-agent") ?? ""
    if (!ua || !AI_BOT_UA.test(ua)) return
    const host = (request.headers.get("host") ?? "").toLowerCase()
    if (!HOSTS.has(host)) return
    // Before the per-minute counter: a skipped file must not use up a page's place.
    if (!isReportablePath(request.nextUrl.pathname)) return

    const now = Date.now()
    if (now - windowStart > 60_000) {
      windowStart = now
      sentInWindow = 0
    }
    if (++sentInWindow > MAX_PER_MINUTE) return

    const ip = (request.headers.get("x-vercel-forwarded-for") ?? request.headers.get("x-real-ip") ?? "").split(",")[0].trim()
    const body = JSON.stringify({
      brand_id: brandId,
      idempotency_key: `edge-${crypto.randomUUID()}`,
      events: [
        {
          ts: new Date(now).toISOString(),
          host,
          path: request.nextUrl.pathname, // query strings are never sent
          ip: ip || null,
          ua: ua.slice(0, 1024),
          status_code: null, // unknown at this point: the response has not been produced yet
        },
      ],
    })
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 3000)
    event.waitUntil(
      fetch(INGEST_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-Key": key, ...(process.env.SG_EDGE_SECRET ? { "x-sg-edge": process.env.SG_EDGE_SECRET } : {}) },
        body,
        signal: ctrl.signal,
      })
        .catch(() => undefined)
        .finally(() => clearTimeout(timer)),
    )
  } catch {
    // never affect the page
  }
}

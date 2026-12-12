import { sanitizePublicPayload } from "@/lib/campaign"

/**
 * Flash campaign public state, cached at the edge for every visitor (lib/campaign.ts reads it on each page view).
 *
 * Why a route of our own instead of the /app rewrite: the app's front end rewrites the upstream Cache-Control and
 * adds a cookie, so the CDN never caches /app?action=campaign_public and every page view would reach the origin.
 * Not under /api: next.config.ts rewrites /api/* to the app.
 *
 * Contract: the same body for every visitor, only validated fields, no cookie. Any upstream error, timeout (3 s),
 * non-JSON or invalid shape answers {"live":false}, so the site stays dark rather than guessing.
 * Accepted staleness: up to 30 s at the edge plus up to 30 s in the fetch cache after a run starts or is cancelled.
 */
const UPSTREAM = "https://sg-geo-tool.replit.app/app?action=campaign_public"
const TIMEOUT_MS = 3000

export async function GET(): Promise<Response> {
  let body: Record<string, unknown> = { live: false }
  try {
    const r = await fetch(UPSTREAM, {
      headers: { Accept: "application/json", ...(process.env.SG_EDGE_SECRET ? { "x-sg-edge": process.env.SG_EDGE_SECRET } : {}) },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 30 },
    })
    if (r.ok && (r.headers.get("content-type") ?? "").includes("json")) body = sanitizePublicPayload(await r.json())
  } catch {
    body = { live: false }
  }
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=0",
      "X-Content-Type-Options": "nosniff",
    },
  })
}

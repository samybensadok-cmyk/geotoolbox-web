/**
 * First-party, consent-free funnel counters for in-article widgets and cards (2026-12-10; per-slug/locale 2026-12-27).
 * Posts to the PHP `widget_bridge_event` action (same origin via the /index.php rewrite), which bumps a daily
 * aggregate counter and a per-locale/slug daily row: no identity is sent or stored. Fire-and-forget; never throws.
 */
export type BridgeEvent = "imp" | "start" | "result" | "view" | "click" | "details" | "copy"

export type BridgeMeta = {
  locale?: string
  slug?: string
}

export function bridgeBeacon(e: BridgeEvent, tool: string, meta?: BridgeMeta): void {
  try {
    if (typeof navigator === "undefined") return
    const payload: Record<string, string> = { e, tool }
    const locale = meta?.locale?.trim()
    const slug = meta?.slug?.trim()
    if (locale) payload.locale = locale
    if (slug && slug.length <= 64) payload.slug = slug
    const body = JSON.stringify(payload)
    const url = "/index.php?action=widget_bridge_event"
    if (typeof navigator.sendBeacon === "function" && navigator.sendBeacon(url, new Blob([body], { type: "text/plain" }))) return
    void fetch(url, { method: "POST", body, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {})
  } catch {
    /* counters never break the page */
  }
}

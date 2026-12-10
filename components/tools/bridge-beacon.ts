/**
 * First-party, consent-free funnel counters for the in-article widgets (2026-12-10). Posts to the
 * PHP `widget_bridge_event` action (same origin via the /index.php rewrite), which bumps a daily
 * name+count row: no identity is sent or stored. Fire-and-forget; never throws.
 */
export type BridgeEvent = "view" | "click" | "details"

export function bridgeBeacon(e: BridgeEvent, tool: string): void {
  try {
    if (typeof navigator === "undefined") return
    const body = JSON.stringify({ e, tool })
    const url = "/index.php?action=widget_bridge_event"
    if (typeof navigator.sendBeacon === "function" && navigator.sendBeacon(url, new Blob([body], { type: "text/plain" }))) return
    void fetch(url, { method: "POST", body, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {})
  } catch {
    /* counters never break the page */
  }
}

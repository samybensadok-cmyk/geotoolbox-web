/** Hostname the reader checked, kept as typed (www included: www and apex can differ). Same rule as
 *  the trial page's prefill (signup.phtml SG_WIDGET_SITE_PREFILL), so a host shown here is never
 *  dropped there. */
export function cleanHost(raw: string | undefined | null): string {
  const t = (raw ?? "").trim()
  if (!t) return ""
  let h = ""
  try {
    h = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`).hostname.toLowerCase().replace(/\.$/, "")
  } catch {
    return ""
  }
  return h.length <= 253 && /^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(h) ? h : ""
}


/** Host for the sitemap bridge: the site the extracted URLs belong to (a sitemap can be served from a
 *  CDN host). The host of at least 80% of the first 200 URLs (www ignored), else "" (ambiguous: no
 *  trial prefill, no bridge). */
export function sitemapSiteHost(r: { resolvedFrom: string; urls: { loc: string }[] }): string {
  const sample = r.urls.slice(0, 200)
  const n = new Map<string, number>()
  for (const u of sample) {
    try { const h = new URL(u.loc).hostname.replace(/^www\./, ""); n.set(h, (n.get(h) ?? 0) + 1) } catch { /* skip */ }
  }
  let best = "", c = 0
  for (const [h, k] of n) if (k > c) { best = h; c = k }
  return sample.length > 0 && c >= 0.8 * sample.length ? best : ""
}

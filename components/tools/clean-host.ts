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


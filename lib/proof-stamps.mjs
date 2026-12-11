// proof-stamps.mjs — shared by lib/proof-stats.ts (the build-time "historical"
// label) and scripts/check-proof-stats-age.mjs (the weekly heartbeat), so the
// page and the alert can never disagree on how old the proof numbers are.
//
// Rule (both sides): a proof surface is HISTORICAL when
//   buildTime − oldestRead > MAX_PROOF_AGE_DAYS
// where buildTime = Date.now() of the process that evaluates it (the Vercel
// build for pages, the GitHub runner for the heartbeat; both UTC clocks) and
// oldestRead = UTC midnight of the OLDEST read date among the figures that
// surface shows (the GSC script's run date, or a hand-entered `asOf`).
// The page label only flips on a build; the heartbeat covers the gap.

export const MAX_PROOF_AGE_DAYS = 35

// "Sept": Node prints September that way in en-GB short dates.
const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Sept: 8, Oct: 9, Nov: 10, Dec: 11 }

/** "2026-12-11" or "11 Dec 2026" → UTC midnight in ms. Anything else throws. */
export function parseStamp(value) {
  if (typeof value !== "string") throw new Error(`proof stamp is not a string: ${JSON.stringify(value)}`)
  const s = value.trim()
  let y, mo, d
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (m) { y = Number(m[1]); mo = Number(m[2]) - 1; d = Number(m[3]) }
  else {
    m = /^(\d{1,2}) ([A-Z][a-z]{2,3}) (\d{4})$/.exec(s)
    if (m && m[2] in MONTHS) { y = Number(m[3]); mo = MONTHS[m[2]]; d = Number(m[1]) }
    else throw new Error(`proof stamp not parseable: ${JSON.stringify(value)}`)
  }
  const ms = Date.UTC(y, mo, d)
  const back = new Date(ms)
  // Date.UTC rolls impossible dates over ("31 Nov" -> 1 Dec): refuse them.
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo || back.getUTCDate() !== d) {
    throw new Error(`proof stamp is not a real date: ${JSON.stringify(value)}`)
  }
  return ms
}

/**
 * @param {Record<string, string>} stamps  label → read date
 * @param {number} [now]
 * @returns {{ oldestKey: string, oldestRead: string, ageDays: number, isHistorical: boolean }}
 */
export function freshness(stamps, now = Date.now()) {
  const entries = Object.entries(stamps)
  if (entries.length === 0) throw new Error("proof freshness: no stamps given")
  const parsed = entries.map(([k, v]) => [k, parseStamp(v)])
  const [oldestKey, oldest] = parsed.reduce((a, b) => (b[1] < a[1] ? b : a))
  const ageMs = now - oldest
  return {
    oldestKey,
    oldestRead: new Date(oldest).toISOString().slice(0, 10),
    ageDays: Math.floor(ageMs / 86400e3), // display only
    isHistorical: ageMs > MAX_PROOF_AGE_DAYS * 86400e3,
  }
}

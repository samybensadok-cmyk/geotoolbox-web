import type { ApiModel, RateSet, Workload } from "./api-cost-data"

export const FRESH_DAYS = 45
export const OLD_DAYS = 120
export const UNSTATED_LONG_LIMIT = 100_000
export const LIMITS = {
  requests: 100_000_000,
  inTok: 1_000_000,
  outTok: 200_000,
  cachePct: 100,
} as const

export type AgeState = "fresh" | "aging" | "old" | "invalid"
export type Exclusion =
  | "old"
  | "drifted"
  | "invalidDate"
  | "noStep"
  | "contextInput"
  | "contextOutput"
  | "contextCombined"
  | "longUnstated"
  | "batchReference"

export type CostRow = {
  id: string
  rates: RateSet
  next: (RateSet & { from: string }) | null
  longTier: boolean
  monthly: number
  per1k: number
  peakMonthly: number | null
  age: AgeState
  excluded: Exclusion | null
  cacheUnstated: boolean
  batchUnstated: boolean
}

export type BaselineDiff =
  | { kind: "none" }
  | { kind: "same" }
  | { kind: "under1"; dir: "less" | "more" }
  | { kind: "over99less" }
  | { kind: "pct"; pct: number }

export type ParseWholeResult =
  | { ok: true; value: number }
  | { ok: false; reason: "invalid" | "max" }

/** Relative floating-point tie tolerance (avoids false ties on tiny sub-cent 1-request bills). */
function isCostTie(a: number, b: number): boolean {
  return Math.abs(a - b) <= Math.max(1e-9, 1e-6 * Math.max(Math.abs(a), Math.abs(b)))
}

/** Strict calendar-date check (YYYY-MM-DD, rejects impossible dates like 2026-02-30). */
export function isValidIsoDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const ms = Date.parse(`${iso}T00:00:00Z`)
  if (!Number.isFinite(ms)) return false
  return new Date(ms).toISOString().slice(0, 10) === iso
}

export function ageState(checkedAt: string, today: string): AgeState {
  if (!isValidIsoDate(checkedAt) || !isValidIsoDate(today)) return "invalid"
  const days = Math.floor(
    (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${checkedAt}T00:00:00Z`)) / 86_400_000
  )
  if (!Number.isFinite(days) || days < 0) return "invalid"
  if (days > OLD_DAYS) return "old"
  return days > FRESH_DAYS ? "aging" : "fresh"
}

export function costRow(
  m: ApiModel,
  w: Workload,
  today: string,
  drifted: readonly string[] = []
): CostRow {
  const validToday = isValidIsoDate(today)
  let step: (RateSet & { from: string }) | null = null
  if (validToday) {
    for (const p of m.prices) {
      if (isValidIsoDate(p.from) && p.from <= today) step = p
    }
  }
  const activeStep = step ?? m.prices[0]
  const next = validToday ? m.prices.find((p) => isValidIsoDate(p.from) && p.from > today) ?? null : null
  const longTier =
    m.long.kind === "tier" && (m.long.inclusive ? w.inTok >= m.long.at : w.inTok > m.long.at)
  const rates: RateSet =
    longTier && m.long.kind === "tier"
      ? m.long.rates
      : { in: activeStep.in, cached: activeStep.cached, out: activeStep.out }

  const cachePct = w.batch ? 0 : w.cachePct
  const cachedTok = (w.inTok * cachePct) / 100
  const mult = w.batch ? (m.batch ?? 1) : 1
  const perRequest =
    (((w.inTok - cachedTok) * rates.in +
      cachedTok * (rates.cached ?? rates.in) +
      w.outTok * rates.out) *
      mult) /
    1_000_000
  const monthly = perRequest * w.requests

  const age = ageState(m.checkedAt, today)
  let excluded: Exclusion | null = null
  if (drifted.includes(m.id)) {
    excluded = "drifted"
  } else if (age === "invalid") {
    excluded = "invalidDate"
  } else if (!step) {
    excluded = "noStep"
  } else if (age === "old") {
    excluded = "old"
  } else if (m.limits.maxInput != null && w.inTok > m.limits.maxInput) {
    excluded = "contextInput"
  } else if (m.limits.maxOutput != null && w.outTok > m.limits.maxOutput) {
    excluded = "contextOutput"
  } else if (m.limits.maxCombined != null && w.inTok + w.outTok > m.limits.maxCombined) {
    excluded = "contextCombined"
  } else if (m.long.kind === "unstated" && w.inTok > UNSTATED_LONG_LIMIT) {
    excluded = "longUnstated"
  } else if (w.batch && m.batch === null) {
    excluded = "batchReference"
  }

  return {
    id: m.id,
    rates,
    next,
    longTier,
    monthly,
    per1k: perRequest * 1_000,
    peakMonthly: m.peakMultiplier ? monthly * m.peakMultiplier : null,
    age,
    excluded,
    cacheUnstated: cachedTok > 0 && rates.cached === null,
    batchUnstated: w.batch && m.batch === null,
  }
}

export type RankedResult = {
  ranked: CostRow[]
  batchReferences: CostRow[]
  excluded: CostRow[]
  cheapestIds: string[]
  /** Subset of cheapestIds whose price doubles during peak UTC hours. */
  cheapestPeakIds: string[]
}

/** Ranked rows cheapest first (deterministic tie-break by id), plus separate Batch reference and excluded buckets. */
export function rankRows(rows: readonly CostRow[]): RankedResult {
  const ranked = rows
    .filter((r) => !r.excluded)
    .sort((a, b) => {
      if (isCostTie(a.monthly, b.monthly)) {
        // Prefer deterministic non-peak cost ahead of a peak-variable model on an exact off-peak tie, then id.
        const aVar = a.peakMonthly !== null ? 1 : 0
        const bVar = b.peakMonthly !== null ? 1 : 0
        if (aVar !== bVar) return aVar - bVar
        return a.id.localeCompare(b.id)
      }
      return a.monthly - b.monthly
    })

  const batchReferences = rows
    .filter((r) => r.excluded === "batchReference")
    .sort((a, b) => (isCostTie(a.monthly, b.monthly) ? a.id.localeCompare(b.id) : a.monthly - b.monthly))

  const excluded = rows.filter((r) => r.excluded !== null && r.excluded !== "batchReference")

  let cheapestIds: string[] = []
  let cheapestPeakIds: string[] = []
  if (ranked.length > 0 && ranked[0].monthly > 0) {
    const minMonthly = ranked[0].monthly
    const winners = ranked.filter((r) => isCostTie(r.monthly, minMonthly))
    cheapestIds = winners.map((r) => r.id)
    cheapestPeakIds = winners.filter((r) => r.peakMonthly !== null && r.peakMonthly > r.monthly).map((r) => r.id)
  }

  return { ranked, batchReferences, excluded, cheapestIds, cheapestPeakIds }
}

/** Honest percentage comparison against baseline: distinguishes exact equality, <1% diff, and >99% less. */
export function vsBaseline(row: CostRow, base: CostRow | undefined): BaselineDiff {
  if (!base || base.excluded || row.excluded || !(base.monthly > 0)) return { kind: "none" }
  const diff = row.monthly - base.monthly
  if (Math.abs(diff) <= 1e-9) return { kind: "same" }
  const ratio = (row.monthly / base.monthly - 1) * 100
  if (row.monthly > 0 && ratio <= -99.5) return { kind: "over99less" }
  const rounded = Math.round(ratio)
  if (rounded === 0) return { kind: "under1", dir: diff < 0 ? "less" : "more" }
  return { kind: "pct", pct: rounded }
}

/**
 * Strict non-negative whole-number parser supporting plain digits or properly grouped thousands
 * using one consistent separator (space/NBSP/NNBSP, comma, dot, or apostrophe).
 * Rejects decimals ("1.5", "2,50"), malformed groups ("1..2"), negative numbers, and over-limit values.
 */
export function parseWholeStrict(raw: string, max: number): ParseWholeResult {
  const s = raw.trim()
  if (!s) return { ok: false, reason: "invalid" }
  let digits: string
  if (/^\d{1,12}$/.test(s)) {
    digits = s
  } else if (/^\d{1,3}(?:,\d{3})+$/.test(s)) {
    digits = s.replace(/,/g, "")
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(s)) {
    digits = s.replace(/\./g, "")
  } else if (/^\d{1,3}(?:[ \u00a0\u202f]\d{3})+$/.test(s)) {
    digits = s.replace(/[ \u00a0\u202f]/g, "")
  } else if (/^\d{1,3}(?:['’]\d{3})+$/.test(s)) {
    digits = s.replace(/['’]/g, "")
  } else {
    return { ok: false, reason: "invalid" }
  }
  const n = Number(digits)
  if (!Number.isSafeInteger(n) || n < 0) return { ok: false, reason: "invalid" }
  if (n > max) return { ok: false, reason: "max" }
  return { ok: true, value: n }
}

/**
 * Strict ASCII hostname normalizer for the calculator → free-scan bridge.
 * Accepts bare domains or http(s) URLs, preserves subdomains and www, strips one trailing dot,
 * valid port, path, query, and fragment. Rejects credentials, @, percent-encoding, non-ASCII,
 * control/whitespace characters, backslashes, IPs, localhost, and punycode (xn--) labels.
 */
export function cleanApiCostHost(raw: string | undefined | null): string {
  const s = raw ?? ""
  // Reject control chars (including CR/LF/TAB/NUL) BEFORE trimming spaces so TS and PHP match 1-to-1.
  if (/[\u0000-\u001f\u007f]/.test(s)) return ""
  const trimmed = s.replace(/^ +| +$/g, "")
  if (!trimmed) return ""
  // Reject embedded whitespace, backslashes, credentials, or non-ASCII.
  if (/[\s\\@]/.test(trimmed)) return ""
  if (/[^\x20-\x7e]/.test(trimmed)) return ""

  // Reject non-http(s) schemes explicitly (e.g. javascript:, ftp:, mailto:, data:).
  let rest = trimmed
  const schemeMatch = /^([a-z][a-z0-9+.-]*):\/\//i.exec(rest)
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase()
    if (scheme !== "http" && scheme !== "https") return ""
    rest = rest.slice(schemeMatch[0].length)
  } else if (/^[a-z][a-z0-9+.-]*:(?!\d+(?:[/?#]|$))/i.test(rest)) {
    return ""
  }

  // Extract authority before first path/query/fragment delimiter and reject percent-encoding inside authority.
  const authEnd = rest.search(/[/?#]/)
  const authority = authEnd === -1 ? rest : rest.slice(0, authEnd)
  if (!authority || authority.includes("%") || authority.includes("@")) return ""

  // Validate optional port.
  let hostPart = authority
  const colonIdx = authority.indexOf(":")
  if (colonIdx !== -1) {
    if (authority.indexOf(":", colonIdx + 1) !== -1) return "" // IPv6 or malformed
    const portStr = authority.slice(colonIdx + 1)
    if (!/^\d{1,5}$/.test(portStr)) return ""
    const port = Number(portStr)
    if (port < 1 || port > 65535) return ""
    hostPart = authority.slice(0, colonIdx)
  }

  const host = hostPart.toLowerCase().replace(/\.$/, "")
  if (!host || host.length > 253) return ""
  if (host === "localhost" || host.endsWith(".localhost")) return ""
  if (!/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)) return ""
  if (host.split(".").some((label) => label.startsWith("xn--"))) return ""
  return host
}

/**
 * Read-only evidence and catalog validator shared between scripts/check-api-cost-data.mjs
 * and app/[locale]/blog/[slug]/page.tsx (server-only — never imported by client components).
 *
 * Eliminates any tracked generated status file in prebuild while guaranteeing that an article
 * price edit automatically moves affected rows out of the ranking (fail-closed on missing files).
 */
import { readFileSync, existsSync } from "node:fs"
import { join } from "node:path"
import { API_MODELS, UNPRICED_MODELS, API_COST_PRESETS, type Evidence } from "./api-cost-data"
import { API_COST_PLACEMENTS, apiCostAttributionRef } from "./api-cost-placements"
import { ageState, isValidIsoDate } from "./api-cost-math"

export type EvidenceReport = {
  errors: string[]
  warnings: string[]
  drifted: string[]
  erroredModels: string[]
  unpricedMissing: string[]
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/**
 * Boundary-aware token check:
 * - "$1" matches "$1", "$1.", "$1)" but NOT "$1.50", "$1,000", or "11$1".
 * - "50%" matches "50%" but NOT "150%" or "0.50%".
 */
export function lineHasEvidenceToken(line: string, token: string): boolean {
  const body = esc(token)
  const prefix = /^[$0-9]/.test(token) ? "(?<![\\d.$])" : ""
  const suffix = /\d$/.test(token) ? "(?!\\d)(?!\\.\\d)(?!,\\d)" : token.endsWith("%") ? "(?!\\d)" : ""
  return new RegExp(`${prefix}${body}${suffix}`).test(line)
}

/** Format numeric dollar rate into canonical text forms that may appear in an article ("$2", "$2.00", "$0.075"). */
function dollarForms(n: number): string[] {
  const forms = new Set<string>()
  forms.add(`$${n}`)
  forms.add(`$${n.toFixed(2)}`)
  if (Number.isInteger(n)) forms.add(`$${n}`)
  if (n < 1) {
    const s3 = n.toFixed(3).replace(/0+$/, "")
    forms.add(`$${s3}`)
  }
  return [...forms]
}

function tokenPos(line: string, token: string, fromIdx = 0): number {
  const body = esc(token)
  const prefix = /^[$0-9]/.test(token) ? "(?<![\\d.$])" : ""
  const suffix = /\d$/.test(token) ? "(?!\\d)(?!\\.\\d)(?!,\\d)" : token.endsWith("%") ? "(?!\\d)" : ""
  const re = new RegExp(`${prefix}${body}${suffix}`, "g")
  re.lastIndex = fromIdx
  const m = re.exec(line)
  return m ? m.index : -1
}

function evidenceOrderedRates(evList: readonly Evidence[], inAmt: number, outAmt: number): boolean {
  const inForms = dollarForms(inAmt)
  const outForms = dollarForms(outAmt)
  // Prefer single-evidence line where an input form precedes an output form; fallback to separate lines if split.
  for (const e of evList) {
    const tokens = [e.anchor, ...e.has]
    const joined = tokens.join(" ")
    for (const inf of inForms) {
      const iPos = tokenPos(joined, inf, 0)
      if (iPos === -1) continue
      for (const outf of outForms) {
        if (tokenPos(joined, outf, iPos + inf.length) !== -1) return true
      }
    }
  }
  return evidenceMentionsRate(evList, inAmt) && evidenceMentionsRate(evList, outAmt)
}

function dateLabelForms(iso: string): string[] {
  const ms = Date.parse(`${iso}T00:00:00Z`)
  if (!Number.isFinite(ms)) return [iso]
  const d = new Date(ms)
  const shortMonth = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(d)
  const longMonth = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(d)
  return [iso, shortMonth, longMonth]
}

function evidenceMentionsDate(evList: readonly Evidence[], iso: string): boolean {
  const forms = dateLabelForms(iso)
  return evList.some((e) => forms.some((f) => e.anchor.includes(f) || e.has.some((t) => t.includes(f))))
}

function evidenceMentionsRate(evList: readonly Evidence[], amount: number): boolean {
  const forms = dollarForms(amount)
  return evList.some((e) =>
    e.has.some((tok) => forms.includes(tok)) || forms.some((f) => lineHasEvidenceToken(e.anchor, f))
  )
}

let cachedReport: { root: string; day: string; report: EvidenceReport } | null = null

export function validateApiCostCatalog(
  root: string,
  today = new Date().toISOString().slice(0, 10),
  opts?: { useCache?: boolean }
): EvidenceReport {
  if (opts?.useCache && cachedReport && cachedReport.root === root && cachedReport.day === today) {
    return cachedReport.report
  }

  const errors: string[] = []
  const warnings: string[] = []
  const drifted: string[] = []
  const erroredModels: string[] = []
  const unpricedMissing: string[] = []
  const markModelError = (id: string, msg: string) => {
    errors.push(msg)
    if (!erroredModels.includes(id)) erroredModels.push(id)
  }
  const ids = new Set<string>()
  const fileCache = new Map<string, string[] | null>()

  const linesOf = (slug: string): string[] | null => {
    if (!fileCache.has(slug)) {
      const file = join(root, "content", "blog", `${slug}.mdx`)
      fileCache.set(slug, existsSync(file) ? readFileSync(file, "utf8").split("\n") : null)
    }
    return fileCache.get(slug) ?? null
  }

  const evidenceHolds = (e: Evidence): boolean => {
    const lines = linesOf(e.file)
    if (!lines) return false
    return lines.some((l) => l.includes(e.anchor) && e.has.every((t) => lineHasEvidenceToken(l, t)))
  }

  for (const m of API_MODELS) {
    if (ids.has(m.id)) errors.push(`${m.id}: duplicate id`)
    ids.add(m.id)

    if (!/^https:\/\/[^\s]+$/.test(m.vendorUrl)) errors.push(`${m.id}: invalid vendorUrl ${m.vendorUrl}`)
    if (!isValidIsoDate(m.checkedAt) || m.checkedAt > today) {
      errors.push(`${m.id}: bad or future checkedAt ${m.checkedAt}`)
    }

    const lim = m.limits
    for (const [k, v] of Object.entries(lim)) {
      if (v != null && (!Number.isFinite(v) || v <= 0)) errors.push(`${m.id}: invalid limit ${k}=${v}`)
    }

    const rateSets = [...m.prices, ...(m.long.kind === "tier" ? [m.long.rates] : [])]
    for (const r of rateSets) {
      if (!Number.isFinite(r.in) || !(r.in > 0) || !Number.isFinite(r.out) || !(r.out > 0)) {
        errors.push(`${m.id}: input/output rate must be finite and > 0`)
      }
      if (r.cached !== null && (!Number.isFinite(r.cached) || !(r.cached > 0 && r.cached <= r.in))) {
        errors.push(`${m.id}: cached rate out of range`)
      }
    }
    if (m.long.kind === "tier" && (!Number.isFinite(m.long.at) || m.long.at <= 0)) {
      errors.push(`${m.id}: long-tier threshold must be > 0`)
    }
    if (m.batch !== null && (!Number.isFinite(m.batch) || !(m.batch > 0 && m.batch <= 1))) {
      errors.push(`${m.id}: batch multiplier out of range`)
    }
    if (m.peakMultiplier !== undefined && (!Number.isFinite(m.peakMultiplier) || m.peakMultiplier <= 1)) {
      errors.push(`${m.id}: peakMultiplier must be > 1`)
    }

    m.prices.forEach((p, i) => {
      if (!isValidIsoDate(p.from)) markModelError(m.id, `${m.id}: invalid step date ${p.from}`)
      if (i > 0 && p.from <= m.prices[i - 1].from) markModelError(m.id, `${m.id}: price steps not strictly ascending`)
      if (!evidenceOrderedRates(m.evidence, p.in, p.out)) {
        markModelError(m.id, `${m.id}: step ${p.from} base rates ($${p.in}/$${p.out}) not bound in order to evidence`)
      }
      if (i > 0 && !evidenceMentionsDate(m.evidence, p.from)) {
        markModelError(m.id, `${m.id}: scheduled step date ${p.from} not bound to evidence`)
      }
    })

    if (!m.evidence.length) errors.push(`${m.id}: no evidence`)
    for (const e of m.evidence) {
      if (!linesOf(e.file)) {
        errors.push(`${m.id}: content/blog/${e.file}.mdx not found`)
        if (!drifted.includes(m.id)) drifted.push(m.id)
        continue
      }
      if (!evidenceHolds(e)) {
        warnings.push(`${m.id}: "${e.anchor}" in ${e.file} no longer shows ${e.has.join(", ") || "this text"}`)
        if (!drifted.includes(m.id)) drifted.push(m.id)
      }
    }

    const st = ageState(m.checkedAt, today)
    if (st !== "fresh") warnings.push(`${m.id}: ${st}, checked ${m.checkedAt}`)
  }

  for (const u of UNPRICED_MODELS) {
    const fileOk = linesOf(u.evidence.file) !== null
    if (!fileOk) {
      errors.push(`${u.id}: content/blog/${u.evidence.file}.mdx not found`)
      unpricedMissing.push(u.id)
      continue
    }
    const stillUnannounced = evidenceHolds(u.evidence)
    if (stillUnannounced && ids.has(u.id)) {
      errors.push(`${u.id}: present in API_MODELS while ${u.evidence.file} says pricing is not announced`)
    }
    if (!stillUnannounced) {
      warnings.push(`${u.id}: "not announced" sentence is gone from ${u.evidence.file}, review`)
      unpricedMissing.push(u.id)
    }
  }

  for (const [presetId, preset] of Object.entries(API_COST_PRESETS)) {
    const seen = new Set<string>()
    for (const modelId of preset.models) {
      if (!ids.has(modelId)) errors.push(`preset ${presetId}: unknown model ${modelId}`)
      if (seen.has(modelId)) errors.push(`preset ${presetId}: duplicate model ${modelId}`)
      seen.add(modelId)
    }
    if (!preset.models.includes(preset.baseline)) errors.push(`preset ${presetId}: baseline not in models`)
    if (preset.models.length < 3) errors.push(`preset ${presetId}: fewer than 3 models`)
  }

  const seenRefs = new Set<string>()
  for (const [key, placement] of Object.entries(API_COST_PLACEMENTS)) {
    const [locale, slug] = key.split("/")
    const preset = API_COST_PRESETS[placement.preset]
    if (!preset) {
      errors.push(`${key}: unknown preset ${placement.preset}`)
    } else if (placement.highlight && !preset.models.includes(placement.highlight)) {
      errors.push(`${key}: highlight ${placement.highlight} not in preset ${placement.preset}`)
    }
    const ref = apiCostAttributionRef(locale, slug)
    if (ref.length > 64 || !/^blog[a-z0-9:_-]+$/.test(ref)) {
      errors.push(`${key}: invalid attribution ref "${ref}" (${ref.length} chars)`)
    }
    if (seenRefs.has(ref)) errors.push(`${key}: duplicate attribution ref "${ref}"`)
    seenRefs.add(ref)
  }

  const report: EvidenceReport = {
    errors,
    warnings,
    drifted: drifted.sort(),
    erroredModels: erroredModels.sort(),
    unpricedMissing: unpricedMissing.sort(),
  }
  if (opts?.useCache) cachedReport = { root, day: today, report }
  return report
}

/** Fail-closed helper for Server Components: excludes both drifted AND errored model IDs at runtime. */
export function getRuntimeApiCostStatus(today = new Date().toISOString().slice(0, 10)): {
  drifted: string[]
  unpricedMissing: string[]
} {
  try {
    const rep = validateApiCostCatalog(process.cwd(), today, { useCache: true })
    const combined = Array.from(new Set([...rep.drifted, ...rep.erroredModels])).sort()
    return { drifted: combined, unpricedMissing: rep.unpricedMissing }
  } catch {
    // Fail closed if filesystem evidence is unavailable in a runtime bundle.
    return {
      drifted: API_MODELS.map((m) => m.id),
      unpricedMissing: UNPRICED_MODELS.map((u) => u.id),
    }
  }
}

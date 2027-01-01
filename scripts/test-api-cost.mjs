// Golden math, boundary, parser, hostname normalization, evidence-token, placement,
// kill-switch, and source-hygiene tests for the API Cost Calculator.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { API_MODELS, API_COST_PRESETS, WORKLOADS } from "../lib/api-cost-data.ts"
import {
  ageState,
  cleanApiCostHost,
  costRow,
  isValidIsoDate,
  parseWholeStrict,
  rankRows,
  vsBaseline,
} from "../lib/api-cost-math.ts"
import { lineHasEvidenceToken, validateApiCostCatalog } from "../lib/api-cost-evidence.ts"
import { API_COST_PLACEMENTS, apiCostAttributionRef } from "../lib/api-cost-placements.ts"
import { ARTICLE_WIDGETS, TWIN_WIDGET_HEADINGS } from "../lib/article-widgets.ts"
import { CLAUDE_CONNECTOR_CARDS } from "../lib/claude-connector-cards.ts"
import { BRAND_BATTLE_WIDGETS } from "../lib/brand-battle-widgets.ts"
import { composeArticleBody } from "../lib/article-body-compose.ts"
import { getPostBySlug } from "../lib/content.ts"
import { planPickerReady } from "../lib/plan-picker-data.ts"

const root = join(import.meta.dirname, "..")
const byId = new Map(API_MODELS.map((m) => [m.id, m]))
const approx = (actual, expected, tol = 0.005, label = "") => {
  assert.ok(Math.abs(actual - expected) <= tol, `${label}: expected ${expected} ± ${tol}, got ${actual}`)
}

// 1. Catalog & evidence integrity
const report = validateApiCostCatalog(root, "2026-12-31")
assert.equal(report.errors.length, 0, `Catalog errors: ${report.errors.join("; ")}`)
assert.equal(report.drifted.length, 0, `Drifted models: ${report.drifted.join(", ")}`)
assert.equal(report.unpricedMissing.length, 0, `Unpriced missing: ${report.unpricedMissing.join(", ")}`)
assert.equal(API_MODELS.some((m) => m.id === "grok-5"), true, "grok-5 has official API prices since 2026-12-31")

// 2. Evidence token boundary checks
assert.equal(lineHasEvidenceToken("costs $1 per 1M", "$1"), true)
assert.equal(lineHasEvidenceToken("costs $1.50 per 1M", "$1"), false)
assert.equal(lineHasEvidenceToken("costs $1,000 per month", "$1"), false)
assert.equal(lineHasEvidenceToken("Batch takes 50% off", "50%"), true)
assert.equal(lineHasEvidenceToken("up to 150% faster", "50%"), false)
assert.equal(lineHasEvidenceToken("fee of 0.50%", "50%"), false)

// 3. Support chip golden figures (matching content/blog/ai-token-cost.mdx)
const D = "2026-12-28"
const support = WORKLOADS.support
approx(costRow(byId.get("gpt-6-3-astra"), support, D).monthly, 5520, 0.005, "Astra support")
approx(costRow(byId.get("gpt-6-2-sol"), support, D).monthly, 1380, 0.005, "Sol support")
approx(costRow(byId.get("claude-sonnet-5-6"), support, D).monthly, 1380, 0.005, "Sonnet support")
approx(costRow(byId.get("mistral-large-4"), support, D).monthly, 357, 0.005, "Mistral support")
const dsSupport = costRow(byId.get("deepseek-v4-1-flash"), support, D)
approx(dsSupport.monthly, 90, 0.005, "DeepSeek support off-peak")
approx(dsSupport.peakMonthly, 180, 0.005, "DeepSeek support peak")
approx(costRow(byId.get("gpt-6-luna"), support, D).monthly, 69, 0.005, "Luna support")
approx(costRow(byId.get("claude-haiku-5-5"), support, D).monthly, 69, 0.005, "Haiku support")

// 4. Coding chip golden figures (including live-verified cached rates)
const coding = WORKLOADS.coding
approx(costRow(byId.get("kimi-k3-1-pro"), coding, D).monthly, 44.1, 0.005, "Kimi 3.1 Pro coding 85% cache")
approx(costRow(byId.get("kimi-k3"), coding, D).monthly, 66.15, 0.005, "Kimi K3 coding 85% cache")
approx(costRow(byId.get("kimi-k3-1-pro"), { ...coding, cachePct: 0 }, D).monthly, 90, 0.005, "Kimi 3.1 Pro coding 0% cache")
approx(costRow(byId.get("kimi-k3"), { ...coding, cachePct: 0 }, D).monthly, 135, 0.005, "Kimi K3 coding 0% cache")
approx(costRow(byId.get("gpt-6-3-astra"), coding, D).monthly, 166.2, 0.005, "Astra coding")
approx(costRow(byId.get("grok-4-7"), coding, D).monthly, 39.75, 0.005, "Grok 4.7 coding")
approx(costRow(byId.get("glm-5-4"), coding, D).monthly, 26.13, 0.005, "GLM-5.4 coding with verified $0.26 cache")
approx(costRow(byId.get("gpt-6-luna"), coding, D).monthly, 2.205, 0.001, "Luna coding with verified $0.01 cache")
approx(costRow(byId.get("gemini-3-8-flash"), coding, "2026-12-31").monthly, 16.5375, 0.001, "3.8 Flash Dec coding")
// Unconfirmed cached rate fallback (Qwen4-35B-A3B has cached: null)
const q35 = costRow(byId.get("qwen4-35b-a3b"), coding, D)
assert.equal(q35.cacheUnstated, true)
assert.equal(costRow(byId.get("qwen4-35b-a3b"), { ...coding, inTok: 0 }, D).cacheUnstated, false)

// 5. Gemini 3.8 Flash scheduled Jan 1, 2027 rollover (RAG chip)
const rag = WORKLOADS.rag
const f38Dec = costRow(byId.get("gemini-3-8-flash"), rag, "2026-12-31")
const f38Jan = costRow(byId.get("gemini-3-8-flash"), rag, "2027-01-01")
approx(f38Dec.monthly, 2062.5, 0.005, "3.8 Flash RAG Dec 31")
assert.equal(f38Dec.next?.from, "2027-01-01")
approx(f38Jan.monthly, 4125, 0.005, "3.8 Flash RAG Jan 1")
assert.equal(f38Jan.next, null)

// 6. Long-prompt & context boundaries (exclusive vs inclusive + maxInput/maxOutput/maxCombined)
approx(costRow(byId.get("gpt-6-3-astra"), { requests: 1, inTok: 272_000, outTok: 0, cachePct: 0, batch: false }, D).monthly, 2.176, 1e-6, "Astra 272K")
approx(costRow(byId.get("gpt-6-3-astra"), { requests: 1, inTok: 272_001, outTok: 0, cachePct: 0, batch: false }, D).monthly, 4.352016, 1e-6, "Astra 272K+1")
assert.equal(costRow(byId.get("gpt-6-3-astra"), { requests: 1, inTok: 1000, outTok: 150_000, cachePct: 0, batch: false }, D).excluded, "contextOutput")
assert.equal(costRow(byId.get("gpt-6-3-astra"), { requests: 1, inTok: 950_000, outTok: 1_000, cachePct: 0, batch: false }, D).excluded, "contextInput")
assert.equal(costRow(byId.get("gpt-6-2-sol"), { requests: 1, inTok: 950_000, outTok: 1_000, cachePct: 0, batch: false }, D).excluded, "contextInput")
assert.equal(costRow(byId.get("claude-haiku-5-5"), { requests: 1, inTok: 1_000, outTok: 150_000, cachePct: 0, batch: false }, D).excluded, "contextOutput")
assert.equal(costRow(byId.get("claude-opus-5-6"), { requests: 1, inTok: 1_000, outTok: 150_000, cachePct: 0, batch: false }, D).excluded, "contextOutput")
assert.equal(costRow(byId.get("gemini-4-neon"), { requests: 1, inTok: 1_000, outTok: 70_000, cachePct: 0, batch: false }, D).excluded, "contextOutput")
assert.equal(costRow(byId.get("kimi-k3-1-pro"), { requests: 1, inTok: 150_000, outTok: 1_000, cachePct: 0, batch: false }, D).excluded, null)
assert.equal(costRow(byId.get("kimi-k3"), { requests: 1, inTok: 150_000, outTok: 1_000, cachePct: 0, batch: false }, D).excluded, null)
approx(costRow(byId.get("grok-4-7"), { requests: 1, inTok: 199_999, outTok: 1_000, cachePct: 0, batch: false }, D).monthly, 0.405998, 1e-6, "Grok 4.7 199,999")
approx(costRow(byId.get("grok-4-7"), { requests: 1, inTok: 200_000, outTok: 1_000, cachePct: 0, batch: false }, D).monthly, 0.812, 1e-6, "Grok 4.7 200,000")
approx(costRow(byId.get("claude-haiku-5-5"), { requests: 1, inTok: 100_000, outTok: 0, cachePct: 0, batch: false }, D).monthly, 0.01, 1e-7, "Haiku 100K")
approx(costRow(byId.get("claude-haiku-5-5"), { requests: 1, inTok: 100_001, outTok: 0, cachePct: 0, batch: false }, D).monthly, 0.0500005, 1e-7, "Haiku 100K+1")
assert.equal(costRow(byId.get("gemini-4-hydrogen"), { requests: 1, inTok: 1_000_000, outTok: 200_000, cachePct: 0, batch: false }, D).excluded, "contextOutput")
assert.equal(costRow(byId.get("gemini-4-hydrogen"), { requests: 1, inTok: 1_000_000, outTok: 60_000, cachePct: 0, batch: false }, D).excluded, "contextCombined")
assert.equal(costRow(byId.get("gemini-3-8-flash"), { requests: 1, inTok: 10_000, outTok: 70_000, cachePct: 0, batch: false }, D).excluded, "contextOutput")
assert.equal(costRow(byId.get("mistral-large-4"), { requests: 1, inTok: 150_000, outTok: 1_000, cachePct: 0, batch: false }, D).excluded, "longUnstated")

// 7. Batch mode separation (unconfirmed batch models move to batchReferences, never win ranking)
const batchW = WORKLOADS.batch
const batchRows = API_COST_PRESETS.chinese.models.map((id) => costRow(byId.get(id), batchW, D))
const batchRanked = rankRows(batchRows)
approx(costRow(byId.get("gpt-6-3-astra"), batchW, D).monthly, 2200, 0.005, "Astra batch")
approx(costRow(byId.get("grok-4-7"), batchW, D).monthly, 720, 0.005, "Grok 4.7 batch")
assert.equal(batchRanked.batchReferences.some((r) => r.id === "deepseek-v4-1-flash"), true)
assert.equal(batchRanked.ranked.some((r) => r.id === "deepseek-v4-1-flash"), false)

// 8. Joint winner & peak range tie-breaking + relative tie tolerance on tiny sub-cent bills
const chineseSupport = rankRows(API_COST_PRESETS.chinese.models.map((id) => costRow(byId.get(id), support, D)))
assert.deepEqual(chineseSupport.cheapestIds, ["minimax-m3-1-flash", "deepseek-v4-1-flash"])
assert.deepEqual(chineseSupport.cheapestPeakIds, ["deepseek-v4-1-flash"])
const tinyW = { requests: 1, inTok: 100, outTok: 100, cachePct: 0, batch: false }
const tinyRanked = rankRows([costRow(byId.get("mistral-large-4"), tinyW, D), costRow(byId.get("gpt-6-luna"), tinyW, D)])
assert.deepEqual(tinyRanked.cheapestIds, ["gpt-6-luna"])

// 9. Date validation & age states
assert.equal(isValidIsoDate("2026-02-30"), false)
assert.equal(isValidIsoDate("2026-12-28"), true)
assert.equal(ageState("2026-11-13", "2026-12-28"), "fresh") // 45 days
assert.equal(ageState("2026-11-12", "2026-12-28"), "aging") // 46 days
assert.equal(ageState("2026-08-30", "2026-12-28"), "aging") // 120 days
assert.equal(ageState("2026-08-29", "2026-12-28"), "old") // 121 days
assert.equal(ageState("2027-01-01", "2026-12-28"), "invalid") // future date rejected

// 10. Baseline diff precision
const fakeBase = { ...dsSupport, monthly: 1000, excluded: null }
assert.deepEqual(vsBaseline({ ...dsSupport, monthly: 1000, excluded: null }, fakeBase), { kind: "same" })
assert.deepEqual(vsBaseline({ ...dsSupport, monthly: 997, excluded: null }, fakeBase), { kind: "under1", dir: "less" })
assert.deepEqual(vsBaseline({ ...dsSupport, monthly: 1003, excluded: null }, fakeBase), { kind: "under1", dir: "more" })
assert.deepEqual(vsBaseline({ ...dsSupport, monthly: 1, excluded: null }, fakeBase), { kind: "over99less" })

// 11. Strict numeric input parser
assert.deepEqual(parseWholeStrict("10 000", 100_000), { ok: true, value: 10_000 })
assert.deepEqual(parseWholeStrict("10.000", 100_000), { ok: true, value: 10_000 })
assert.deepEqual(parseWholeStrict("10,000", 100_000), { ok: true, value: 10_000 })
assert.deepEqual(parseWholeStrict("0", 100_000), { ok: true, value: 0 })
assert.deepEqual(parseWholeStrict("1.5", 100_000), { ok: false, reason: "invalid" })
assert.deepEqual(parseWholeStrict("2,50", 100_000), { ok: false, reason: "invalid" })
assert.deepEqual(parseWholeStrict("1..2", 100_000), { ok: false, reason: "invalid" })
assert.deepEqual(parseWholeStrict("100001", 100_000), { ok: false, reason: "max" })
assert.deepEqual(parseWholeStrict("", 100_000), { ok: false, reason: "invalid" })
assert.deepEqual(parseWholeStrict("-5", 100_000), { ok: false, reason: "invalid" })

// 12. Strict hostname normalization (shared contract with free-scan.phtml)
assert.equal(cleanApiCostHost("https://www.Example.com/pricing?q=1#top"), "www.example.com")
assert.equal(cleanApiCostHost("example.com:443/path"), "example.com")
assert.equal(cleanApiCostHost("example.com."), "example.com")
assert.equal(cleanApiCostHost("user@host.com"), "")
assert.equal(cleanApiCostHost("https://user:pass@example.com"), "")
assert.equal(cleanApiCostHost("bücher.de"), "")
assert.equal(cleanApiCostHost("xn--bcher-kva.example"), "")
assert.equal(cleanApiCostHost("%65xample.com"), "")
assert.equal(cleanApiCostHost("example.com\nfoo"), "")
assert.equal(cleanApiCostHost("example.com\n"), "")
assert.equal(cleanApiCostHost("\texample.com"), "")
assert.equal(cleanApiCostHost("127.0.0.1"), "")
assert.equal(cleanApiCostHost("localhost"), "")
assert.equal(cleanApiCostHost("javascript:alert(1)"), "")

// 13. All 23 placements via real getPostBySlug() + composeArticleBody()
const keys = Object.keys(API_COST_PLACEMENTS)
assert.equal(keys.length, 23, `Expected 23 placements, got ${keys.length}`)
for (const key of keys) {
  const [locale, slug] = key.split("/")
  assert.equal(slug.includes("claude"), false, `${key} must not target a Claude slug`)
  assert.equal(Boolean(CLAUDE_CONNECTOR_CARDS[key]), false, `${key} overlaps CLAUDE_CONNECTOR_CARDS`)
  assert.equal(Boolean(BRAND_BATTLE_WIDGETS[key]), false, `${key} overlaps BRAND_BATTLE_WIDGETS`)
  assert.equal(Boolean(TWIN_WIDGET_HEADINGS[key]), false, `${key} overlaps TWIN_WIDGET_HEADINGS`)
  if (locale === "en") assert.equal(Boolean(ARTICLE_WIDGETS[slug]), false, `${key} overlaps ARTICLE_WIDGETS`)

  const post = getPostBySlug(slug, locale)
  assert.ok(post, `Post ${key} not found`)
  const composed = composeArticleBody(post, planPickerReady)
  assert.equal(composed.apiCost.injected, true, `${key} failed to inject`)
  assert.equal(composed.widget.injected, false)
  assert.equal(composed.connector.injected, false)
  assert.equal(composed.brandBattle.injected, false)
  assert.equal(composed.inlineCta.injected, false)
  assert.equal((composed.source.match(/<ApiCostCalculator\b/g) ?? []).length, 1, `${key} must inject once`)
  assert.equal(/<InlineCta\b/.test(composed.source), false, `${key} must suppress InlineCta`)
  assert.ok(apiCostAttributionRef(locale, slug).length <= 64, `${key} ref > 64 chars`)
}

// 14. Kill-switch restores InlineCta & ignoreEnvKillSwitch bypasses it
const grokPost = getPostBySlug("grok-5", "en")
process.env.API_COST_CALC_DISABLED_SLUGS = "en/grok-5"
try {
  const off = composeArticleBody(grokPost, planPickerReady)
  assert.equal(off.apiCost.injected, false)
  assert.equal(off.inlineCta.injected, true)
  const forced = composeArticleBody(grokPost, planPickerReady, { ignoreEnvKillSwitch: true })
  assert.equal(forced.apiCost.injected, true)
} finally {
  delete process.env.API_COST_CALC_DISABLED_SLUGS
}

// 15. Unmapped controls remain unchanged
for (const [locale, slug] of [["en", "claude-pricing"], ["en", "best-ai-model"], ["en", "kimi-k3-vs-claude"]]) {
  const post = getPostBySlug(slug, locale)
  assert.ok(post)
  const c = composeArticleBody(post, planPickerReady)
  assert.equal(c.apiCost.injected, false, `Control ${locale}/${slug} must not inject API calculator`)
}

// 16. Source hygiene (zero h1-h6, zero fetch, zero Copilot mention, zero "you save")
const frameSrc = readFileSync(join(root, "components/blog/api-cost-frame.tsx"), "utf8")
const widgetSrc = readFileSync(join(root, "components/tools/api-cost-calculator.tsx"), "utf8")
for (const [name, src] of [["api-cost-frame.tsx", frameSrc], ["api-cost-calculator.tsx", widgetSrc]]) {
  assert.equal(/<h[1-6]\b/i.test(src), false, `${name} must not contain h1-h6`)
  assert.equal(/\bfetch\s*\(/.test(src), false, `${name} must not call fetch()`)
  assert.equal(/\bcopilot\b/i.test(src), false, `${name} must not promise Copilot in free scan`)
  assert.equal(/\byou save\b/i.test(src), false, `${name} must not claim "you save"`)
}

console.log(`✓ api-cost tests: ${API_MODELS.length} models + 23 placements + boundaries + strict parsers + kill-switch + source hygiene passed`)

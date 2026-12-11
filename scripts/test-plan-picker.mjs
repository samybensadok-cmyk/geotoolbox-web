// Plan picker gate tests (wave 4, 2026-12-11): fresh data renders; past the window, an edited price, or a
// renamed brand heading does not. Run: node --experimental-strip-types --no-warnings scripts/test-plan-picker.mjs
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { PLAN_PICKER_PAGES, PLAN_PICKER_MAX_AGE_DAYS, planPickerReady, planPickerMissingStrings, planPickerFresh } from "../lib/plan-picker-data.ts"
import * as frame from "../lib/plan-picker-fresh.ts"

const root = join(import.meta.dirname, "..")
let fail = 0
const ok = (c, m) => { if (!c) { fail++; console.error("FAIL", m) } }
const src = (key) => {
  const [l, s] = key.split("/")
  return readFileSync(l === "en" ? join(root, "content", "blog", `${s}.mdx`) : join(root, "content", l, "blog", `${s}.mdx`), "utf8")
}
for (const [key, page] of Object.entries(PLAN_PICKER_PAGES)) {
  const [locale, slug] = key.split("/")
  const post = { locale, slug }
  const day = Date.parse(`${page.checkedAt}T00:00:00Z`)
  const s = src(key)
  ok(planPickerReady("plan-picker", post, s, day + 86_400_000), `${key}: ready the day after the check`)
  ok(planPickerReady("plan-picker", post, s, day + PLAN_PICKER_MAX_AGE_DAYS * 86_400_000), `${key}: ready on the last day of the window`)
  ok(!planPickerReady("plan-picker", post, s, day + (PLAN_PICKER_MAX_AGE_DAYS + 1) * 86_400_000), `${key}: hidden one day past the window`)
  ok(!planPickerReady("plan-picker", post, s, day - 86_400_000), `${key}: hidden before the check date (clock skew / typo)`)
  // Every priced string, edited ONLY on its own source line (the row/sentence that vouches for it): the
  // picker must go dark even though the same number may survive elsewhere on the page (r2).
  const L = s.split("\n").map((l) => l.replace(/[\s\u00a0\u202f]+/g, " ")) // NBSP before € in twins
  for (const r of page.rungs) {
    for (const [v, anchor] of [[r.price, r.anchor ?? r.detail], [r.price2, r.anchor2 ?? r.anchor ?? r.detail], [r.tableCell, r.detail]]) {
      if (!v || !/\d/.test(v)) continue
      // every line that pairs the anchor with the value (a sentence repeated in the intro vouches too)
      const idx = L.map((l, i) => (l.replace(/\*\*/g, "").includes(anchor ?? "") && l.includes(v) ? i : -1)).filter((i) => i >= 0)
      if (!idx.length) { ok(false, `${key}: no source line for "${v}"`); continue }
      const edited = [...L]; for (const i of idx) edited[i] = edited[i].split(v).join("EDITED")
      ok(!planPickerReady("plan-picker", post, edited.join("\n"), day + 86_400_000), `${key}: "${v}" edited on its own line -> hidden`)
    }
  }
  ok(!planPickerReady("plan-picker", post, s.replace(`## ${page.brandHeading}`, "## Renamed"), day + 86_400_000), `${key}: hidden when the brand heading is renamed`)
}
// Whole-token match (Sol r1): a removed "0 €" row must not be "found" inside "90 €".
const tok = { rungs: [{ label: "x", plan: "x", price: "0 €" }], brandHeading: "B" }
ok(planPickerMissingStrings(tok, "Max 90 €\n## B").length === 1, "0 € not matched inside 90 €")
ok(planPickerMissingStrings(tok, "<td>0 €</td>\n## B").length === 0, "0 € matched as its own token")
ok(planPickerMissingStrings({ rungs: [{ label: "x", plan: "x", price: "$20/mo" }], brandHeading: "B" }, "$120/mo\n## B").length === 1, "$20/mo not matched inside $120/mo")
// The frame's freshness copy (lib/plan-picker-fresh.ts) must agree with the data file's.
ok(frame.PLAN_PICKER_MAX_AGE_DAYS === PLAN_PICKER_MAX_AGE_DAYS, "same window in both files")
for (const d of [-1, 0, 1, 29, 30, 31, 60]) {
  const now = Date.parse("2026-12-11T00:00:00Z") + d * 86_400_000
  ok(frame.planPickerFreshDate("2026-12-11", now) === planPickerFresh({ checkedAt: "2026-12-11" }, now), `fresh agrees at day ${d}`)
}
// Row scope (Neon r1): an edited Max row must not pass because "$100/mo" still appears in prose.
{
  const key = "en/claude-pricing", page = PLAN_PICKER_PAGES[key], s = src(key)
  const maxRow = s.split("\n").find((l) => l.includes("<strong>Max</strong>"))
  ok(maxRow && maxRow.includes("$100/mo"), "fixture: EN Max row holds $100/mo")
  const edited = s.replace(maxRow, maxRow.replace("$100/mo", "$110/mo"))
  ok(edited.includes("$100/mo"), "fixture: $100/mo still appears elsewhere (API credit prose)")
  ok(planPickerMissingStrings(page, edited).includes("$100/mo"), "edited Max row detected despite the prose copy")
}
// Markdown pipe row (Sol r2): an edited Max cell must not pass via the "$100/mo API credit" text.
{
  const page = { rungs: [{ label: "x", plan: "Max", price: "$100/mo", detail: "5x Pro usage, $100/mo API credit" }], brandHeading: "B" }
  ok(planPickerMissingStrings(page, "| Max | $100/mo | 5x Pro usage, $100/mo API credit |\n## B").length === 0, "pipe row: whole cell found")
  ok(planPickerMissingStrings(page, "| Max | $110/mo | 5x Pro usage, $100/mo API credit |\n## B").includes("$100/mo"), "pipe row: edited cell detected")
}
ok(planPickerMissingStrings({ rungs: [{ label: "x", plan: "x", price: "$8", anchor: "Pay" }], brandHeading: "B" }, "Pay $8.99 now\n## B").length === 1, "$8 not matched inside $8.99")
ok(planPickerReady("ai-readiness", { locale: "en", slug: "x" }, "", Date.now()), "other tools pass the gate")
console.log(fail ? `✗ plan-picker: ${fail} failure(s)` : `✓ plan-picker: ${Object.keys(PLAN_PICKER_PAGES).length} pages, gate tests pass`)
process.exit(fail ? 1 : 0)

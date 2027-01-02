/**
 * Tests for lib/seo-tokens.ts — the $MONTH/$YEAR title tokens.
 *
 *   node --experimental-strip-types scripts/test-seo-tokens.mjs
 *
 * Date logic rots silently, and the whole point of the freshness gate is that a
 * lapsed post must NOT claim the current month. That failure is invisible in
 * review, so it gets a fixture instead.
 */
import { resolveDateTokens, isWithinFreshnessWindow, effectiveTokenDate } from "../lib/seo-tokens.ts"

let pass = 0
const failures = []

function eq(actual, expected, label) {
  if (actual === expected) { pass++; return }
  failures.push(`${label}\n    expected: ${JSON.stringify(expected)}\n    actual:   ${JSON.stringify(actual)}`)
}

const AUG10 = new Date(Date.UTC(2026, 7, 10))
const SEP02 = new Date(Date.UTC(2026, 8, 2))
const MAR2027 = new Date(Date.UTC(2027, 2, 2))

// ---------------------------------------------------------------- locale forms
const fresh = { updated: "2026-08-07", recheckBy: "2026-08-14" }
eq(resolveDateTokens("ChatGPT Pricing $MONTH_YEAR: Plans", "en", fresh, AUG10),
   "ChatGPT Pricing August 2026: Plans", "en $MONTH_YEAR")
eq(resolveDateTokens("Prix ChatGPT en $MONTH_YEAR", "fr", fresh, AUG10),
   "Prix ChatGPT en août 2026", "fr keeps month lowercase mid-sentence")
eq(resolveDateTokens("Precio de ChatGPT en $MONTH_YEAR", "es", fresh, AUG10),
   "Precio de ChatGPT en agosto de 2026", "es inserts its own 'de'")
eq(resolveDateTokens("$MONTH_YEAR : le guide", "fr", fresh, AUG10),
   "Août 2026 : le guide", "token at offset 0 is capitalised")
eq(resolveDateTokens("Guide $MONTH $YEAR", "en", fresh, AUG10),
   "Guide August 2026", "$MONTH and $YEAR separately")

// ------------------------------------------------------- the freshness gate
// recheckBy in the future -> current month
eq(resolveDateTokens("X $MONTH_YEAR", "en", fresh, AUG10), "X August 2026",
   "inside recheckBy window -> current month")
// recheckBy passed -> pin to `updated`, NOT today
eq(resolveDateTokens("X $MONTH_YEAR", "en", fresh, SEP02), "X August 2026",
   "recheckBy lapsed -> pinned to updated month, not September")
eq(resolveDateTokens("X $MONTH_YEAR", "en", fresh, MAR2027), "X August 2026",
   "long-abandoned post never promotes itself to March 2027")
// refreshing the post moves it forward again
eq(resolveDateTokens("X $MONTH_YEAR", "en", { updated: "2026-09-01", recheckBy: "2026-09-30" }, SEP02),
   "X September 2026", "bumping updated/recheckBy moves the title forward")

// no recheckBy -> updated + grace window
eq(resolveDateTokens("X $MONTH_YEAR", "en", { updated: "2026-08-01" }, AUG10), "X August 2026",
   "no recheckBy, inside grace -> current month")
eq(resolveDateTokens("X $MONTH_YEAR", "en", { updated: "2026-06-01" }, SEP02), "X June 2026",
   "no recheckBy, past 60d grace -> pinned to updated")
eq(resolveDateTokens("X $MONTH_YEAR", "en", { updated: "2026-08-01" }, SEP02), "X September 2026",
   "no recheckBy, still inside 60d grace on Sep 2 -> current month")
// falls back to `date` when there is no `updated`
eq(resolveDateTokens("X $MONTH_YEAR", "en", { date: "2026-01-05" }, SEP02), "X January 2026",
   "no updated -> pins to date")
// no signals at all -> plain Yoast behaviour
eq(resolveDateTokens("X $MONTH_YEAR", "en", {}, SEP02), "X September 2026",
   "no date signals -> always current")

// recheckBy boundary: due today is not yet overdue
eq(isWithinFreshnessWindow({ recheckBy: "2026-08-10" }, AUG10), true, "recheckBy === today is still fresh")
eq(isWithinFreshnessWindow({ recheckBy: "2026-08-09" }, AUG10), false, "recheckBy yesterday is stale")

// ------------------------------- $UPDATED_MONTH_YEAR never follows the clock
// The failure this prevents: a post updated 2026-07-15 is still INSIDE the 60-day
// grace on 2026-09-01, so $MONTH_YEAR renders "September" — but nobody verified
// anything in September. Any phrase asserting a verification month must pin.
const jul = { updated: "2026-07-15" }
eq(resolveDateTokens("Grok pricing, current to $MONTH_YEAR", "en", jul, new Date(Date.UTC(2026, 8, 1))),
   "Grok pricing, current to September 2026", "$MONTH_YEAR does follow the clock inside grace (the hazard)")
eq(resolveDateTokens("Grok pricing, current to $UPDATED_MONTH_YEAR", "en", jul, new Date(Date.UTC(2026, 8, 1))),
   "Grok pricing, current to July 2026", "$UPDATED_MONTH_YEAR pins to updated even while fresh")
eq(resolveDateTokens("verified $UPDATED_MONTH_YEAR pricing", "en", fresh, MAR2027),
   "verified August 2026 pricing", "$UPDATED_MONTH_YEAR pins when lapsed too")
eq(resolveDateTokens("Comparatif vérifié en $UPDATED_MONTH_YEAR.", "fr", jul, SEP02),
   "Comparatif vérifié en juillet 2026.", "fr locale form")
eq(resolveDateTokens("datos verificados en $UPDATED_MONTH_YEAR", "es", jul, SEP02),
   "datos verificados en julio de 2026", "es locale form, with its 'de'")
eq(resolveDateTokens("$UPDATED_MONTH_YEAR : le point", "fr", jul, SEP02),
   "Juillet 2026 : le point", "capitalised at offset 0")
// both tokens in one string resolve independently
eq(resolveDateTokens("Guide $MONTH_YEAR, verified $UPDATED_MONTH_YEAR", "en", jul, new Date(Date.UTC(2026, 8, 1))),
   "Guide September 2026, verified July 2026", "the two tokens coexist and differ")

// ------------------------------------- $YEAR never goes back to an older year
const JAN2 = new Date(Date.UTC(2027, 0, 2))
const JAN3 = new Date(Date.UTC(2027, 0, 3))
const nov3 = { updated: "2026-11-03" } // grace ends 2027-01-02
eq(resolveDateTokens("Guide ($YEAR)", "en", nov3, new Date(Date.UTC(2026, 11, 31))), "Guide (2026)", "$YEAR on New Year's Eve")
eq(resolveDateTokens("Guide ($YEAR)", "en", nov3, JAN2), "Guide (2027)", "$YEAR, last fresh day")
eq(resolveDateTokens("Guide ($YEAR)", "en", nov3, JAN3), "Guide (2027)", "$YEAR keeps 2027 the day after the window closes")
eq(resolveDateTokens("Guide ($YEAR)", "en", nov3, new Date(Date.UTC(2028, 5, 1))), "Guide (2027)", "$YEAR of an abandoned post stops at its last fresh year")
eq(resolveDateTokens("X $YEAR", "en", { updated: "2026-12-29", recheckBy: "2026-12-14" }, JAN3), "X 2026", "recheckBy lapsed in 2026 -> still 2026")
eq(resolveDateTokens("X $YEAR", "en", { updated: "2026-12-30", recheckBy: "2027-01-01" }, JAN3), "X 2027", "recheckBy lapsed in 2027 -> 2027")
eq(resolveDateTokens("X $YEAR", "en", { updated: "2027-01-05", recheckBy: "2026-12-14" }, new Date(Date.UTC(2027, 0, 6))), "X 2027", "updated after a lapsed recheckBy -> year of updated")
eq(resolveDateTokens("X $YEAR", "en", { date: "2026-01-05" }, JAN3), "X 2026", "only `date`, long lapsed -> 2026")
eq(resolveDateTokens("X $MONTH $YEAR", "en", nov3, JAN3), "X November 2026", "$MONTH $YEAR stays one date")
eq(resolveDateTokens("X $MONTH_YEAR", "en", nov3, JAN3), "X November 2026", "$MONTH_YEAR rule unchanged")
eq(resolveDateTokens("Guía $MONTH de $YEAR", "es", nov3, JAN3), "Guía noviembre de 2026", "es $MONTH de $YEAR stays one date")
eq(resolveDateTokens("Guide $YEAR (checked in $MONTH)", "en", nov3, JAN3), "Guide 2027 (checked in November)", "a separate $MONTH does not pull $YEAR back")
eq(resolveDateTokens("X $YEAR", "en", { updated: "2028-01-05", recheckBy: "2026-12-14" }, JAN3), "X 2027", "future `updated` never runs ahead of the clock")
eq(resolveDateTokens("X $YEAR", "en", { updated: "2026-10-01", recheckBy: new Date("2026-12-31T05:00:00Z") }, new Date("2027-01-01T02:00:00Z")), "X 2026", "a deadline with a time of day ends with its UTC day")
eq(resolveDateTokens("X $YEAR", "en", { updated: "2026-10-01", recheckBy: "2026-12-32" }, JAN3), "X 2026", "an impossible recheckBy is ignored, not rolled into 2027")
{ // never decreases, day by day over three years
  let ok = true
  for (const s of [nov3, { updated: "2026-12-29", recheckBy: "2026-12-14" }, { updated: "2026-12-30", recheckBy: "2027-01-01" }, { date: "2026-06-01" }]) {
    let prev = 0
    for (let d = Date.UTC(2026, 11, 30); d < Date.UTC(2029, 11, 30); d += 86_400_000) {
      const y = Number(resolveDateTokens("$YEAR", "en", s, new Date(d)))
      if (y < prev) ok = false
      prev = y
    }
  }
  eq(ok, true, "$YEAR never decreases")
}

// ------------------------------------------------------------------ no-ops
eq(resolveDateTokens("Plain title, no tokens", "en", fresh, AUG10),
   "Plain title, no tokens", "untouched when no token present")
eq(resolveDateTokens("Costs $20/mo", "en", fresh, AUG10),
   "Costs $20/mo", "a bare $ is not a token")
eq(resolveDateTokens("", "en", fresh, AUG10), "", "empty string")

// gray-matter can hand back Date objects for unquoted YAML dates
eq(resolveDateTokens("X $MONTH_YEAR", "en", { updated: new Date(Date.UTC(2026, 5, 1)) }, SEP02),
   "X June 2026", "accepts Date objects, not just YYYY-MM-DD strings")

// effectiveTokenDate is the seam the above rides on
eq(effectiveTokenDate(fresh, AUG10).toISOString().slice(0, 10), "2026-08-10", "fresh -> today")
eq(effectiveTokenDate(fresh, SEP02).toISOString().slice(0, 10), "2026-08-07", "stale -> updated")

// ------------------------------------------------------------------- report
if (failures.length) {
  console.error(`\n${failures.length} FAILED, ${pass} passed:\n`)
  for (const f of failures) console.error("  ✗ " + f + "\n")
  process.exit(1)
}
console.log(`seo-tokens: ${pass} assertions passed`)

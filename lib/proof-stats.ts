/**
 * proof-stats.ts — single source of truth for the live proof numbers shown on
 * the service pages. Every surface (ProofResults band, GrowthCharts, hero
 * phrasing, case study, FAQ, OG images) reads from here so no number can drift.
 *
 * The Google figures come from `scripts/update-proof-stats.mjs`, which
 * regenerates `proof-stats.generated.json` from the Search Console API. Its 48h
 * GitHub Action (`.github/workflows/update-proof-stats.yml`) is PAUSED (the
 * GSC_SA_KEY secret is not set), so the script is run by hand for now.
 * Freshness is enforced instead: `proofFreshness` below labels the stamps
 * "historical" on any build where the oldest shown read date is past
 * MAX_PROOF_AGE_DAYS, and `.github/workflows/proof-stats-heartbeat.yml` fails
 * weekly on the same rule (`lib/proof-stamps.mjs`). DO NOT hand-edit the Google numbers here — they come
 * from the JSON. Manual fields (Bing AI-citations, weeksToResult) remain below
 * with their own "as of" stamp.
 *
 * PROVENANCE — read before editing:
 *  - `google.*` → Google Search Console API for the geotoolbox.ai test domain.
 *    Real, unique, verifiable, EXACT counts (25k-row pagination, no Looker 1M-row
 *    cap). rankedKeywords/top10/top3 are unique queries over a TRAILING 28 full
 *    days ending 3 days back (never calendar month-to-date, which would reset to
 *    ~0 every 1st). Always framed as "in Google" / "ranked in Google".
 *  - `impressions` → `perDay` is Google-only while `source === "google"`; it
 *    becomes a Google+Bing blend automatically when the BING_WMT_API_KEY secret
 *    is configured (`source === "google+bing"`). Surfaces MUST label the figure
 *    from `source` — never hardcode "Google + Bing (combined)".
 *  - `aiCitations.total` → Bing Webmaster Tools "AI Performance" report. Total
 *    citation APPEARANCES over the report's 3-month view across Microsoft Copilot
 *    and partner AI assistants — a SAMPLE, NOT unique citations. NEVER attribute
 *    this number to ChatGPT / Perplexity / Google. MANUAL: that report has no
 *    public API (confirmed 2026-07-31; on Microsoft's backlog) — bump it by hand
 *    and update `aiCitations.asOf` at the same time.
 *  - `googleAiFeatures.impressions` → Google Search Console "Generative AI
 *    features" (Beta) report: appearances of our links INSIDE AI Overviews /
 *    AI Mode over the report's 3-month view. Google-side, Google-labelled — never
 *    blended with the Bing sample and never called "citations". MANUAL: not
 *    exposed by the Search Console API (searchAppearance returns no AI rows,
 *    verified 2026-08-28).
 *  - `weeksToResult` → TIME TO FIRST MEANINGFUL AI CITATION only. It is NOT a
 *    label for the Bing appearance total, and the Google totals were produced by
 *    about 7 weeks of active content publishing (domain indexed since April 2026,
 *    near-zero traffic until publishing began).
 */
import generated from "./proof-stats.generated.json"
import contentGenerated from "./content-counts.generated.json"
import { freshness } from "./proof-stamps.mjs"

// The API window ends 3 days before the run (GSC lag) — see
// scripts/update-proof-stats.mjs. `asOf` is the RUN date, so surfaces that
// state the window end must use this, not `asOf`.
const windowEnd = new Date(Date.parse(generated.generatedAt) - 3 * 86400e3)
  .toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })

export const proofStats = {
  // From the Search Console API via scripts/update-proof-stats.mjs (run date).
  asOf: generated.asOf,
  google: {
    rankedKeywords: generated.google.rankedKeywords,
    top10: generated.google.top10,
    top3: generated.google.top3,
    dailyImpressions: generated.impressions.perDay,
    windowDays: generated.google.windowDays,
    windowEnd,
  },
  impressions: {
    perDay: generated.impressions.perDay,
    source: generated.impressions.source as "google" | "google+bing",
  },
  monthly: generated.monthly,

  // Manual — Bing WMT "AI Performance" has no public API; bump by hand and
  // update `asOf` here in the same edit. Since 2026-10-07 this is the report's
  // "3 M" view (operator call: the 3-month total, not the 30 D view). The
  // window is stated on every surface via `windowLabel`; never call it trailing
  // 30 days. Read 11 Dec 2026: 3 M view = 11 Sep – 9 Dec 2026 (90 days).
  aiCitations: {
    total: 260800,
    avgCitedPages: 78,
    windowDays: 90,
    windowLabel: "3 months (11 Sep – 9 Dec 2026)",
    source: "Microsoft Copilot and partners",
    sampled: true,
    asOf: "11 Dec 2026",
  },
  // Manual — Google Search Console "Generative AI features" (Beta) report:
  // impressions where a geotoolbox.ai link appeared INSIDE a Google AI answer
  // (AI Overviews + AI Mode). This is the Google-side counterpart to the Bing
  // figure above and must never be merged with it or with `impressions.perDay`
  // (which is all-of-Search, AI features included).
  //   - An impression = the link was shown in the AI answer; for AI Overviews
  //     Google only counts it once the link is actually visible (i.e. after the
  //     user expands, when expansion is required). It is an APPEARANCE, not a
  //     click, and not "unique citations".
  //   - NOT available from the Search Console API: the `searchAppearance`
  //     dimension returns no AI-feature rows for this property (verified
  //     2026-08-28), so the automation script cannot pick it up. Hand-read from
  //     the GSC UI; bump `asOf` in the same edit, like the Bing field.
  //   - Since 2026-10-07 this is the report's "3 months" view (read 11 Dec
  //     2026: 10 Sep – 9 Dec 2026, tile shows "2.39m", stored rounded). The report gives no comparable preceding 3-month figure, so no
  //     growth multiple is published (the old 28-day `prevImpressions` is gone).
  googleAiFeatures: {
    impressions: 2390000,
    windowDays: 91,
    windowLabel: "3 months (10 Sep – 9 Dec 2026)",
    surfaces: "AI Overviews + AI Mode",
    source: "Google Search Console · Generative AI features (Beta)",
    asOf: "11 Dec 2026",
  },
  // TIME TO FIRST MEANINGFUL AI CITATION only — NOT a label for the Bing total.
  weeksToResult: 7,
} as const

export type ProofStats = typeof proofStats

// Age of the proof figures, evaluated at build time (server components only;
// never import this into a client component, or server and browser clocks
// could disagree). Every stamp a proof surface prints comes from one of these
// three reads, so the oldest of them dates the whole block.
export const proofFreshness = freshness({
  googleSearch: generated.generatedAt,
  googleAiFeatures: proofStats.googleAiFeatures.asOf,
  bingAiPerformance: proofStats.aiCitations.asOf,
})

// Published content counts — AUTOMATED as of 2026-08-28: `scripts/count-content
// .mjs` runs on npm `prebuild` (so every Vercel build recounts) and writes
// `content-counts.generated.json`. Counting rule mirrors `getAllPosts()`:
// .mdx minus draft minus noindex — what a visitor can actually reach.
// DO NOT hand-edit these numbers; fix the script if a count looks wrong.
// `totalArticles` is the blog total across the four counted locales.
export const contentCounts = {
  en: contentGenerated.en,
  fr: contentGenerated.fr,
  es: contentGenerated.es,
  de: contentGenerated.de,
  totalArticles: contentGenerated.en + contentGenerated.fr + contentGenerated.es + contentGenerated.de,
  asOf: contentGenerated.asOf,
} as const

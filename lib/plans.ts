// Single source of truth for pricing. Mirrors the backend plan config in
// inc/plan_limits.php (SG_PLAN_DEFAULTS) + the Stripe/Neon stripe_price_map on
// the Replit app. If the backend plan limits change, update this file too.
//
// 2026-07-27 SG_PRICING_V2 — operator decisions + measured-cost repricing:
//  - Free plan RETIRED from sale (backend keeps SG_PLAN_DEFAULTS['free'] only
//    as the fallback for anonymous/unknown accounts — not a sellable tier).
//  - Entry price $49 -> $99. Credit grants re-derived off MEASURED per-credit
//    COGS after the engine repricing (8-engine perkw fell 205cr -> 70cr).
//    Grants hold ~70-81% margin at full burn: 12,000 / 30,000 / 80,000 / 130,000.
//  - Prompts per brand raised to 50 (100 on Scale), matching Peec (50 @ EUR85)
//    and Profound (50 @ $99) at the same price point.
//
// 2026-07-28 SG_PRICING_V2.1 — segment-pure ladders (operator-approved):
//  - Two tabs, three cards each, no tier appears where its story breaks.
//
// 2026-07-28 SG_LADDER_V3 (operator + Codex synthesis) — the brand ladder
// scales on FOOTPRINT (prompts x engines, POOLED across brands), not brand
// count; the agency ladder scales on client capacity + white-label ops:
//      Brands & consultants -> Starter · Plus · Pro
//      Agencies             -> Growth · Scale · Enterprise
//  - Pooled prompts: Plus 100 / Pro 150 account-wide — a consultant splits
//    them across clients, a brand pours them into one program.
//  - Every advertised config is credit-fundable at WORST-case engine mix on
//    the brand tab (Plus 94%, Pro 91% of grant) and standard mix on agency.
//  - "Consultant" is a persona both tabs serve, not a tier; the $199 tier's
//    billing id stays 'consultant', display name is Plus.
//  - Agency ladder repriced UP: Growth $499/mo ($4,788/yr), Scale $999/mo
//    ($9,588/yr). Rationale: $399 was ~$20/brand incl. white-label reports;
//    agencies bill clients $500-2k/mo for the same deliverable.
//  - Scale brand cap: 25 (was unlimited). 130k credits realistically support
//    ~25-40 brands at Scale-typical configs; "unlimited" was a promise the
//    credit pool couldn't keep, and it undercut the $1,500+ Enterprise floor.
//    Unlimited brands are now Enterprise-only.
//  - 7-day free trial (card required): 25% of the monthly credit grant + max 3
//    generated articles during trial, full grant on first payment. T-24h
//    renewal reminder email.
//
// 2026-09-18 SG_TRIAL_V2 (operator call) — the trial now covers EVERY tier on
// the Brands & consultants ladder: Starter, Plus ('consultant') and Pro, plus
// Growth on the agency ladder. This supersedes SG_LADDER_V3.1, which had the
// trial on Starter + Growth only (it had pulled Pro and never gave it to Plus).
// Scale and Enterprise stay trial-free — those are assisted sales.
//   Trial brand caps (backend SG_TRIAL_BRAND_CAP): Starter 1, Plus 2, Pro 2,
//   Growth 3. Credits and the 3-article cap are plan-agnostic fractions.
//   ⚠️ trialDays here MUST match SG_TRIAL_PLANS in inc/plan_limits.php on the
//   Replit app. A card that advertises a trial the checkout does not grant is a
//   disclosed-trial breach (Terms §5), not a copy bug.
//  - `inheritsFrom` and `featured` are per-segment: a card must never
//    reference a tier the active tab doesn't show ("Everything in Growth,
//    plus:" on the Brands tab was the bug that forced this).

export type PlanId = "starter" | "consultant" | "pro" | "agency" | "scale" | "enterprise"

/** The two pricing-page tabs. Plans list every tab they appear under. */
export type PlanSegment = "brand" | "agency"

export type Plan = {
  id: PlanId
  /** which tabs render this plan as a card */
  segments: PlanSegment[]
  name: string
  /** monthly price in USD; null = custom/contact */
  priceMonthly: number | null
  /** annual price in USD (per year); null = custom/contact */
  priceYearly: number | null
  /** free-trial length in days (card required); undefined = no trial */
  trialDays?: number
  /** who it's for, one line (default; per-segment copy may override in messages) */
  tagline: string
  /** the four aligned quota rows shown on every card, in fixed order */
  quotas: {
    domains: string
    prompts: string
    engines: string
    scans: string
  }
  /** "Everything in {prev}, plus:" bullets (default; agency override in messages) */
  highlights: string[]
  /**
   * Carry-over line shown above highlights, PER SEGMENT — the named tier must
   * be a visible card on that tab, or the line reads as a broken reference.
   * null = base card of its ladder (self-contained highlights).
   */
  inheritsFrom: Record<PlanSegment, string | null>
  /** tabs on which this card is visually featured ("Most popular") */
  featured?: PlanSegment[]
  cta: { label: string; href: string }
}

const SIGNUP = "/app/?page=signup"
export const BOOK_CALL = "https://calendly.com/samy-bensadok/30min-call"

export const PLANS: Plan[] = [
  {
    id: "starter",
    segments: ["brand"],
    name: "Starter",
    priceMonthly: 99,
    priceYearly: 948,
    trialDays: 7,
    tagline: "One brand, tracked properly.",
    quotas: {
      domains: "1 brand",
      prompts: "50 questions",
      engines: "3 AI engines",
      scans: "Asked again every week",
    },
    inheritsFrom: { brand: null, agency: null },
    highlights: [
      "See who AI names for each question, and read every answer",
      "The pages to fix, each with a first step",
      "A plan for the page you are missing",
      "One sheet a month for your boss or client",
      "ChatGPT, Perplexity and Google AI Overviews",
    ],
    cta: { label: "Start 7-day free trial", href: SIGNUP },
  },
  {
    id: "consultant", // display name "Plus" since SG_LADDER_V3 — id kept for billing continuity
    segments: ["brand"],
    name: "Plus",
    priceMonthly: 199,
    priceYearly: 1908,
    trialDays: 7, // SG_TRIAL_V2 2026-09-18
    tagline: "A second brand, more engines, one shared pool of questions.",
    quotas: {
      domains: "Up to 3 brands",
      prompts: "100 questions, shared",
      engines: "Pick 5 of 8 AI engines",
      scans: "Asked again every week",
    },
    inheritsFrom: { brand: "Starter", agency: null },
    featured: ["brand"],
    highlights: [
      "Pick from Gemini, Claude, Google AI Mode, Copilot and Grok too",
      "30,000 credits a month for scans, briefs and articles",
      "1 year of history, 2 team seats",
    ],
    cta: { label: "Start 7-day free trial", href: SIGNUP },
  },
  {
    id: "pro",
    segments: ["brand"],
    name: "Pro",
    priceMonthly: 399,
    priceYearly: 3828,
    trialDays: 7, // SG_TRIAL_V2 2026-09-18 — trial restored on Pro (whole brand ladder)
    // Plus keeps the "Most popular" badge.
    // SG_PRO_TIER_V1 2026-07-28: brand-side depth tier filling the $199->$999
    // hole. All 8 engines on few brands; deliberately NO white-label or
    // unlimited seats so it cannot cannibalize Growth.
    tagline: "Every engine, full depth — fully funded weekly.",
    quotas: {
      domains: "Up to 5 brands",
      prompts: "150 questions, shared",
      engines: "All 8 AI engines",
      scans: "Asked again every week",
    },
    inheritsFrom: { brand: "Plus", agency: null },
    highlights: [
      "Every question on all 8 AI engines",
      "50,000 credits a month for scans, briefs and articles",
      "3 team seats",
    ],
    cta: { label: "Start 7-day free trial", href: SIGNUP },
  },
  {
    id: "agency",
    segments: ["agency"],
    name: "Growth",
    priceMonthly: 499,
    priceYearly: 4788,
    trialDays: 7,
    tagline: "Agencies scaling across a client roster.",
    quotas: {
      domains: "15 client brands",
      prompts: "50 questions per brand",
      engines: "Pick 5 of 8 AI engines",
      scans: "Asked again every week",
    },
    // Base card of the agency ladder — Consultant isn't on this tab, so the
    // highlights are self-contained (they fold in the Consultant-level tools).
    inheritsFrom: { brand: null, agency: null },
    highlights: [
      "The pages to fix for every client, each with a first step",
      "Your logo on every client report",
      "80,000 credits a month for scans, briefs and articles",
      "Unlimited team seats and history",
    ],
    featured: ["agency"],
    cta: { label: "Start 7-day free trial", href: SIGNUP },
  },
  {
    id: "scale",
    segments: ["agency"],
    name: "Scale",
    priceMonthly: 999,
    priceYearly: 9588,
    tagline: "Every engine, every prompt, at full depth.",
    quotas: {
      domains: "25 brands",
      prompts: "50 questions per brand",
      engines: "All 8 AI engines",
      scans: "Weekly, daily as an add-on",
    },
    inheritsFrom: { brand: null, agency: "Growth" },
    highlights: [
      "All 8 AI engines available for every brand",
      "130,000 credits a month for scans, briefs and articles",
      "Priority support",
      "One audit and strategy session on yearly plans",
    ],
    cta: { label: "Get started", href: SIGNUP },
  },
  {
    id: "enterprise",
    segments: ["agency"],
    name: "Enterprise",
    priceMonthly: null,
    priceYearly: null,
    tagline: "Custom contract, premium models, SSO and SLA for large orgs.",
    quotas: {
      domains: "Unlimited brands",
      prompts: "Unlimited questions",
      engines: "All 8 + premium models",
      scans: "Weekly, daily as an add-on",
    },
    inheritsFrom: { brand: null, agency: "Scale" },
    highlights: [
      "Unlimited brands & questions",
      "Premium frontier models (top-tier GPT, Claude & Gemini)",
      "Unlimited article generation",
      "Custom features & integrations built for your team",
      "Dedicated CSM + quarterly GEO strategy & QBR",
      "SSO / SAML, security review, DPA & 4-hour SLA",
      "Audit log, GDPR data export/erasure, per-tenant rate limits",
      "Priority API access (coming soon)",
      "White-glove onboarding & team training",
      "Custom contract, invoicing, PO & net terms",
    ],
    cta: { label: "Book a call", href: BOOK_CALL },
  },
]

// ---- Comparison table -------------------------------------------------------
// Columns are the 5 paid self-serve tiers; Enterprise is a separate strip.
//
// ⚠️ Each COMPARE_GROUPS row.values has 6 entries and index 0 is a RETIRED
// placeholder (formerly Free). The table slices index 0 off at render, and
// components/pricing/comparison-table.tsx merges localized labels with these rows
// BY INDEX — so the row count and order must not change without updating
// messages/en.json + messages/fr.json in lockstep. Index 0 is kept as "—" rather
// than removed precisely to avoid that desync. (SG_PRICING_V2 2026-07-27)
export const COMPARE_COLUMNS: { id: PlanId; name: string }[] = [
  { id: "starter", name: "Starter" },
  { id: "consultant", name: "Plus" },
  { id: "pro", name: "Pro" },
  { id: "agency", name: "Growth" },
  { id: "scale", name: "Scale" },
]

type Row = { label: string; values: (string | boolean)[] }
export type CompareGroup = { group: string; rows: Row[] }

const Y = true
const N = false

export const COMPARE_GROUPS: CompareGroup[] = [
  {
    group: "Usage & limits",
    rows: [
      { label: "Monthly credits", values: ["—", "12,000", "30,000", "50,000", "80,000", "130,000"] },
      { label: "Brands / domains", values: ["—", "1", "Up to 3", "Up to 5", "15", "25"] },
      { label: "Questions", values: ["—", "50", "100 shared", "150 shared", "50/brand", "50/brand"] },
      { label: "Scan frequency", values: ["—", "Weekly", "Weekly", "Weekly", "Weekly", "Weekly + daily add-on"] },
      { label: "History retention", values: ["—", "180 days", "1 year", "1 year", "Unlimited", "Unlimited"] },
      { label: "Team seats", values: ["—", "1", "2", "3", "Unlimited", "Unlimited"] },
      // SG_TRIAL_V2 2026-09-18: whole brand ladder + Growth. Scale stays trial-free.
      { label: "Free trial", values: ["—", "7 days", "7 days", "7 days", "7 days", "—"] },
    ],
  },
  {
    group: "AI engines",
    rows: [
      { label: "Engines you can run", values: ["—", "3", "Pick 5 of 8", "All 8", "Pick 5 of 8", "All 8"] },
      { label: "ChatGPT", values: [Y, Y, Y, Y, Y, Y] },
      { label: "Perplexity", values: [N, Y, Y, Y, Y, Y] },
      { label: "Google AI Overviews", values: [N, Y, Y, Y, Y, Y] },
      { label: "Google AI Mode", values: [N, N, Y, Y, Y, Y] },
      { label: "Bing Copilot", values: [N, N, Y, Y, Y, Y] },
      { label: "Grok", values: [N, N, Y, Y, Y, Y] },
      { label: "Gemini", values: [N, N, Y, Y, Y, Y] },
      { label: "Claude", values: [N, N, Y, Y, Y, Y] },
    ],
  },
  {
    group: "Tracking & analysis",
    rows: [
      { label: "Visibility tracker & share of voice", values: [Y, Y, Y, Y, Y, Y] },
      { label: "GEO Scan", values: [Y, Y, Y, Y, Y, Y] },
      { label: "Query Fan-Out analysis", values: [Y, Y, Y, Y, Y, Y] },
      { label: "Agent Readiness scan", values: [Y, Y, Y, Y, Y, Y] },
      { label: "Page check", values: [Y, Y, Y, Y, Y, Y] },
      { label: "Competitor Intel", values: [Y, Y, Y, Y, Y, Y] },
      { label: "Analytics (GSC + GA4 + AI traffic), beta", values: [Y, Y, Y, Y, Y, Y] },
      { label: "Domain Overview + Opportunities", values: [N, N, Y, Y, Y, Y] },
      // 2026-12-23: Sources and Fixes are pages of every paid plan now (was Plus and up).
      { label: "Sources", values: [N, Y, Y, Y, Y, Y] },
      { label: "Community (Reddit & forum citations)", values: [N, N, Y, Y, Y, Y] },
      { label: "Ask GeoToolBox (AI analyst chat)", values: [N, N, "10/mo", "50/mo", "100/mo", "300/mo"] },
      { label: "PR Coverage Tracker", values: [N, N, N, N, N, Y] },
    ],
  },
  {
    group: "Content & strategy",
    rows: [
      { label: "Content Studio — SEO briefs", values: [N, N, Y, Y, Y, Y] },
      // 2026-12-23: no counts here or on the cards. Articles (250 credits) and briefs (100) come out of the same
      // monthly credits as the scans, so how many fit differs from account to account. The costs stand in the
      // credits text and in the FAQ.
      { label: "AI article writing (5-stage)", values: [N, N, Y, Y, Y, Y] },
      { label: "Fixes", values: [N, Y, Y, Y, Y, Y] },
      { label: "AI prompt suggestions", values: [N, N, Y, Y, Y, Y] },
      { label: "Monthly AI visibility report by email", values: [N, Y, Y, Y, Y, Y] },
      { label: "White-label client reports", values: [N, N, N, N, Y, Y] },
      { label: "One-off GEO audit & strategy", values: [N, N, N, N, N, Y] },
    ],
  },
  {
    group: "API & add-ons",
    rows: [
      { label: "MCP access", values: [N, Y, Y, Y, Y, Y] },
      { label: "API access", values: [N, N, N, N, N, "Coming soon"] },
      { label: "Daily automated scans", values: [N, N, N, N, N, "Add-on"] },
    ],
  },
  {
    group: "Support",
    rows: [
      { label: "Support", values: ["—", "Email", "Email", "Email", "Email", "Priority"] },
    ],
  },
]

// ---- Done with you ----------------------------------------------------------
// 2026-11-28 operator decision: the plan at list price + a 60-minute founder session each month
// and a one-page worklist. All-in monthly price = the plan's list monthly price + the session fee
// (brands: Plus + 600 = 799; agencies: Growth + 800 = 1,299, up to 3 client brands reviewed).
// Sold on a call (no self-serve checkout), shown on the homepage "three ways" pricing block.
export const DONE_WITH_YOU = {
  brand: { planId: "consultant" as PlanId, sessionFee: 600 },
  agency: { planId: "agency" as PlanId, sessionFee: 800, clientBrands: 3 },
} as const

export function doneWithYouMonthly(segment: keyof typeof DONE_WITH_YOU): number {
  const d = DONE_WITH_YOU[segment]
  const plan = PLANS.find((p) => p.id === d.planId)
  if (!plan?.priceMonthly) throw new Error(`DONE_WITH_YOU: no monthly price for ${d.planId}`)
  return plan.priceMonthly + d.sessionFee
}

/**
 * Flash campaigns (2026-12-05): a reusable, time-boxed new-customer discount run from the app's
 * campaign table. The SITE only displays it; the backend decides who gets the discount at checkout.
 *
 * Flow, per page view (RootShell's banner calls refreshCampaign() on every pathname):
 *   1. GET /app/?action=campaign_public (credentials omitted, identical for every visitor).
 *   2. Only when that says live: GET /app/?action=campaign_status (same-origin, never cached) for
 *      this visitor's eligibility and the server clock.
 *   3. The visitor sees the offer only when status.eligible AND no stored account-creation time
 *      (localStorage gt_acct_created) predates the campaign start.
 * Anything unexpected (non-200, non-JSON, bad shape, slug mismatch, network error) = no campaign.
 * Nothing here runs on the server: the server snapshot is always null, so static HTML is unchanged
 * whether or not a campaign is live.
 *
 * All copy for the campaign surfaces lives in this file (not messages/*.json), with {placeholders}
 * filled from the live payload, so a new run needs no copy edit unless the wording changes.
 */
import { isEuroLocale } from "@/lib/i18n/currency"
import { fmtPromoAmount } from "@/lib/promo"
import { PLANS } from "@/lib/plans"

export type CampaignOffers = {
  annual?: { pct: number }
  monthly?: { pct: number; months: number }
}

export type Campaign = {
  slug: string
  startsMs: number
  endsMs: number
  trialOff: boolean
  offers: CampaignOffers
  /** server clock minus browser clock, in ms (0 in preview) */
  offsetMs: number
  preview: boolean
}

// Public state comes from our own cached route (app/campaign-public.json/route.ts): the app's front end rewrites
// its Cache-Control and adds a cookie, so the CDN never caches /app?action=campaign_public itself.
// The per-visitor status call goes to the app directly ("/app?action=": "/app/?..." answers 308 to this form).
const PUBLIC_URL = "/campaign-public.json"
const STATUS_URL = "/app?action=campaign_status"
const ACCT_KEY = "gt_acct_created"
const FETCH_TIMEOUT_MS = 8000
const SLUG_RE = /^[a-z0-9-]{3,24}$/

// ---------------------------------------------------------------------------------------------
// Parsing (fail closed)
// ---------------------------------------------------------------------------------------------

type PublicLive = { slug: string; startsMs: number; endsMs: number; trialOff: boolean; offers: CampaignOffers }

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x)
const isPct = (x: unknown): x is number => typeof x === "number" && Number.isInteger(x) && x >= 1 && x <= 90

function parseOffers(x: unknown): CampaignOffers | null {
  if (!isObj(x)) return null
  const out: CampaignOffers = {}
  if (x.annual !== undefined) {
    if (!isObj(x.annual) || !isPct(x.annual.pct)) return null
    out.annual = { pct: x.annual.pct }
  }
  if (x.monthly !== undefined) {
    const m = x.monthly
    if (!isObj(m) || !isPct(m.pct)) return null
    const months = m.months
    if (typeof months !== "number" || !Number.isInteger(months) || months < 1 || months > 24) return null
    out.monthly = { pct: m.pct, months }
  }
  return out.annual || out.monthly ? out : null
}

/** campaign_public body → live campaign, or null for {live:false} and for anything malformed. */
export function parsePublic(x: unknown): PublicLive | null {
  if (!isObj(x) || x.live !== true) return null
  if (typeof x.slug !== "string" || !SLUG_RE.test(x.slug)) return null
  // ISO 8601 date-time with an explicit offset only (Date.parse alone would accept loose forms like "Dec 9 2026").
  const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,6})?)?(?:Z|[+-]\d{2}:?\d{2})$/
  const startsMs = typeof x.starts_at === "string" && ISO.test(x.starts_at) ? Date.parse(x.starts_at) : NaN
  const endsMs = typeof x.ends_at === "string" && ISO.test(x.ends_at) ? Date.parse(x.ends_at) : NaN
  if (!Number.isFinite(startsMs) || !Number.isFinite(endsMs) || endsMs <= startsMs) return null
  if (typeof x.trial_off !== "boolean") return null
  const offers = parseOffers(x.offers)
  if (!offers) return null
  // The backend refuses a trial-off run that discounts only ONE interval (it goes dark); never show
  // "no free trial" for that shape either.
  if (x.trial_off && !(offers.annual && offers.monthly)) return null
  return { slug: x.slug, startsMs, endsMs, trialOff: x.trial_off, offers }
}

/**
 * Server side (app/campaign-public.json/route.ts): the upstream public payload reduced to the fields the site
 * reads, after the same validation the browser applies. Anything invalid, or not live, becomes {live:false}.
 */
export function sanitizePublicPayload(x: unknown): Record<string, unknown> {
  const pub = parsePublic(x)
  if (!pub || !isObj(x)) return { live: false }
  const offers: Record<string, unknown> = {}
  if (pub.offers.annual) offers.annual = { pct: pub.offers.annual.pct }
  if (pub.offers.monthly) offers.monthly = { pct: pub.offers.monthly.pct, months: pub.offers.monthly.months }
  return { live: true, slug: pub.slug, starts_at: x.starts_at, ends_at: x.ends_at, trial_off: pub.trialOff, offers }
}

type Status = { live: boolean; slug: string | null; serverNowS: number; eligible: boolean; accountCreatedS: number | null }

export function parseStatus(x: unknown): Status | null {
  if (!isObj(x) || typeof x.live !== "boolean") return null
  const serverNowS = x.server_now
  if (typeof serverNowS !== "number" || !Number.isFinite(serverNowS) || serverNowS <= 0) return null
  if (!x.live) return { live: false, slug: null, serverNowS, eligible: false, accountCreatedS: null }
  if (typeof x.slug !== "string" || typeof x.eligible !== "boolean") return null
  const acct = x.account_created_at
  const accountCreatedS = typeof acct === "number" && Number.isFinite(acct) && acct > 0 ? acct : null
  return { live: true, slug: x.slug, serverNowS, eligible: x.eligible, accountCreatedS }
}

// ---------------------------------------------------------------------------------------------
// Store (module-level; read through useCampaign() in components/campaign/use-campaign.ts)
// ---------------------------------------------------------------------------------------------

let current: Campaign | null = null
const listeners = new Set<() => void>()
let seq = 0
let endTimer: ReturnType<typeof setTimeout> | null = null
let previewBase: number | null = null

function emit() {
  for (const l of listeners) l()
}

function sameCampaign(a: Campaign | null, b: Campaign | null): boolean {
  if (a === null || b === null) return a === b
  return (
    a.slug === b.slug &&
    a.startsMs === b.startsMs &&
    a.endsMs === b.endsMs &&
    a.trialOff === b.trialOff &&
    JSON.stringify(a.offers) === JSON.stringify(b.offers) &&
    Math.abs(a.offsetMs - b.offsetMs) < 2000
  )
}

function setCampaign(nextIn: Campaign | null) {
  if (endTimer) {
    clearTimeout(endTimer)
    endTimer = null
  }
  const next = nextIn && msLeft(nextIn) > 0 ? nextIn : null
  // Keep the same object reference when nothing changed, so useSyncExternalStore does not re-render.
  const changed = !sameCampaign(current, next)
  if (changed) current = next
  if (current) {
    // Flip every surface off at the end of the window, even with no further page view.
    const wait = Math.min(msLeft(current) + 50, 2_000_000_000)
    endTimer = setTimeout(() => setCampaign(null), wait)
  }
  if (changed) emit()
}

export function subscribeCampaign(cb: () => void): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}
export const getCampaign = (): Campaign | null => current
export const getServerCampaign = (): Campaign | null => null

/** Milliseconds until the campaign ends, on the server's clock. */
export function msLeft(c: Campaign, now: number = Date.now()): number {
  return Math.max(0, c.endsMs - (now + c.offsetMs))
}

function previewAllowed(): boolean {
  try {
    const h = window.location.hostname
    if (!(h === "localhost" || h === "127.0.0.1" || h.endsWith(".vercel.app"))) return false
    return new URLSearchParams(window.location.search).has("cmp-preview")
  } catch {
    return false
  }
}

/** QA preview, never on geotoolbox.ai: ?cmp-preview=1 = 50% year one / 40% × 3 months, no trial, 13 h left; ?cmp-preview=trial = 30% / 30%, trial kept, ends Sunday 3 January. */
let previewKind = "1"
function previewCampaign(): Campaign {
  if (previewBase === null) previewKind = new URLSearchParams(window.location.search).get("cmp-preview") ?? "1"
  const kept = previewKind === "trial"
  if (previewBase === null) previewBase = Date.now()
  return {
    slug: "cmp-preview",
    startsMs: previewBase - 11 * 3600_000,
    endsMs: kept ? Date.UTC(2027, 0, 4, 7, 59) : previewBase + 13 * 3600_000,
    trialOff: !kept,
    offers: kept ? { annual: { pct: 30 }, monthly: { pct: 30, months: 3 } } : { annual: { pct: 50 }, monthly: { pct: 40, months: 3 } },
    offsetMs: 0,
    preview: true,
  }
}

async function getJson(url: string, credentials: RequestCredentials, cache: RequestCache): Promise<unknown> {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), FETCH_TIMEOUT_MS)
  try {
    const r = await fetch(url, { credentials, cache, signal: ctl.signal, headers: { Accept: "application/json" } })
    if (!r.ok) return null
    const type = r.headers.get("content-type") ?? ""
    if (!type.includes("json")) return null
    return await r.json()
  } catch {
    return null
  } finally {
    clearTimeout(t)
  }
}

function siteEligible(status: Status, startsMs: number): boolean {
  // Remember the account's creation time FIRST, whatever the answer: a logged-in existing customer gets
  // eligible:false + account_created_at, and this memo is what keeps the offer hidden after they log out.
  try {
    if (status.accountCreatedS !== null) localStorage.setItem(ACCT_KEY, String(Math.floor(status.accountCreatedS)))
  } catch {
    /* storage blocked */
  }
  if (!status.eligible) return false
  try {
    const stored = Number(localStorage.getItem(ACCT_KEY) ?? "")
    if (Number.isFinite(stored) && stored > 0 && stored * 1000 < startsMs) return false
  } catch {
    /* storage blocked: rely on the server's answer */
  }
  return true
}

/** Re-read the campaign for this page view. Safe to call often; a newer call always wins. */
export async function refreshCampaign(): Promise<void> {
  if (typeof window === "undefined") return
  const my = ++seq
  if (previewBase !== null || previewAllowed()) {
    setCampaign(previewCampaign())
    return
  }
  const pub = parsePublic(await getJson(PUBLIC_URL, "omit", "default"))
  if (my !== seq) return
  if (!pub) {
    setCampaign(null)
    return
  }
  const t0 = Date.now()
  const status = parseStatus(await getJson(STATUS_URL, "same-origin", "no-store"))
  if (my !== seq) return
  if (!status || !status.live || status.slug !== pub.slug || !siteEligible(status, pub.startsMs)) {
    setCampaign(null)
    return
  }
  const t1 = Date.now()
  const offsetMs = status.serverNowS * 1000 - Math.round((t0 + t1) / 2)
  setCampaign({ ...pub, offsetMs, preview: false })
}

// ---------------------------------------------------------------------------------------------
// Price math (every number comes from lib/plans.ts; math in whole cents)
// ---------------------------------------------------------------------------------------------

/** First-year total on an annual plan: list yearly price minus pct, to the cent. */
export const annualYearOne = (priceYearly: number, pct: number): number => Math.round(priceYearly * (100 - pct)) / 100
/** That total shown per month, to the cent. */
export const perMonthOf = (yearTotal: number): number => Math.round((yearTotal * 100) / 12) / 100
/** Discounted monthly price for the first N months, to the cent. */
export const monthlyDiscounted = (priceMonthly: number, pct: number): number => Math.round(priceMonthly * (100 - pct)) / 100

/** "$39.50" · "39,50 €" · "€ 39,50". Same number formatting as the pricing cards. */
export function cmpMoney(n: number, locale: string): string {
  const amount = fmtPromoAmount(n, locale)
  if (!isEuroLocale(locale)) return `$${amount}`
  return locale === "nl" ? `€ ${amount}` : `${amount} €`
}

// ---------------------------------------------------------------------------------------------
// Copy
// ---------------------------------------------------------------------------------------------

export type CmpLocale = "en" | "fr" | "es" | "de"
export const cmpLocale = (l: string | undefined): CmpLocale => (l === "fr" || l === "es" || l === "de" ? l : "en")

export const fill = (tpl: string, vars: Record<string, string>): string =>
  tpl.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m)

type Copy = {
  /** "3 months" */
  months: (n: number) => string
  /** "first 3 months" (the words that follow "your") */
  firstMonths: (n: number) => string
  pct: (n: number) => string
  kicker: string
  ends: string
  barAnnual: string
  barMonthly: string
  barMoreMonthly: string
  barNoTrial: string
  barShortAnnual: string
  barShortMonthly: string
  barCta: string
  barCtaShort: string
  dismiss: string
  cdUnits: [string, string, string]
  cdUnitsLong: [string, string, string]
  /** days, hours, minutes: shown while more than two days are left */
  cdDays: [string, string, string]
  cdDaysLong: [string, string, string]
  cdLabel: string
  stripAnnual: { em: string; rest: string }
  stripMonthlyOnly: { em: string; rest: string }
  stripMonthlySecond: string
  termNew: string
  termBilled: string
  termBilledRest: string
  termThen: string
  /** only while the trial stays */
  termTrial: string
  pillAnnual: string
  pillMonthly: string
  subAnnualToday: string
  subAnnual: string
  subAnnualThen: string
  subMonthlyToday: string
  subMonthly: string
  subMonthlyThen: string
  cardCta: string
  cardNote: string
  toggleBadge: string
  navGet: string
  heroMicro: string
  diyItem: string
  closeBody: string
  finalH2: string
  finalBody: string
  faq0q: string
  faq0a: string
  faq1a: string
  /** sentence parts for {terms} in the FAQ answers */
  termsAnnual: string
  termsMonthly: string
  termsJoin: string
  compareCell: string
  inlineText: string
  inlineTerms: string
  /**
   * One promise, one price (August method, PROMO-BANNER-TEST-PLAN: outcome before discount, a price instead of a
   * percentage, a reason why, "$0 today"). Used when the free trial stays and both intervals carry the same percentage:
   * then "30% or 30%" says nothing, and the real difference is how long the price is kept.
   */
  keep: {
    lead: [string, string, string]
    /** the full sentence with the price (blog, sign-up); the bar has room for barShort only */
    barMore: string
    barShort: string
    sub: string
    /** big price, its sentence: today, monthly, yearly */
    prices: [string, string][]
    why: string
    pillAnnual: string
    toggleBadge: string
    heroMicro: string
  }
  /** /pricing hero: the "plans from" fragment, matched in the static message and replaced with offer prices */
  heroPrice: { re: RegExp; tpl: string; mOffer: string; mList: string; aOffer: string; aList: string }
}

const pctEn = (n: number) => `${n}%`

export const CAMPAIGN_COPY: Record<CmpLocale, Copy> = {
  en: {
    months: (n) => (n === 1 ? "1 month" : `${n} months`),
    firstMonths: (n) => (n === 1 ? "first month" : `first ${n} months`),
    pct: pctEn,
    kicker: "New Year offer · new accounts",
    ends: "ends {end}",
    barAnnual: "{pct} off your first year",
    barMonthly: "{pct} off your {first}",
    barMoreMonthly: "{pct} off {months} on monthly",
    barNoTrial: "no free trial",
    barShortAnnual: "{pct} off year one",
    barShortMonthly: "{pct} off {months}",
    barCta: "See prices",
    barCtaShort: "Prices",
    dismiss: "Dismiss offer",
    cdUnits: ["H", "M", "S"],
    cdUnitsLong: ["HRS", "MIN", "SEC"],
    cdDays: ["D", "H", "M"],
    cdDaysLong: ["DAYS", "HRS", "MIN"],
    cdLabel: "Offer ends in",
    stripAnnual: { em: "{pct} off", rest: " your first year on annual plans." },
    stripMonthlyOnly: { em: "{pct} off", rest: " your {first} on monthly plans." },
    stripMonthlySecond: " {pct} off your {first} on monthly.",
    termNew: "New accounts only",
    termBilled: "Billed today",
    termBilledRest: " · no free trial during this offer",
    termThen: "Then list price · cancel any time",
    termTrial: "7-day free trial included",
    pillAnnual: "−{pct} · year one",
    pillMonthly: "−{pct} · {months}",
    subAnnualToday: "billed today: {total} for year one",
    subAnnual: "{total} for year one",
    subAnnualThen: "then {full}/yr",
    subMonthlyToday: "billed today: {price}/mo for {months}",
    subMonthly: "{price}/mo for {months}",
    subMonthlyThen: "then {full}/mo",
    cardCta: "Get {plan} · {amount} today",
    cardNote: "Billed today · no free trial during this offer",
    toggleBadge: "−{pct}",
    navGet: "Get {pct} off",
    heroMicro: "New Year offer: {lead} · billed today · no free trial",
    diyItem: "{lead} · billed today, no free trial",
    closeBody: "See which AI answers name you, free and with no card, take {lead} while this offer lasts, or book a call.",
    finalH2: "New Year offer: {lead}",
    finalBody: "One credit pool across every tool. New accounts only: billed today, no free trial during this offer, cancel any time.",
    faq0q: "Is there a free trial during this offer?",
    faq0a: "No. During this offer new accounts pay today at the discounted price: {terms}, then list price. You can cancel any time. Outside the offer, Starter, Plus, Pro and Growth start with a 7-day free trial.",
    faq1a: "Yes, a card is needed. During this offer you are billed today and there is no free trial: {terms}, then list price. Plans bill monthly or annually, and you can cancel any time.",
    termsAnnual: "{pct} off the first year on annual plans",
    termsMonthly: "{pct} off the {first} on monthly plans",
    termsJoin: " and ",
    compareCell: "Not during offer",
    inlineText: "New Year offer for new accounts: {lead}{terms}. Track your brand across up to 8 AI engines.",
    inlineTerms: " · billed today · no free trial",
    keep: {
      lead: ["Make 2027 the year AI ", "recommends you", "."],
      barMore: "7 days free, then {plan} is {now}/mo for {months} (instead of {list}).",
      barShort: "7 days free, then {pct} off",
      sub: "See who AI names instead of you, get the pages to fix, and check every week if it worked.",
      prices: [
        ["{zero} today", "7 days free. Cancel before they end and you pay nothing."],
        ["{now}/mo", "{plan}, for {months}. {pct} off every plan."],
        ["{yNow}/yr", "{plan}, paid yearly: you keep {pct} off for 12 months and save {save}."],
      ],
      why: "Why the discount? January is when teams pick their tools for the year. We want to be on that list. New accounts only.",
      pillAnnual: "−{pct} · 12 months",
      toggleBadge: "−{pct} · 12 mo",
      heroMicro: "{zero} today · 7 days free · then {pct} off",
    },
    heroPrice: {
      re: /Plans from \$[\d.,]+\/month, or \$[\d.,]+\/month billed yearly\./,
      tpl: "Plans from {mPart}, or {aPart} billed yearly.",
      mOffer: "{m}/month for your {first}",
      mList: "{m}/month",
      aOffer: "{a}/month for your first year",
      aList: "{a}/month",
    },
  },
  fr: {
    months: (n) => `${n} mois`,
    firstMonths: (n) => (n === 1 ? "premier mois" : `${n} premiers mois`),
    pct: (n) => `−${n} %`,
    kicker: "Offre du Nouvel An · nouveaux comptes",
    ends: "fin {end}",
    barAnnual: "{pct} sur votre 1re année",
    barMonthly: "{pct} sur vos {first}",
    barMoreMonthly: "{pct} pendant {months} en mensuel",
    barNoTrial: "sans essai gratuit",
    barShortAnnual: "{pct} la 1re année",
    barShortMonthly: "{pct} pendant {months}",
    barCta: "Voir les prix",
    barCtaShort: "Prix",
    dismiss: "Fermer l’offre",
    cdUnits: ["H", "M", "S"],
    cdUnitsLong: ["H", "MIN", "S"],
    cdDays: ["J", "H", "M"],
    cdDaysLong: ["JOURS", "H", "MIN"],
    cdLabel: "Fin de l’offre dans",
    stripAnnual: { em: "{pct}", rest: " sur votre première année en annuel." },
    stripMonthlyOnly: { em: "{pct}", rest: " sur vos {first} en mensuel." },
    stripMonthlySecond: " {pct} sur vos {first} en mensuel.",
    termNew: "Nouveaux comptes uniquement",
    termBilled: "Facturé aujourd’hui",
    termBilledRest: " · pas d’essai gratuit pendant l’offre",
    termThen: "Puis prix catalogue · résiliable à tout moment",
    termTrial: "Essai gratuit de 7 jours inclus",
    pillAnnual: "{pct} · 1re année",
    pillMonthly: "{pct} · {months}",
    subAnnualToday: "facturé aujourd’hui : {total} la 1re année",
    subAnnual: "{total} la 1re année",
    subAnnualThen: "puis {full}/an",
    subMonthlyToday: "facturé aujourd’hui : {price}/mois pendant {months}",
    subMonthly: "{price}/mois pendant {months}",
    subMonthlyThen: "puis {full}/mois",
    cardCta: "{plan} · {amount} aujourd’hui",
    cardNote: "Facturé aujourd’hui · pas d’essai gratuit pendant l’offre",
    toggleBadge: "{pct}",
    navGet: "Profiter de {pct}",
    heroMicro: "Offre du Nouvel An : {lead} · facturé aujourd’hui · sans essai gratuit",
    diyItem: "{lead} · facturé aujourd’hui, sans essai gratuit",
    closeBody: "Voyez quelles réponses des IA vous citent, gratuitement et sans carte, profitez de {lead} tant que l’offre dure, ou réservez un appel.",
    finalH2: "Offre du Nouvel An : {lead}",
    finalBody: "Un seul pool de crédits pour tous les outils. Nouveaux comptes uniquement : facturé aujourd’hui, pas d’essai gratuit pendant l’offre, résiliable à tout moment.",
    faq0q: "Y a-t-il un essai gratuit pendant l’offre ?",
    faq0a: "Non. Pendant l’offre, les nouveaux comptes paient aujourd’hui le prix réduit : {terms}, puis le prix catalogue. Vous pouvez résilier à tout moment. En dehors de l’offre, Starter, Plus, Pro et Growth commencent par 7 jours d’essai gratuit.",
    faq1a: "Oui, une carte est nécessaire. Pendant cette offre, vous êtes facturé aujourd’hui, sans essai gratuit : {terms}, puis le prix catalogue. Les offres se facturent au mois ou à l’année, et vous pouvez résilier à tout moment.",
    termsAnnual: "{pct} sur la première année en annuel",
    termsMonthly: "{pct} sur les {first} en mensuel",
    termsJoin: " et ",
    compareCell: "Pas pendant l’offre",
    inlineText: "Offre du Nouvel An pour les nouveaux comptes : {lead}{terms}. Suivez votre marque sur jusqu’à 8 moteurs d’IA.",
    inlineTerms: " · facturé aujourd’hui · sans essai gratuit",
    keep: {
      lead: ["Faites de 2027 l’année où l’IA ", "vous recommande", "."],
      barMore: "7 jours gratuits, puis {plan} à {now}/mois pendant {months} (au lieu de {list}).",
      barShort: "7 jours gratuits, puis {pct}",
      sub: "Voyez qui l’IA cite à votre place, corrigez les bonnes pages et vérifiez chaque semaine si ça marche.",
      prices: [
        ["{zero} aujourd’hui", "7 jours gratuits. Annulez avant la fin et vous ne payez rien."],
        ["{now}/mois", "{plan}, pendant {months}. {pct} sur toutes les formules."],
        ["{yNow}/an", "{plan}, payé à l’année : vous gardez la remise ({pct}) pendant 12 mois et économisez {save}."],
      ],
      why: "Pourquoi cette remise ? En janvier, les équipes choisissent leurs outils pour l’année. Nous voulons être sur la liste. Nouveaux comptes uniquement.",
      pillAnnual: "{pct} · 12 mois",
      toggleBadge: "{pct} · 12 mois",
      heroMicro: "{zero} aujourd’hui · 7 jours gratuits · puis {pct}",
    },
    heroPrice: {
      re: /à partir de [\d\s.,]+€\/mois \([\d\s.,]+€\/mois en facturation annuelle\)/,
      tpl: "à partir de {mPart} ({aPart} en facturation annuelle)",
      mOffer: "{m}/mois pendant vos {first}",
      mList: "{m}/mois",
      aOffer: "{a}/mois la première année",
      aList: "{a}/mois",
    },
  },
  es: {
    months: (n) => (n === 1 ? "1 mes" : `${n} meses`),
    firstMonths: (n) => (n === 1 ? "primer mes" : `primeros ${n} meses`),
    pct: (n) => `−${n} %`,
    kicker: "Oferta de Año Nuevo · cuentas nuevas",
    ends: "termina {end}",
    barAnnual: "{pct} en tu primer año",
    barMonthly: "{pct} en tus {first}",
    barMoreMonthly: "{pct} durante {months} en mensual",
    barNoTrial: "sin prueba gratis",
    barShortAnnual: "{pct} 1er año",
    barShortMonthly: "{pct} durante {months}",
    barCta: "Ver precios",
    barCtaShort: "Precios",
    dismiss: "Cerrar oferta",
    cdUnits: ["H", "M", "S"],
    cdUnitsLong: ["H", "MIN", "S"],
    cdDays: ["D", "H", "M"],
    cdDaysLong: ["DÍAS", "H", "MIN"],
    cdLabel: "La oferta termina en",
    stripAnnual: { em: "{pct}", rest: " en tu primer año con los planes anuales." },
    stripMonthlyOnly: { em: "{pct}", rest: " en tus {first} con los planes mensuales." },
    stripMonthlySecond: " {pct} en tus {first} en mensual.",
    termNew: "Solo cuentas nuevas",
    termBilled: "Se cobra hoy",
    termBilledRest: " · sin prueba gratis durante la oferta",
    termThen: "Después, precio de lista · cancela cuando quieras",
    termTrial: "7 días de prueba gratis incluidos",
    pillAnnual: "{pct} · primer año",
    pillMonthly: "{pct} · {months}",
    subAnnualToday: "se cobra hoy: {total} el primer año",
    subAnnual: "{total} el primer año",
    subAnnualThen: "luego {full}/año",
    subMonthlyToday: "se cobra hoy: {price}/mes durante {months}",
    subMonthly: "{price}/mes durante {months}",
    subMonthlyThen: "luego {full}/mes",
    cardCta: "{plan} · {amount} hoy",
    cardNote: "Se cobra hoy · sin prueba gratis durante la oferta",
    toggleBadge: "{pct}",
    navGet: "Consigue {pct}",
    heroMicro: "Oferta de Año Nuevo: {lead} · se cobra hoy · sin prueba gratis",
    diyItem: "{lead} · se cobra hoy, sin prueba gratis",
    closeBody: "Comprueba gratis y sin tarjeta qué respuestas de la IA te nombran, aprovecha la oferta de {lead} mientras dure o reserva una llamada.",
    finalH2: "Oferta de Año Nuevo: {lead}",
    finalBody: "Una sola bolsa de créditos para todas las herramientas. Solo cuentas nuevas: se cobra hoy, sin prueba gratis durante la oferta, cancela cuando quieras.",
    faq0q: "¿Hay prueba gratis durante la oferta?",
    faq0a: "No. Durante la oferta, las cuentas nuevas pagan hoy el precio rebajado: {terms}, y después el precio de lista. Puedes cancelar cuando quieras. Fuera de la oferta, Starter, Plus, Pro y Growth empiezan con una prueba gratis de 7 días.",
    faq1a: "Sí, se necesita tarjeta. Durante esta oferta se cobra hoy y no hay prueba gratis: {terms}, y después el precio de lista. Los planes se facturan mensual o anualmente y puedes cancelar cuando quieras.",
    termsAnnual: "{pct} en el primer año con los planes anuales",
    termsMonthly: "{pct} en los {first} con los planes mensuales",
    termsJoin: " y ",
    compareCell: "No durante la oferta",
    inlineText: "Oferta de Año Nuevo para cuentas nuevas: {lead}{terms}. Sigue tu marca en hasta 8 motores de IA.",
    inlineTerms: " · se cobra hoy · sin prueba gratis",
    keep: {
      lead: ["Haz de 2027 el año en que la IA ", "te recomiende", "."],
      barMore: "7 días gratis y luego {plan} por {now}/mes durante {months} (en vez de {list}).",
      barShort: "7 días gratis, luego {pct}",
      sub: "Descubre a quién nombra la IA en tu lugar, corrige las páginas que importan y comprueba cada semana si funciona.",
      prices: [
        ["{zero} hoy", "7 días gratis. Cancela antes de que acaben y no pagas nada."],
        ["{now}/mes", "{plan}, durante {months}. {pct} en todos los planes."],
        ["{yNow}/año", "{plan}, con pago anual: mantienes el descuento ({pct}) durante 12 meses y ahorras {save}."],
      ],
      why: "¿Por qué este descuento? En enero los equipos eligen sus herramientas para el año. Queremos estar en esa lista. Solo cuentas nuevas.",
      pillAnnual: "{pct} · 12 meses",
      toggleBadge: "{pct} · 12 meses",
      heroMicro: "Hoy {zero} · 7 días gratis · luego {pct}",
    },
    heroPrice: {
      re: /desde \$[\d.,]+\/mes \(\$[\d.,]+\/mes con facturación anual\)/,
      tpl: "desde {mPart} ({aPart} con facturación anual)",
      mOffer: "{m}/mes durante tus {first}",
      mList: "{m}/mes",
      aOffer: "{a}/mes el primer año",
      aList: "{a}/mes",
    },
  },
  de: {
    months: (n) => (n === 1 ? "1 Monat" : `${n} Monate`),
    firstMonths: (n) => (n === 1 ? "ersten Monat" : `ersten ${n} Monate`),
    pct: (n) => `−${n} %`,
    kicker: "Neujahrsangebot · neue Konten",
    ends: "endet {end}",
    barAnnual: "{pct} auf dein erstes Jahr",
    barMonthly: "{pct} auf deine {first}",
    barMoreMonthly: "{pct} für {months} monatlich",
    barNoTrial: "ohne Testphase",
    barShortAnnual: "{pct} im 1. Jahr",
    barShortMonthly: "{pct} für {months}",
    barCta: "Preise ansehen",
    barCtaShort: "Preise",
    dismiss: "Angebot schließen",
    cdUnits: ["H", "M", "S"],
    cdUnitsLong: ["STD", "MIN", "SEK"],
    cdDays: ["T", "H", "M"],
    cdDaysLong: ["TAGE", "STD", "MIN"],
    cdLabel: "Angebot endet in",
    stripAnnual: { em: "{pct}", rest: " auf dein erstes Jahr bei jährlicher Zahlung." },
    stripMonthlyOnly: { em: "{pct}", rest: " auf deine {first} bei monatlicher Zahlung." },
    stripMonthlySecond: " {pct} auf deine {first} bei monatlicher Zahlung.",
    termNew: "Nur für neue Konten",
    termBilled: "Heute fällig",
    termBilledRest: " · keine kostenlose Testphase während des Angebots",
    termThen: "Danach Listenpreis · jederzeit kündbar",
    termTrial: "7 Tage kostenlos testen inklusive",
    pillAnnual: "{pct} · 1. Jahr",
    pillMonthly: "{pct} · {months}",
    subAnnualToday: "heute fällig: {total} für das 1. Jahr",
    subAnnual: "{total} für das 1. Jahr",
    subAnnualThen: "danach {full}/Jahr",
    subMonthlyToday: "heute fällig: {price}/Monat für {months}",
    subMonthly: "{price}/Monat für {months}",
    subMonthlyThen: "danach {full}/Monat",
    cardCta: "{plan} · heute {amount}",
    cardNote: "Heute fällig · keine kostenlose Testphase während des Angebots",
    toggleBadge: "{pct}",
    navGet: "{pct} sichern",
    heroMicro: "Neujahrsangebot: {lead} · heute fällig · keine Testphase",
    diyItem: "{lead} · heute fällig, keine Testphase",
    closeBody: "Prüfe kostenlos und ohne Karte, welche KI-Antworten dich nennen, sichere dir {lead}, solange das Angebot läuft, oder buche ein Gespräch.",
    finalH2: "Neujahrsangebot: {lead}",
    finalBody: "Ein Credit-Pool für alle Tools. Nur für neue Konten: heute fällig, keine kostenlose Testphase während des Angebots, jederzeit kündbar.",
    faq0q: "Gibt es während des Angebots eine kostenlose Testphase?",
    faq0a: "Nein. Während des Angebots zahlen neue Konten heute den reduzierten Preis: {terms}, danach den Listenpreis. Du kannst jederzeit kündigen. Außerhalb des Angebots starten Starter, Plus, Pro und Growth mit einer 7-tägigen kostenlosen Testphase.",
    faq1a: "Ja, eine Karte ist nötig. Während dieses Angebots ist die Zahlung heute fällig, eine Testphase gibt es nicht: {terms}, danach den Listenpreis. Tarife werden monatlich oder jährlich abgerechnet, und du kannst jederzeit kündigen.",
    termsAnnual: "{pct} auf das erste Jahr bei jährlicher Zahlung",
    termsMonthly: "{pct} auf die {first} bei monatlicher Zahlung",
    termsJoin: " und ",
    compareCell: "Nicht im Angebot",
    inlineText: "Neujahrsangebot für neue Konten: {lead}{terms}. Verfolge deine Marke auf bis zu 8 KI-Engines.",
    inlineTerms: " · heute fällig · ohne Testphase",
    keep: {
      lead: ["Mach 2027 zum Jahr, in dem die KI ", "dich empfiehlt", "."],
      barMore: "7 Tage gratis, dann {plan} {months} lang für {now} im Monat (statt {list}).",
      barShort: "7 Tage gratis, dann {pct}",
      sub: "Sieh dir an, wen die KI an deiner Stelle nennt, verbessere die richtigen Seiten und prüfe jede Woche, ob es wirkt.",
      prices: [
        ["Heute {zero}", "7 Tage gratis. Wenn du vorher kündigst, zahlst du nichts."],
        ["{now}/Monat", "{plan}, {months} lang. {pct} auf alle Tarife."],
        ["{yNow}/Jahr", "{plan}, jährlich bezahlt: Du behältst den Rabatt ({pct}) für 12 Monate und sparst {save}."],
      ],
      why: "Warum der Rabatt? Im Januar wählen Teams ihre Tools für das Jahr aus. Wir wollen auf dieser Liste stehen. Nur für neue Konten.",
      pillAnnual: "{pct} · 12 Monate",
      toggleBadge: "{pct} · 12 Mon.",
      heroMicro: "Heute {zero} · 7 Tage gratis · danach {pct}",
    },
    heroPrice: {
      re: /ab [\d.,]+\s€\/Monat \([\d.,]+\s€\/Monat bei Jahreszahlung\)/,
      tpl: "ab {mPart} ({aPart} bei Jahreszahlung)",
      mOffer: "{m}/Monat für deine {first}",
      mList: "{m}/Monat",
      aOffer: "{a}/Monat im ersten Jahr",
      aList: "{a}/Monat",
    },
  },
}

export const campaignCopy = (locale: string | undefined): Copy => CAMPAIGN_COPY[cmpLocale(locale)]

/** Visitor-local end time, e.g. "Sat, Dec 12, 11:59 PM PST". Client-only (time zone of the browser). */
export function endLabel(c: Campaign, locale: string): string {
  const tag = { en: "en-US", fr: "fr-FR", es: "es-ES", de: "de-DE" }[cmpLocale(locale)]
  try {
    return new Intl.DateTimeFormat(tag, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(new Date(c.endsMs))
  } catch {
    return new Date(c.endsMs).toUTCString()
  }
}

/** Same percentage on both intervals and the free trial stays: the message is one promise and one price. */
export const oneOffer = (c: Campaign): boolean => !c.trialOff && !!c.offers.annual && !!c.offers.monthly && c.offers.annual.pct === c.offers.monthly.pct

/** Values for the `keep` texts: the entry plan's prices, to the cent, in the visitor's currency. */
export function keepVars(c: Campaign, locale: string): Record<string, string> {
  const t = campaignCopy(locale)
  const p = PLANS.filter((x) => x.priceMonthly !== null && x.priceMonthly > 0 && x.priceYearly).sort((a, b) => a.priceMonthly! - b.priceMonthly!)[0]
  const pct = c.offers.monthly!.pct
  const yNow = annualYearOne(p.priceYearly!, pct)
  return {
    plan: p.name,
    pct: t.pct(pct),
    months: t.months(c.offers.monthly!.months),
    zero: cmpMoney(0, locale),
    now: cmpMoney(monthlyDiscounted(p.priceMonthly!, pct), locale),
    list: cmpMoney(p.priceMonthly!, locale),
    yNow: cmpMoney(yNow, locale),
    yList: cmpMoney(p.priceYearly!, locale),
    save: cmpMoney(Math.round((p.priceYearly! - yNow) * 100) / 100, locale),
  }
}
export const keepLead = (locale: string): string => campaignCopy(locale).keep.lead.join("")

/** The largest discount on offer (what "Up to X% off" quotes). */
export const maxPct = (c: Campaign): number => Math.max(c.offers.annual?.pct ?? 0, c.offers.monthly?.pct ?? 0)

/** "50% off your first year" (annual leads), else "40% off your first 3 months". */
export function leadText(c: Campaign, locale: string): string {
  const t = campaignCopy(locale)
  if (c.offers.annual) return fill(t.barAnnual, { pct: t.pct(c.offers.annual.pct) })
  const m = c.offers.monthly!
  return fill(t.barMonthly, { pct: t.pct(m.pct), first: t.firstMonths(m.months) })
}

/**
 * The offer the bare CTAs open on: annual when the run has one, else monthly (operator 2026-12-05). When the free
 * trial stays, monthly first: a whole year charged at the end of a trial is a surprise.
 */
export const landingInterval = (c: Campaign): "annual" | "monthly" =>
  c.offers.annual && !(c.offers.monthly && !c.trialOff) ? "annual" : "monthly"

/** Header / home / blog / final CTA label: "Get 50% off" for the interval those links open on. */
export function offerCtaLabel(c: Campaign, locale: string): string {
  const t = campaignCopy(locale)
  const pct = landingInterval(c) === "annual" ? c.offers.annual!.pct : c.offers.monthly!.pct
  return fill(t.navGet, { pct: t.pct(pct) })
}

/** Same signup href, opened on the campaign's landing interval (every other parameter kept). Off: unchanged. */
export function campaignHref(href: string, c: Campaign | null): string {
  if (!c) return href
  const interval = landingInterval(c)
  return /([?&])interval=[^&#]*/.test(href)
    ? href.replace(/([?&])interval=[^&#]*/, `$1interval=${interval}`)
    : href.replace(/(#.*)?$/, (h) => `${href.includes("?") ? "&" : "?"}interval=${interval}${h}`)
}

/** /pricing hero: swap the static "plans from $99/month, or $79/month billed yearly" fragment for the offer prices. */
export function heroPriceText(text: string, c: Campaign, locale: string): string {
  const t = campaignCopy(locale)
  const hp = t.heroPrice
  const entry = PLANS.filter((p) => p.priceMonthly !== null && p.priceMonthly > 0 && p.priceYearly).sort((a, b) => a.priceMonthly! - b.priceMonthly!)[0]
  if (!entry || !hp.re.test(text)) return text
  const m = c.offers.monthly
  const a = c.offers.annual
  const mPart = m
    ? fill(hp.mOffer, { m: cmpMoney(monthlyDiscounted(entry.priceMonthly!, m.pct), locale), first: t.firstMonths(m.months) })
    : fill(hp.mList, { m: cmpMoney(entry.priceMonthly!, locale) })
  const aPart = a
    ? fill(hp.aOffer, { a: cmpMoney(perMonthOf(annualYearOne(entry.priceYearly!, a.pct)), locale) })
    : fill(hp.aList, { a: cmpMoney(Math.round(entry.priceYearly! / 12), locale) })
  return text.replace(hp.re, fill(hp.tpl, { mPart, aPart }))
}

function termsSentence(c: Campaign, locale: string): string {
  const t = campaignCopy(locale)
  const parts: string[] = []
  if (c.offers.annual) parts.push(fill(t.termsAnnual, { pct: t.pct(c.offers.annual.pct) }))
  if (c.offers.monthly) parts.push(fill(t.termsMonthly, { pct: t.pct(c.offers.monthly.pct), first: t.firstMonths(c.offers.monthly.months) }))
  return parts.join(t.termsJoin)
}

/**
 * Text swaps for static (server-rendered) copy. Each returns null when the swap does not apply to
 * this campaign, so the server text stays. Trial wording swaps need a trial-off run.
 */
export type SwapKey =
  | "heroMicro"
  | "diyItem"
  | "closeBody"
  | "trialCta"
  | "finalH2"
  | "finalBody"
  | "faq0q"
  | "faq0a"
  | "faq1a"
  | "compareCell"

/**
 * Trial-off copy is only true where the trial is actually gone. Checkout removes it per (plan, interval) that
 * carries an offer, and the bare signup links (header, home buttons, final CTA) open on MONTHLY, so:
 *  - CTA-adjacent copy needs a monthly offer (that is where those links land);
 *  - page-wide statements (FAQ, compare cell, the pricing hero) need both offers (no trial on any interval).
 */
export const trialGoneOnLanding = (c: Campaign): boolean => c.trialOff
export const trialGoneEverywhere = (c: Campaign): boolean => c.trialOff && !!c.offers.monthly && !!c.offers.annual
const PAGE_WIDE: ReadonlySet<SwapKey> = new Set<SwapKey>(["faq0q", "faq0a", "faq1a", "compareCell"])

export function swapText(k: SwapKey, c: Campaign, locale: string): string | null {
  const t = campaignCopy(locale)
  if (oneOffer(c)) {
    if (k === "heroMicro") return fill(t.keep.heroMicro, keepVars(c, locale))
    return k === "finalH2" ? keepLead(locale) : null
  }
  const lead = leadText(c, locale)
  if (!(PAGE_WIDE.has(k) ? trialGoneEverywhere(c) : trialGoneOnLanding(c))) return null
  switch (k) {
    case "heroMicro":
      return fill(t.heroMicro, { lead })
    case "diyItem":
      return fill(t.diyItem, { lead })
    case "closeBody":
      return fill(t.closeBody, { lead })
    case "trialCta":
      return offerCtaLabel(c, locale)
    case "finalH2":
      return fill(t.finalH2, { lead })
    case "finalBody":
      return t.finalBody
    case "faq0q":
      return t.faq0q
    case "faq0a":
      return fill(t.faq0a, { terms: termsSentence(c, locale) })
    case "faq1a":
      return fill(t.faq1a, { terms: termsSentence(c, locale) })
    case "compareCell":
      return t.compareCell
  }
}

/** Blog CTAs open on the landing interval (annual when offered) and quote that offer. */
export function blogOffer(c: Campaign | null, locale: string): { text: string; button: string } | null {
  if (!c) return null
  const t = campaignCopy(locale)
  return {
    text: oneOffer(c)
      ? `${keepLead(locale)} ${fill(t.keep.barMore, keepVars(c, locale))}`
      : fill(t.inlineText, { lead: c.trialOff ? leadText(c, locale) : termsSentence(c, locale), terms: c.trialOff ? t.inlineTerms : "" }),
    button: offerCtaLabel(c, locale),
  }
}

/** Drop the sentences that promise a free trial (server-side, for static copy shown during a trial-off run). */
export function withoutTrialSentences(text: string): string | null {
  const parts = text.split(/(?<=[.!?])\s+/)
  const kept = parts.filter((s) => !/\b(free trial|trial)\b|essai|prueba|Testphase|testen/i.test(s))
  return kept.length === parts.length || kept.length === 0 ? null : kept.join(" ")
}

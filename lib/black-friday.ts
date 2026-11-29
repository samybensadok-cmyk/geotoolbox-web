/**
 * SG_BF2026_V1 (2026-11-16) — Black Friday / Cyber Week 2026.
 *
 * Offer: 40% off the FIRST YEAR of any self-serve annual plan, 30% off the FIRST 3 MONTHS of any
 * self-serve monthly plan, new subscriptions. Window: 2026-11-16 00:00 UTC (operator moved the start from Nov 23)
 * -> Wed 2026-12-02 23:59:59 PT. Annual bonus (free GEO audit + strategy call) runs from the start of the window (operator 2026-11-17; was Sat 2026-11-28).
 *
 * New campaign, new module, new dismiss key (same discipline as lib/sale.ts / lib/annual-bonus.ts):
 * never move a date in place; a re-run is a new campaign.
 *
 * Every number mirrors what is enforced elsewhere — change those FIRST, copy must never promise more:
 *   - Stripe (live): coupon BF40-2026 = 40%, repeating 1 month (= the first paid invoice: the whole first
 *     year on an annual price, after the 7-day trial when there is one); coupon BF30-2026 = 30%, repeating
 *     3 months (= the first 3 monthly invoices). redeem_by + promotion-code expires_at = END.
 *     Verified with Stripe test clocks 2026-11-16 (BLACK-FRIDAY-DEALS-2026/build/stripe-testclock-2026-11-16.txt).
 *   - Backend (Replit): inc/plan_limits.php SG_BF2026 window + codes; inc/actions/stripe_checkout.php applies
 *     the code for the checkout's billing interval to EVERY eligible checkout inside the window. It does
 *     not depend on a ?promo= carrier from this site (that carrier is what silently failed for OCT30).
 *
 * So this site only DISPLAYS the offer. Plan cards show list price struck through + the BF price (pricing-cards.tsx); the discount is
 * applied at checkout, where Stripe shows the exact amount before payment.
 */

import { formatSaleCountdown, type SaleLocale } from "@/lib/sale"

export const BF = {
  /** Teaser line ("starts ...") from here. Operator 2026-11-16: the offer starts NOW instead of Nov 23, so the
   *  teaser window is empty (teaserStartIso === startIso); the teaser copy stays for a future re-use. */
  teaserStartIso: "2026-11-16T00:00:00Z",
  /** = 2026-11-16 00:00 UTC (already past at deploy). Mirrors SG_BF2026['start'] (backend applies the code from here). */
  startIso: "2026-11-16T00:00:00Z",
  /** SITE DISPLAY end (banner, exit popup, pricing strip, services countdown + "Ends <date>" labels):
   *  = Sun 2026-11-29 23:59:59 America/Los_Angeles (PST, UTC-8). Operator 2026-11-26: the site timer ends this
   *  Sunday at midnight PT, copy unchanged; timer + banner get extended and relabelled for Cyber Monday next week.
   *  The OFFER itself still runs to offerEndIso (backend + Stripe unchanged).
   *  SG_BF2026_CYBER (2026-11-29): that extension. The site display now runs to the real end of the offer
   *  (= offerEndIso), and the label changes inside the live window (see bfLabel): Black Friday until Sunday night,
   *  Cyber Monday on Monday and Tuesday (48 h), last chance on Wednesday. Each label counts down to its own end
   *  (labelEndIso); no date or discount of the offer itself moves. */
  endIso: "2026-12-03T07:59:59Z",
  /** Mon 2026-11-30 00:00 PT: the label becomes Cyber Monday. */
  cyberStartIso: "2026-11-30T08:00:00Z",
  /** Wed 2026-12-02 00:00 PT: the label becomes last chance, to the end of the offer. Operator 2026-11-29: Cyber
   *  Monday runs 48 h (Mon + Tue). To run it longer, move this AND labelEndIso.cyber together (never past endIso). */
  lastChanceStartIso: "2026-12-02T08:00:00Z",
  /** What the visible countdown and the "Ends <date>" line point to under each label: Sunday night (unchanged from
   *  the 11-26 setting), Tuesday night (end of the 48 h Cyber Monday), then the end of the offer. */
  labelEndIso: {
    bf: "2026-11-30T07:59:59Z",
    cyber: "2026-12-02T07:59:59Z",
    last: "2026-12-03T07:59:59Z",
  },
  /** OFFER end = Wed 2026-12-02 23:59:59 America/Los_Angeles (PST, UTC-8). Mirrors SG_BF2026['end'] (backend stops
   *  applying the code after it). Stripe redeem_by / expires_at = 2026-12-03T10:00:00Z, a 2 h tail so a session
   *  created just before the end can still be paid. The email countdown GIF stays on this date (sent emails say Dec 2). */
  offerEndIso: "2026-12-03T07:59:59Z",
  /** Annual bonus: annual plans bought from here to the end also get a free GEO audit + strategy call (manual
   *  fulfilment, no code). Operator 2026-11-17: runs from the start (was Sat Nov 28 = people would wait).
   *  Mirrors SG_BF2026['rush_start']. */
  rushStartIso: "2026-11-16T00:00:00Z",
  annualPercentOff: 40,
  monthlyPercentOff: 30,
  monthlyMonths: 3,
  /** GA4 `promo_variant` for banner views/clicks/dismissals. */
  campaign: "bf-2026",
} as const

export type BfPhase = "off" | "teaser" | "live"

export function bfPhase(now: Date = new Date()): BfPhase {
  const t = now.getTime()
  if (t < Date.parse(BF.teaserStartIso)) return "off"
  if (t < Date.parse(BF.startIso)) return "teaser"
  if (t <= Date.parse(BF.endIso)) return "live"
  return "off"
}

/** SG_BF2026_CYBER: which name the live offer carries right now. Display only; the offer is the same throughout. */
export type BfLabel = "bf" | "cyber" | "last"
export function bfLabel(now: Date = new Date()): BfLabel {
  const t = now.getTime()
  if (t >= Date.parse(BF.lastChanceStartIso)) return "last"
  if (t >= Date.parse(BF.cyberStartIso)) return "cyber"
  return "bf"
}

export function isBfRush(now: Date = new Date()): boolean {
  return bfPhase(now) === "live" && now.getTime() >= Date.parse(BF.rushStartIso)
}

/** Unix SECONDS the visible countdown runs to: the start while teasing, the end while live. */
export function bfCountdownEpoch(now: Date = new Date()): number | null {
  const p = bfPhase(now)
  if (p === "teaser") return Math.floor(Date.parse(BF.startIso) / 1000)
  if (p === "live") return bfLabelEndEpoch(now)
  return null
}

/** Unix SECONDS of the end of the current label (the date the countdown and the "Ends" line show). */
export function bfLabelEndEpoch(now: Date = new Date()): number {
  return Math.floor(Date.parse(BF.labelEndIso[bfLabel(now)]) / 1000)
}

export function bfLocale(locale: string | undefined): SaleLocale {
  return locale === "fr" || locale === "es" || locale === "de" ? locale : "en"
}

function label(iso: string, locale: SaleLocale): string {
  const loc = locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : locale === "de" ? "de-DE" : "en-US"
  // "Monday, November 23" / "lundi 23 novembre" / "lunes, 23 de noviembre" / "Montag, 23. November"
  const s = new Intl.DateTimeFormat(loc, { weekday: "long", month: "long", day: "numeric", timeZone: "America/Los_Angeles" }).format(new Date(iso))
  // French writes the first of the month as "1er" ("mardi 1er décembre").
  return locale === "fr" ? s.replace(/ 1 /, " 1er ") : s
}
export const bfStartLabel = (l: SaleLocale) => label(BF.startIso, l)
export const bfEndLabel = (l: SaleLocale, now: Date = new Date()) => label(BF.labelEndIso[bfLabel(now)], l)

export { formatSaleCountdown as formatBfCountdown }

/**
 * SG_BF2026_CM_TIERS (2026-11-29, operator): TradingView-style escalation on ANNUAL plans from Mon 00:00 PT to the end
 * of the offer: Starter 30%, Plus 40%, Pro 50%. Agency plans (Growth, Scale) and every monthly plan are unchanged.
 * Mirrors SG_BF2026_CM_TIERS in the backend (inc/plan_limits.php): codes BFY30-GT26 (coupon BF30Y-2026, Starter
 * product only) and BFY50-GT26 (coupon BF50-2026, Pro product only); Plus stays on BFY40-GT26. Display only.
 */
export const BF_CM_TIERS = {
  startIso: "2026-11-30T08:00:00Z",
  annualPct: { starter: 30, consultant: 40, pro: 50 } as Record<string, number>,
  maxPct: 50,
} as const

export function bfTiersOn(now: Date = new Date()): boolean {
  return now.getTime() >= Date.parse(BF_CM_TIERS.startIso)
}
/** The annual first-year % for a plan id right now (tier % from Mon 00:00 PT, else the flat annual %). */
export function bfAnnualPct(planId: string, now: Date = new Date()): number {
  return bfTiersOn(now) ? (BF_CM_TIERS.annualPct[planId] ?? BF.annualPercentOff) : BF.annualPercentOff
}
/** Highest annual % on offer right now ("up to"). */
export function bfMaxAnnualPct(now: Date = new Date()): number {
  return bfTiersOn(now) ? BF_CM_TIERS.maxPct : BF.annualPercentOff
}
/** "−40%" (en) / "−40 %" (fr, es, de). */
export function bfPctLabel(pct: number, locale: SaleLocale): string {
  return locale === "en" ? `−${pct}%` : `−${pct} %`
}

type Copy = {
  /** Banner (one line on desktop): badge, punchy headline, short qualifier, CTA, countdown prefix. */
  badge: string
  headline: string
  sub: string
  rushSub: string
  /** Banner qualifier while the annual bonus runs (replaces `sub`, keeps the bar on one line). */
  subRush: string
  bannerCta: string
  /** Mobile (< 640 px): one short line + short CTA. */
  mobileHeadline: string
  mobileCta: string
  endsIn: string
  teaserLead: string
  teaserBody: (start: string) => string
  liveLead: string
  liveBody: (end: string) => string
  rushBonus: string
  cta: string
  timeLeft: (cd: string) => string
  startsIn: (cd: string) => string
  dismiss: string
  stripTeaser: (start: string, end: string) => string
  stripLive: (end: string) => string
}

export const BF_COPY: Record<SaleLocale, Copy> = {
  en: {
    badge: "BLACK FRIDAY",
    headline: "Up to 40% off every plan",
    sub: "40% off year one (annual) · 30% off 3 months (monthly) · no code needed",
    rushSub: "+ free GEO audit & strategy call with annual plans",
    subRush: "40% off year one + free GEO audit & strategy call (annual) · 30% off 3 months (monthly)",
    bannerCta: "Claim offer",
    mobileHeadline: "Black Friday: up to 40% off",
    mobileCta: "Claim",
    endsIn: "Ends in",
    teaserLead: "Black Friday: 40% off your first year on annual plans, 30% off your first 3 months on monthly.",
    teaserBody: (s) => `Starts ${s}, 12:00 AM PT.`,
    liveLead: "Black Friday: 40% off your first year on annual plans, 30% off your first 3 months on monthly.",
    liveBody: (e) => `New subscriptions, applied automatically at checkout. Ends ${e}, 11:59 PM PT.`,
    rushBonus: "Annual plans also include a free GEO audit + strategy call.",
    cta: "See plans",
    timeLeft: (cd) => `${cd} left`,
    startsIn: (cd) => `starts in ${cd}`,
    dismiss: "Dismiss",
    stripTeaser: (s, e) =>
      `Black Friday runs ${s}, 12:00 AM PT, to ${e}, 11:59 PM PT: 40% off the first year of any annual plan, 30% off the first 3 months of any monthly plan, for new subscriptions, applied automatically at checkout.`,
    stripLive: (e) => `New subscriptions. Applied at checkout, no code needed. Ends ${e}, 11:59 PM PT.`,
  },
  fr: {
    badge: "BLACK FRIDAY",
    headline: "Jusqu’à −40 % sur toutes les formules",
    sub: "−40 % la 1re année (annuel) · −30 % pendant 3 mois (mensuel) · sans code",
    rushSub: "+ audit GEO et appel stratégie offerts en annuel",
    subRush: "−40 % la 1re année + audit GEO et appel stratégie offerts (annuel) · −30 % pendant 3 mois (mensuel)",
    bannerCta: "J’en profite",
    mobileHeadline: "Black Friday : jusqu’à −40 %",
    mobileCta: "J’en profite",
    endsIn: "Fin dans",
    teaserLead: "Black Friday : −40 % sur votre première année en annuel, −30 % sur vos 3 premiers mois en mensuel.",
    teaserBody: (s) => `À partir du ${s}, 0 h (heure du Pacifique).`,
    liveLead: "Black Friday : −40 % sur votre première année en annuel, −30 % sur vos 3 premiers mois en mensuel.",
    liveBody: (e) => `Nouveaux abonnements, appliqué automatiquement au paiement. Fin le ${e} à 23 h 59 (heure du Pacifique).`,
    rushBonus: "Les formules annuelles souscrites maintenant incluent aussi un audit GEO et un appel stratégie offerts.",
    cta: "Voir les formules",
    timeLeft: (cd) => `reste ${cd}`,
    startsIn: (cd) => `début dans ${cd}`,
    dismiss: "Fermer",
    stripTeaser: (s, e) =>
      `Black Friday du ${s}, 0 h, au ${e}, 23 h 59 (heure du Pacifique) : −40 % sur la première année de toute formule annuelle, −30 % sur les 3 premiers mois de toute formule mensuelle, pour les nouveaux abonnements, appliqué automatiquement au paiement.`,
    stripLive: (e) => `Nouveaux abonnements. Remise appliquée au paiement, sans code. Fin le ${e} à 23 h 59 (heure du Pacifique).`,
  },
  es: {
    badge: "BLACK FRIDAY",
    headline: "Hasta un 40 % de descuento en todos los planes",
    sub: "−40 % el primer año (anual) · −30 % durante 3 meses (mensual) · sin código",
    rushSub: "+ auditoría GEO y llamada de estrategia gratis en anual",
    subRush: "−40 % el primer año + auditoría GEO y llamada de estrategia gratis (anual) · −30 % durante 3 meses (mensual)",
    bannerCta: "Aprovechar oferta",
    mobileHeadline: "Black Friday: hasta −40 %",
    mobileCta: "Lo quiero",
    endsIn: "Termina en",
    teaserLead: "Black Friday: 40 % de descuento en tu primer año con plan anual, 30 % en tus 3 primeros meses con plan mensual.",
    teaserBody: (s) => `Empieza el ${s}, a las 0:00 (hora del Pacífico).`,
    liveLead: "Black Friday: 40 % de descuento en tu primer año con plan anual, 30 % en tus 3 primeros meses con plan mensual.",
    liveBody: (e) => `Nuevas suscripciones, se aplica automáticamente al pagar. Termina el ${e} a las 23:59 (hora del Pacífico).`,
    rushBonus: "Los planes anuales contratados ahora incluyen además una auditoría GEO y una llamada de estrategia gratis.",
    cta: "Ver planes",
    timeLeft: (cd) => `quedan ${cd}`,
    startsIn: (cd) => `empieza en ${cd}`,
    dismiss: "Cerrar",
    stripTeaser: (s, e) =>
      `Black Friday del ${s}, 0:00, al ${e}, 23:59 (hora del Pacífico): 40 % de descuento en el primer año de cualquier plan anual y 30 % en los 3 primeros meses de cualquier plan mensual, para nuevas suscripciones, aplicado automáticamente al pagar.`,
    stripLive: (e) => `Nuevas suscripciones. Se aplica al pagar, sin código. Termina el ${e} a las 23:59 (hora del Pacífico).`,
  },
  de: {
    badge: "BLACK FRIDAY",
    headline: "Bis zu 40 % Rabatt auf alle Tarife",
    sub: "−40 % im ersten Jahr (jährlich) · −30 % für 3 Monate (monatlich) · ohne Code",
    rushSub: "+ kostenloses GEO-Audit und Strategiegespräch beim Jahrestarif",
    subRush: "−40 % im 1. Jahr + kostenloses GEO-Audit und Strategiegespräch (jährlich) · −30 % für 3 Monate (monatlich)",
    bannerCta: "Angebot sichern",
    mobileHeadline: "Black Friday: bis zu −40 %",
    mobileCta: "Sichern",
    endsIn: "Endet in",
    teaserLead: "Black Friday: 40 % Rabatt auf dein erstes Jahr im Jahrestarif, 30 % auf deine ersten 3 Monate im Monatstarif.",
    teaserBody: (s) => `Ab ${s}, 0:00 Uhr (Pazifikzeit).`,
    liveLead: "Black Friday: 40 % Rabatt auf dein erstes Jahr im Jahrestarif, 30 % auf deine ersten 3 Monate im Monatstarif.",
    liveBody: (e) => `Für neue Abos, wird beim Bezahlen automatisch abgezogen. Endet am ${e} um 23:59 Uhr (Pazifikzeit).`,
    rushBonus: "Jahrestarife, die du jetzt abschließt, enthalten zusätzlich ein kostenloses GEO-Audit und ein Strategiegespräch.",
    cta: "Tarife ansehen",
    timeLeft: (cd) => `noch ${cd}`,
    startsIn: (cd) => `startet in ${cd}`,
    dismiss: "Schließen",
    stripTeaser: (s, e) =>
      `Black Friday von ${s}, 0:00 Uhr, bis ${e}, 23:59 Uhr (Pazifikzeit): 40 % Rabatt auf das erste Jahr jedes Jahrestarifs, 30 % auf die ersten 3 Monate jedes Monatstarifs, für neue Abos, beim Bezahlen automatisch abgezogen.`,
    stripLive: (e) => `Für neue Abos. Wird beim Bezahlen abgezogen, ohne Code. Endet am ${e} um 23:59 Uhr (Pazifikzeit).`,
  },
}

/** SG_BF2026_CYBER: the offer's name per label. `name` replaces the leading "Black Friday" of a sentence. */
const BF_LABEL_NAMES: Record<SaleLocale, Record<Exclude<BfLabel, "bf">, { badge: string; name: string }>> = {
  en: { cyber: { badge: "CYBER MONDAY", name: "Cyber Monday" }, last: { badge: "LAST CHANCE", name: "Last chance" } },
  fr: { cyber: { badge: "CYBER MONDAY", name: "Cyber Monday" }, last: { badge: "DERNIER JOUR", name: "Dernier jour" } },
  es: { cyber: { badge: "CYBER MONDAY", name: "Cyber Monday" }, last: { badge: "ÚLTIMO DÍA", name: "Último día" } },
  de: { cyber: { badge: "CYBER MONDAY", name: "Cyber Monday" }, last: { badge: "LETZTER TAG", name: "Letzter Tag" } },
}

/** SG_BF2026_CM_TIERS: the lines that state the annual % once tiers are on ("Black Friday" prefixes are swapped for the
 *  current label by bfCopy, like the base copy). */
const BF_TIER_COPY: Record<SaleLocale, Pick<Copy, "headline" | "sub" | "subRush" | "mobileHeadline" | "liveLead">> = {
  en: {
    headline: "Up to 50% off every plan",
    sub: "30–50% off year one (annual) · 30% off 3 months (monthly) · no code needed",
    subRush: "30–50% off year one + free GEO audit & strategy call (annual) · 30% off 3 months (monthly)",
    mobileHeadline: "Black Friday: up to 50% off",
    liveLead: "Black Friday: 30% to 50% off your first year on annual plans (Starter 30%, Plus 40%, Pro 50%, agency plans 40%), 30% off your first 3 months on monthly.",
  },
  fr: {
    headline: "Jusqu’à −50 % sur toutes les formules",
    sub: "−30 à −50 % la 1re année (annuel) · −30 % pendant 3 mois (mensuel) · sans code",
    subRush: "−30 à −50 % la 1re année + audit GEO et appel stratégie offerts (annuel) · −30 % pendant 3 mois (mensuel)",
    mobileHeadline: "Black Friday : jusqu’à −50 %",
    liveLead: "Black Friday : −30 à −50 % sur votre première année en annuel (Starter −30 %, Plus −40 %, Pro −50 %, formules agence −40 %), −30 % sur vos 3 premiers mois en mensuel.",
  },
  es: {
    headline: "Hasta un 50 % de descuento en todos los planes",
    sub: "−30 a −50 % el primer año (anual) · −30 % durante 3 meses (mensual) · sin código",
    subRush: "−30 a −50 % el primer año + auditoría GEO y llamada de estrategia gratis (anual) · −30 % durante 3 meses (mensual)",
    mobileHeadline: "Black Friday: hasta −50 %",
    liveLead: "Black Friday: del 30 % al 50 % de descuento en tu primer año con plan anual (Starter 30 %, Plus 40 %, Pro 50 %, planes de agencia 40 %), 30 % en tus 3 primeros meses con plan mensual.",
  },
  de: {
    headline: "Bis zu 50 % Rabatt auf alle Tarife",
    sub: "−30 bis −50 % im ersten Jahr (jährlich) · −30 % für 3 Monate (monatlich) · ohne Code",
    subRush: "−30 bis −50 % im 1. Jahr + kostenloses GEO-Audit und Strategiegespräch (jährlich) · −30 % für 3 Monate (monatlich)",
    mobileHeadline: "Black Friday: bis zu −50 %",
    liveLead: "Black Friday: 30 bis 50 % Rabatt auf dein erstes Jahr im Jahrestarif (Starter 30 %, Plus 40 %, Pro 50 %, Agentur-Tarife 40 %), 30 % auf deine ersten 3 Monate im Monatstarif.",
  },
}

/** "Black Friday" / "Cyber Monday" / "Last chance" in the visitor's language, for the current label. */
export function bfName(locale: SaleLocale, now: Date = new Date()): string {
  const l = bfLabel(now)
  return l === "bf" ? "Black Friday" : BF_LABEL_NAMES[locale][l].name
}
/** The badge text for the current label ("BLACK FRIDAY", "CYBER MONDAY", ...). */
export function bfBadge(locale: SaleLocale, now: Date = new Date()): string {
  const l = bfLabel(now)
  return l === "bf" ? BF_COPY[locale].badge : BF_LABEL_NAMES[locale][l].badge
}
/** BF_COPY for the current label: same offer copy, with the badge and the leading name swapped. */
export function bfCopy(locale: SaleLocale, now: Date = new Date()): Copy {
  const base: Copy = bfTiersOn(now) ? { ...BF_COPY[locale], ...BF_TIER_COPY[locale] } : BF_COPY[locale]
  const l = bfLabel(now)
  if (l === "bf") return base
  const { badge, name } = BF_LABEL_NAMES[locale][l]
  const swap = (s: string) => s.replace(/^Black Friday/, name)
  return { ...base, badge, mobileHeadline: swap(base.mobileHeadline), teaserLead: swap(base.teaserLead), liveLead: swap(base.liveLead) }
}

/**
 * SG_BF2026_SVC_V1 (2026-11-16, operator): Black Friday on the SERVICES pages only (never in the sitewide banner).
 * 25% off the three direct-buy services, applied by inc/actions/service_checkout.php (Stripe coupon BFSVC25-2026,
 * duration once), same window as the SaaS offer. Call-based sprint/retainers: 15% off the first month when signed
 * by the end date (applied by hand in the proposal).
 */
export const BF_SERVICES = {
  percentOff: 25,
  retainerMonth1PercentOff: 15,
  /** Only these checkout links are discounted server-side. */
  directBuyRe: /action=service_checkout&item=(report|article|cluster_sprint)\b/,
} as const

/** "$1,250" -> 1250; null when the string holds no single dollar amount. */
export function parseUsd(s: string): number | null {
  const m = s.match(/\$\s?([\d,]+(?:\.\d+)?)/)
  return m ? Number(m[1].replace(/,/g, "")) : null
}

/** 937.5 -> "$937.50", 2625 -> "$2,625" (cents only when there are cents, like Stripe shows). */
export function fmtUsd(n: number): string {
  const cents = Math.round(n * 100) % 100 !== 0
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: 2 })
}

export function bfServicePrice(listUsd: number): number {
  return Math.round(listUsd * (100 - BF_SERVICES.percentOff)) / 100
}

/**
 * SG_BF2026_V2 — plan-card copy while the offer is live ({total}/{full} are pre-formatted money strings).
 * Redesign 2026-11-18 (benchmark: Proton, WP Rocket, Elementor, SE Ranking): one soft pill, price in normal ink,
 * one line of terms; annual cards carry the bonus as its own pill (WP Rocket "+ Rocket Insights for FREE!" pattern).
 */
export const BF_CARD_COPY: Record<SaleLocale, { pillAnnual: string; pillMonthly: string; subAnnual: string; subMonthly: string; bonus: string; toggle: string }> = {
  en: { pillAnnual: "−40%", pillMonthly: "−30%", subAnnual: "{total} billed for year one, then {full}/yr", subMonthly: "for 3 months, then {full}/mo", bonus: "+ Free GEO audit & strategy call", toggle: "−40%" },
  fr: { pillAnnual: "−40 %", pillMonthly: "−30 %", subAnnual: "{total} facturés la 1re année, puis {full}/an", subMonthly: "pendant 3 mois, puis {full}/mois", bonus: "+ Audit GEO et appel stratégie offerts", toggle: "−40 %" },
  es: { pillAnnual: "−40 %", pillMonthly: "−30 %", subAnnual: "{total} facturados el primer año, luego {full}/año", subMonthly: "durante 3 meses, luego {full}/mes", bonus: "+ Auditoría GEO y llamada de estrategia gratis", toggle: "−40 %" },
  de: { pillAnnual: "−40 %", pillMonthly: "−30 %", subAnnual: "{total} für das 1. Jahr, danach {full}/Jahr", subMonthly: "für 3 Monate, danach {full}/Monat", bonus: "+ Gratis GEO-Audit und Strategiegespräch", toggle: "−40 %" },
}

/** Exact-to-the-cent BF prices (Stripe charges the exact percentage). */
export const bfAnnualYear = (yearly: number, pct: number = BF.annualPercentOff) => Math.round(yearly * (100 - pct)) / 100
export const bfMonthly = (monthly: number) => Math.round(monthly * (100 - BF.monthlyPercentOff)) / 100

/**
 * SG_BF2026_CM_TAKEOVER (2026-11-29, operator): full-width Cyber Monday hero on top of /pricing (TradingView
 * pattern: giant title, centred countdown, deal cards), shown ONLY while the Cyber Monday label runs
 * (BF.cyberStartIso -> BF.labelEndIso.cyber = Mon 00:00 PT -> Tue 23:59:59 PT, 48 h). It reverts by itself; to run it
 * longer, move lastChanceStartIso + labelEndIso.cyber (never past endIso). Display only: prices come from
 * bfAnnualYear (the same 40% the backend + Stripe apply). `?cm-preview=1` shows it outside the window (for review).
 */
export const CM_TAKEOVER = {
  startMs: Date.parse(BF.cyberStartIso),
  endMs: Math.min(Date.parse(BF.labelEndIso.cyber), Date.parse(BF.endIso)),
  /** <html> attribute set before first paint by the inline script on /pricing (no flash, no layout shift). */
  attr: "data-cm-takeover",
  previewParam: "cm-preview",
  /** Cards shown in the hero (ids from lib/plans.ts): the brand tab, which is where #plans opens. */
  planIds: ["starter", "consultant", "pro"] as const,
  campaign: "bf-2026-cyber-takeover",
} as const

/** Inline, pre-paint: sets the attribute when the takeover window is open (or on ?cm-preview=1). */
export const CM_TAKEOVER_SCRIPT = `(function(){try{var n=Date.now();if(/[?&]${CM_TAKEOVER.previewParam}=1(&|$)/.test(location.search)||(n>=${CM_TAKEOVER.startMs}&&n<=${CM_TAKEOVER.endMs}))document.documentElement.setAttribute("${CM_TAKEOVER.attr}","1")}catch(e){}})()`

export function cmTakeoverOn(now: number = Date.now(), search = ""): boolean {
  if (new RegExp(`[?&]${CM_TAKEOVER.previewParam}=1(&|$)`).test(search)) return true
  return now >= CM_TAKEOVER.startMs && now <= CM_TAKEOVER.endMs
}

export const CM_TAKEOVER_COPY: Record<SaleLocale, { title: string; endsIn: string; perMo: string; yearOne: (total: string, full: string) => string; monthly: string }> = {
  en: { title: "Cyber Monday", endsIn: "Sale ends in", perMo: "/mo", yearOne: (t, f) => `${t} for year one, then ${f}/yr`, monthly: "Prefer monthly? 30% off your first 3 months." },
  fr: { title: "Cyber Monday", endsIn: "L’offre se termine dans", perMo: "/mois", yearOne: (t, f) => `${t} la 1re année, puis ${f}/an`, monthly: "Plutôt au mois ? −30 % sur vos 3 premiers mois." },
  es: { title: "Cyber Monday", endsIn: "La oferta termina en", perMo: "/mes", yearOne: (t, f) => `${t} el primer año, luego ${f}/año`, monthly: "¿Prefieres pago mensual? 30 % de descuento en tus 3 primeros meses." },
  de: { title: "Cyber Monday", endsIn: "Angebot endet in", perMo: "/Monat", yearOne: (t, f) => `${t} im 1. Jahr, danach ${f}/Jahr`, monthly: "Lieber monatlich? 30 % Rabatt auf deine ersten 3 Monate." },
}

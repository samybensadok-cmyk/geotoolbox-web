"use client"

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { bridgeBeacon } from "@/components/tools/bridge-beacon"
import { l10n, widgetLocale, type L10n } from "@/components/tools/widget-i18n"
import { trackEvent } from "@/lib/analytics"
import { siteConfig } from "@/lib/config"
import type { BrandBattleEngine } from "@/lib/brand-battle-widgets"
import s from "./brand-battle-widget.module.css"

export type BrandBattleMode = "category" | "versus"
export type BrandBattleVerdict = "a" | "b" | "tie" | "insufficient" | "unknown"

type CachedCat = { slug: string; display: string }

type BattleSource = { host: string; url: string; title: string }
type BattleCard = {
  engine: BrandBattleEngine
  status: "ok" | "unavailable"
  match: "mentioned" | "not_mentioned" | "none" | "unavailable"
  brand_rank?: number | null
  brand_cited?: boolean | null
  competitor_match?: "mentioned" | "not_mentioned" | "none" | "unavailable"
  competitor_rank?: number | null
  competitor_cited?: boolean | null
  verdict?: BrandBattleVerdict | null
  brands: string[]
  excerpt: string
  sources: BattleSource[]
  cached: boolean
  updated_at: string
}
type BattlePayload = {
  mode?: BrandBattleMode
  category_slug: string
  category_display: string
  context_display?: string
  market: string
  lang: string
  brand_input: string
  domain_input: string
  competitor_input?: string
  competitor_domain_input?: string
  engines: BrandBattleEngine[]
  cards: BattleCard[]
  captured_at: string
  any_live: boolean
}

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string
      reset: (id?: string) => void
      remove: (id: string) => void
    }
  }
}

const ENGINE_LABELS: Record<BrandBattleEngine, string> = {
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  copilot: "Bing Copilot",
}

const MARKET_CODES = ["US", "GB", "CA", "AU", "FR", "BE", "CH", "ES", "MX", "CO", "AR", "DE", "AT"] as const

const MARKET_FALLBACK_LABELS: Record<string, string> = {
  US: "US",
  GB: "UK",
  CA: "CA",
  AU: "AU",
  FR: "FR",
  BE: "BE",
  CH: "CH",
  ES: "ES",
  MX: "MX",
  CO: "CO",
  AR: "AR",
  DE: "DE",
  AT: "AT",
}

const DEFAULT_MARKET: Record<string, string> = { en: "US", fr: "FR", es: "ES", de: "DE" }

const VERSUS_EXAMPLES: readonly { a: string; b: string; label: string }[] = [
  { a: "hubspot.com", b: "salesforce.com", label: "hubspot.com vs salesforce.com" },
  { a: "ahrefs.com", b: "semrush.com", label: "ahrefs.com vs semrush.com" },
]

function getMarketOptions(locale: string): { code: string; label: string }[] {
  let dn: Intl.DisplayNames | null = null
  try {
    if (typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function") {
      dn = new Intl.DisplayNames([locale], { type: "region" })
    }
  } catch {
    dn = null
  }
  return MARKET_CODES.map((code) => {
    const localized = dn ? dn.of(code) : undefined
    return { code, label: localized || MARKET_FALLBACK_LABELS[code] || code }
  })
}

export function isSafeHttpUrl(raw: unknown, expectedHost?: string): raw is string {
  if (typeof raw !== "string") return false
  const s = raw.trim()
  if (!s || /[\x00-\x20\x7F\\@]/.test(s)) return false
  try {
    const u = new URL(s)
    if (u.protocol !== "http:" && u.protocol !== "https:") return false
    if (u.username || u.password) return false
    const actualHost = u.hostname.toLowerCase().replace(/\.$/, "")
    if (!actualHost || !actualHost.includes(".")) return false
    if (expectedHost) {
      const exp = expectedHost.toLowerCase().replace(/\.$/, "")
      if (actualHost !== exp && actualHost.replace(/^www\./, "") !== exp.replace(/^www\./, "")) {
        return false
      }
    }
    return true
  } catch {
    return false
  }
}

type Copy = {
  modeListLabel: string
  tabCategory: string
  tabVersus: string
  presetsLabel: string
  presets: readonly [string, string, string]
  versusExamplesLabel: string
  catLabel: string
  catPlaceholder: string
  ctxLabel: string
  ctxPlaceholder: string
  brandLabel: string
  brandPlaceholder: string
  compLabelOpt: string
  compLabelReq: string
  compPlaceholder: string
  marketLabel: string
  submitCategory: (e1: string, e2: string) => string
  submitVersus: (e1: string, e2: string) => string
  running: (e1: string, e2: string) => string
  runTitle: (e1: string, e2: string) => string
  runAsking: string
  runSteps: readonly [string, string, string]
  presetColdHint: string
  verifyHint: string
  verifyUnavailable: string
  catError: string
  catErrorWithSiteHint: string
  invalidBrandError: string
  invalidCompError: string
  sameEntitiesError: string
  versusRequiredError: string
  rateLimitError: string
  dailyLimitError: string
  presetExpiredError: string
  saveUnavailableError: string
  networkError: string
  badgeMentioned: string
  badgeMissing: string
  badgeShelf: string
  badgeUnavailable: string
  verdictFavors: (name: string) => string
  verdictTie: string
  verdictInsufficient: string
  verdictSummary: string
  youLabel: string
  compShortLabel: string
  citedTag: string
  notCitedTag: string
  sourcesByLabel: (eng: string) => string
  unavailableCopy: string
  topBrandsLabel: string
  cachedTag: string
  liveTag: string
  saveCta: string
  savingCta: string
  saveNote: string
  agencyLink: string
  footNote: string
}

const COPY: L10n<Copy> = l10n({
  en: {
    modeListLabel: "Comparison mode",
    tabCategory: "Category check",
    tabVersus: "Brand / Site vs Site",
    presetsLabel: "Instant presets:",
    presets: ["CRM software", "Project management software", "SEO tools"],
    versusExamplesLabel: "Fill example:",
    catLabel: "Category",
    catPlaceholder: "e.g. CRM software, accounting tools",
    ctxLabel: "Context / category (optional)",
    ctxPlaceholder: "e.g. small business CRM",
    brandLabel: "Your brand or site",
    brandPlaceholder: "yourdomain.com or brand name",
    compLabelOpt: "Competitor (optional)",
    compLabelReq: "Competitor brand or site",
    compPlaceholder: "competitor.com or brand name",
    marketLabel: "Market",
    submitCategory: (e1, e2) => `Compare ${e1} vs ${e2}`,
    submitVersus: (e1, e2) => `Ask ${e1} & ${e2}`,
    running: (e1, e2) => `Asking ${e1} & ${e2}…`,
    runTitle: (e1, e2) => `Asking ${e1} and ${e2} live`,
    runAsking: "Asking",
    runSteps: ["Your question is with both AIs. This usually takes 10 to 45 seconds.", "They search the web and write their answers. We show both together.", "Still working. This takes a minute at most, so keep this page open."],
    presetColdHint: "Cached snapshot not yet available for this market — enter a category below to compare.",
    verifyHint: "Complete the quick human check below to run a live AI lookup:",
    verifyUnavailable: "Human verification could not load right now. Try a cached preset or reload the page.",
    catError: "Enter a category (3–60 characters, no URLs).",
    catErrorWithSiteHint: "Enter a category (e.g. CRM software), pick a preset, or switch to Brand / Site vs Site.",
    invalidBrandError: "Enter a valid brand name or website (no emails or special characters).",
    invalidCompError: "Enter a valid competitor brand name or website.",
    sameEntitiesError: "Enter two different brands or websites.",
    versusRequiredError: "Enter both your brand/site and a competitor to compare head-to-head.",
    rateLimitError: "Too many requests in a short window. Please wait a minute and try again.",
    dailyLimitError: "You reached today's free live lookup limit (3 per 24h). Try a cached preset or create a free account.",
    presetExpiredError: "This preset is refreshing right now. Click Compare to run a live lookup or pick another preset.",
    saveUnavailableError: "Save link is temporarily unavailable. You can still view the results above or retry shortly.",
    networkError: "Could not reach the comparison service. Please try again in a moment.",
    badgeMentioned: "Mentioned",
    badgeMissing: "Not mentioned",
    badgeShelf: "Brands named",
    badgeUnavailable: "Unavailable",
    verdictFavors: (name) => `Favors ${name}`,
    verdictTie: "Split / Tie",
    verdictInsufficient: "Limited public info",
    verdictSummary: "Summary",
    youLabel: "You",
    compShortLabel: "Competitor",
    citedTag: "Cited",
    notCitedTag: "Not cited",
    sourcesByLabel: (eng) => `Sources cited by ${eng}:`,
    unavailableCopy: "This engine did not return a complete answer right now. Try again shortly.",
    topBrandsLabel: "Top brands named:",
    cachedTag: "Cached",
    liveTag: "Live",
    saveCta: "Save this comparison free",
    savingCta: "Saving snapshot…",
    saveNote: "Save this comparison to a free account. No card required.",
    agencyLink: `Pitching a client? Email ${siteConfig.contactEmail}`,
    footNote: "Compares real public answers from each engine. Entered categories, brand names, and website domains are sent to external AI providers and results may be cached for 7 days — do not enter personal or confidential data. Custom live lookups are limited to 3 per 24h.",
  },
  fr: {
    modeListLabel: "Mode de comparaison",
    tabCategory: "Par catégorie",
    tabVersus: "Marque / Site vs Site",
    presetsLabel: "Exemples instantanés :",
    presets: ["Logiciel CRM", "Gestion de projet", "Outils SEO"],
    versusExamplesLabel: "Pré-remplir :",
    catLabel: "Catégorie",
    catPlaceholder: "ex. logiciel CRM, outil comptable",
    ctxLabel: "Contexte / catégorie (facultatif)",
    ctxPlaceholder: "ex. CRM pour PME",
    brandLabel: "Votre marque ou site",
    brandPlaceholder: "votre-site.fr ou nom de marque",
    compLabelOpt: "Concurrent (facultatif)",
    compLabelReq: "Concurrent (marque ou site)",
    compPlaceholder: "concurrent.fr ou nom de marque",
    marketLabel: "Marché",
    submitCategory: (e1, e2) => `Comparer ${e1} et ${e2}`,
    submitVersus: (e1, e2) => `Interroger ${e1} et ${e2}`,
    running: (e1, e2) => `Interrogation de ${e1} et ${e2}…`,
    runTitle: (e1, e2) => `${e1} et ${e2} interrogés en direct`,
    runAsking: "En cours",
    runSteps: ["Votre question est posée aux deux IA. Comptez en général 10 à 45 secondes.", "Elles cherchent sur le web et rédigent leur réponse. Les deux s’affichent ensemble.", "Toujours en cours. Une minute au maximum : gardez cette page ouverte."],
    presetColdHint: "Exemple pas encore en cache pour ce marché — saisissez une catégorie ci-dessous.",
    verifyHint: "Validez cette vérification rapide pour lancer une requête IA en direct :",
    verifyUnavailable: "La vérification humaine n'a pas pu charger. Essayez un exemple en cache ou rechargez la page.",
    catError: "Indiquez une catégorie (3 à 60 caractères, sans URL).",
    catErrorWithSiteHint: "Indiquez une catégorie (ex. logiciel CRM), cliquez un exemple ou passez à Marque / Site vs Site.",
    invalidBrandError: "Indiquez un nom de marque ou un site valide (sans e-mail ni caractère spécial).",
    invalidCompError: "Indiquez un concurrent valide (marque ou site web).",
    sameEntitiesError: "Indiquez deux marques ou sites différents.",
    versusRequiredError: "Indiquez votre marque/site et un concurrent pour lancer le face-à-face.",
    rateLimitError: "Trop de requêtes sur une courte période. Patientez un instant avant de réessayer.",
    dailyLimitError: "Limite de 3 requêtes IA en direct par 24 h atteinte. Essayez une catégorie en cache ou créez un compte gratuit.",
    presetExpiredError: "Cet exemple est en cours d'actualisation. Cliquez sur Comparer pour lancer la requête en direct.",
    saveUnavailableError: "Le lien de sauvegarde est momentanément indisponible. Vous pouvez consulter les résultats ci-dessus ou réessayer sous peu.",
    networkError: "Impossible de joindre le service de comparaison. Réessayez dans un instant.",
    badgeMentioned: "Mentionné",
    badgeMissing: "Non mentionné",
    badgeShelf: "Marques citées",
    badgeUnavailable: "Indisponible",
    verdictFavors: (name) => `Avantage ${name}`,
    verdictTie: "Égalité / Selon besoin",
    verdictInsufficient: "Peu d'infos publiques",
    verdictSummary: "Synthèse",
    youLabel: "Votre site",
    compShortLabel: "Concurrent",
    citedTag: "Cité",
    notCitedTag: "Non cité",
    sourcesByLabel: (eng) => `Sources citées par ${eng} :`,
    unavailableCopy: "Ce moteur n'a pas renvoyé de réponse complète pour le moment. Réessayez sous peu.",
    topBrandsLabel: "Marques recommandées :",
    cachedTag: "En cache",
    liveTag: "En direct",
    saveCta: "Enregistrer ce comparatif gratuitement",
    savingCta: "Enregistrement…",
    saveNote: "Enregistrez ce comparatif dans un compte gratuit, sans carte bancaire.",
    agencyLink: `Vous préparez un pitch client ? Écrivez à ${siteConfig.contactEmail}`,
    footNote: "Compare les réponses publiques des deux IA. Les catégories, noms de marque et domaines saisis sont transmis à des fournisseurs d'IA externes et les résultats peuvent être mis en cache 7 jours : n'y saisissez aucune donnée personnelle ou confidentielle. Limite de 3 requêtes en direct par 24 h.",
  },
  es: {
    modeListLabel: "Modo de comparación",
    tabCategory: "Por categoría",
    tabVersus: "Marca / Sitio vs Sitio",
    presetsLabel: "Ejemplos instantáneos:",
    presets: ["Software CRM", "Gestión de proyectos", "Herramientas SEO"],
    versusExamplesLabel: "Rellenar ejemplo:",
    catLabel: "Categoría",
    catPlaceholder: "ej. software CRM, contabilidad",
    ctxLabel: "Contexto / categoría (opcional)",
    ctxPlaceholder: "ej. CRM para pymes",
    brandLabel: "Tu marca o sitio web",
    brandPlaceholder: "tu-dominio.com o marca",
    compLabelOpt: "Competidor (opcional)",
    compLabelReq: "Competidor (marca o sitio)",
    compPlaceholder: "competidor.com o marca",
    marketLabel: "Mercado",
    submitCategory: (e1, e2) => `Comparar ${e1} y ${e2}`,
    submitVersus: (e1, e2) => `Consultar a ${e1} y ${e2}`,
    running: (e1, e2) => `Consultando a ${e1} y ${e2}…`,
    runTitle: (e1, e2) => `Consultando a ${e1} y ${e2} en directo`,
    runAsking: "En curso",
    runSteps: ["Tu pregunta está en manos de las dos IA. Suele tardar entre 10 y 45 segundos.", "Buscan en la web y redactan su respuesta. Mostramos las dos a la vez.", "Seguimos en ello. Tarda como máximo un minuto: no cierres esta página."],
    presetColdHint: "Este ejemplo aún no está en caché para este mercado; escribe una categoría abajo.",
    verifyHint: "Completa esta verificación rápida para lanzar una consulta en vivo:",
    verifyUnavailable: "No se pudo cargar la verificación humana. Prueba un ejemplo en caché o recarga la página.",
    catError: "Escribe una categoría (3–60 caracteres, sin URL).",
    catErrorWithSiteHint: "Escribe una categoría (ej. software CRM), elige un ejemplo o cambia a Marca / Sitio vs Sitio.",
    invalidBrandError: "Escribe una marca o sitio web válido (sin correos ni caracteres especiales).",
    invalidCompError: "Escribe un competidor válido (marca o sitio web).",
    sameEntitiesError: "Introduce dos marcas o sitios diferentes.",
    versusRequiredError: "Escribe tanto tu marca/sitio como un competidor para compararlos cara a cara.",
    rateLimitError: "Demasiadas solicitudes seguidas. Espera un minuto y vuelve a intentarlo.",
    dailyLimitError: "Alcanzaste el límite de 3 consultas en vivo por 24 h. Prueba una categoría en caché o crea una cuenta gratuita.",
    presetExpiredError: "Este ejemplo se está actualizando. Pulsa Comparar para ejecutar una consulta en vivo.",
    saveUnavailableError: "El enlace para guardar no está disponible ahora mismo. Puedes revisar los resultados arriba o reintentar en un momento.",
    networkError: "No se pudo conectar con el servicio de comparación. Inténtalo de nuevo en unos segundos.",
    badgeMentioned: "Con mención",
    badgeMissing: "Sin mención",
    badgeShelf: "Marcas mencionadas",
    badgeUnavailable: "No disponible",
    verdictFavors: (name) => `Favorece a ${name}`,
    verdictTie: "Empate / Depende",
    verdictInsufficient: "Poca info pública",
    verdictSummary: "Resumen",
    youLabel: "Tu marca",
    compShortLabel: "Competidor",
    citedTag: "Citado",
    notCitedTag: "No citado",
    sourcesByLabel: (eng) => `Fuentes citadas por ${eng}:`,
    unavailableCopy: "Este motor no devolvió una respuesta completa ahora mismo. Vuelve a intentarlo pronto.",
    topBrandsLabel: "Marcas recomendadas:",
    cachedTag: "En caché",
    liveTag: "En vivo",
    saveCta: "Guardar esta comparativa gratis",
    savingCta: "Guardando…",
    saveNote: "Guarda esta comparación en una cuenta gratuita. No necesitas tarjeta.",
    agencyLink: `¿Presentas una propuesta a un cliente? Escribe a ${siteConfig.contactEmail}`,
    footNote: "Compara respuestas públicas de cada IA. Las categorías, marcas y dominios introducidos se envían a proveedores de IA externos y los resultados pueden guardarse en caché 7 días: no introduzcas datos personales ni confidenciales. Consultas en vivo limitadas a 3 cada 24 h.",
  },
  de: {
    modeListLabel: "Vergleichsmodus",
    tabCategory: "Nach Kategorie",
    tabVersus: "Marke / Site vs. Site",
    presetsLabel: "Sofort-Beispiele:",
    presets: ["CRM-Software", "Projektmanagement-Software", "SEO-Tools"],
    versusExamplesLabel: "Beispiel füllen:",
    catLabel: "Kategorie",
    catPlaceholder: "z. B. CRM-Software, Buchhaltung",
    ctxLabel: "Kontext / Kategorie (optional)",
    ctxPlaceholder: "z. B. CRM für KMU",
    brandLabel: "Deine Marke oder Website",
    brandPlaceholder: "deine-domain.de oder Markenname",
    compLabelOpt: "Wettbewerber (optional)",
    compLabelReq: "Wettbewerber (Marke oder Site)",
    compPlaceholder: "wettbewerber.de oder Markenname",
    marketLabel: "Markt",
    submitCategory: (e1, e2) => `${e1} vs. ${e2} vergleichen`,
    submitVersus: (e1, e2) => `${e1} & ${e2} fragen`,
    running: (e1, e2) => `${e1} & ${e2} werden abgefragt …`,
    runTitle: (e1, e2) => `${e1} und ${e2} werden live gefragt`,
    runAsking: "Läuft",
    runSteps: ["Deine Frage ist bei beiden KIs. Das dauert meist 10 bis 45 Sekunden.", "Sie suchen im Web und schreiben ihre Antwort. Wir zeigen beide zusammen.", "Läuft noch. Es dauert höchstens eine Minute, lass die Seite offen."],
    presetColdHint: "Für diesen Markt noch nicht im Cache – gib unten eine Kategorie ein.",
    verifyHint: "Bestätige kurz die Prüfung unten für eine Live-Abfrage:",
    verifyUnavailable: "Die Sicherheitsprüfung konnte gerade nicht geladen werden. Nutze ein gecachtes Beispiel oder lade die Seite neu.",
    catError: "Gib eine Kategorie an (3–60 Zeichen, keine URL).",
    catErrorWithSiteHint: "Gib eine Kategorie ein (z. B. CRM-Software), wähle ein Beispiel oder wechsle zu Marke / Site vs. Site.",
    invalidBrandError: "Gib eine gültige Marke oder Website ein (keine E-Mails oder Sonderzeichen).",
    invalidCompError: "Gib einen gültigen Wettbewerber (Marke oder Website) ein.",
    sameEntitiesError: "Gib zwei unterschiedliche Marken oder Websites ein.",
    versusRequiredError: "Gib sowohl deine Marke/Website als auch einen Wettbewerber für den Direktvergleich ein.",
    rateLimitError: "Zu viele Anfragen in kurzer Zeit. Bitte warte einen Moment und versuche es erneut.",
    dailyLimitError: "Du hast das Limit von 3 Live-Abfragen pro 24 Std. erreicht. Nutze eine gecachte Kategorie oder erstelle ein kostenloses Konto.",
    presetExpiredError: "Dieses Beispiel wird gerade aktualisiert. Klicke auf Vergleichen für eine Live-Abfrage.",
    saveUnavailableError: "Der Speicher-Link ist gerade nicht verfügbar. Du kannst die Ergebnisse oben ansehen oder es kurz darauf erneut versuchen.",
    networkError: "Der Vergleichsdienst war kurz nicht erreichbar. Bitte versuche es in Kürze erneut.",
    badgeMentioned: "Genannt",
    badgeMissing: "Nicht genannt",
    badgeShelf: "Genannte Marken",
    badgeUnavailable: "Nicht verfügbar",
    verdictFavors: (name) => `Vorteil ${name}`,
    verdictTie: "Unentschieden / Je nach Bedarf",
    verdictInsufficient: "Wenig öffentliche Infos",
    verdictSummary: "Fazit",
    youLabel: "Du",
    compShortLabel: "Wettbewerber",
    citedTag: "Zitiert",
    notCitedTag: "Nicht zitiert",
    sourcesByLabel: (eng) => `Von ${eng} zitierte Quellen:`,
    unavailableCopy: "Diese KI hat gerade keine vollständige Antwort geliefert. Bitte versuche es in Kürze erneut.",
    topBrandsLabel: "Genannte Marken:",
    cachedTag: "Aus dem Cache",
    liveTag: "Live",
    saveCta: "Vergleich kostenlos speichern",
    savingCta: "Wird gespeichert…",
    saveNote: "Speichere den Vergleich in einem kostenlosen Konto. Du brauchst keine Kreditkarte.",
    agencyLink: `Für einen Kunden-Pitch? Schreib an ${siteConfig.contactEmail}`,
    footNote: "Vergleicht echte öffentliche Antworten beider KIs. Eingegebene Kategorien, Markennamen und Domains werden an externe KI-Anbieter übermittelt und Ergebnisse können 7 Tage zwischengespeichert werden – gib keine personenbezogenen oder vertraulichen Daten ein. Eigene Live-Abfragen sind auf 3 pro 24 Std. begrenzt.",
  },
})

let turnstileScriptPromise: Promise<void> | null = null
const TURNSTILE_LOAD_TIMEOUT_MS = 10000

export function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve()
  if (window.turnstile) return Promise.resolve()
  if (!turnstileScriptPromise) {
    turnstileScriptPromise = new Promise((resolve, reject) => {
      const stale = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]')
      if (stale) stale.remove()

      const sc = document.createElement("script")
      sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
      sc.async = true
      sc.defer = true

      let settled = false
      const cleanup = (failed: boolean) => {
        window.clearTimeout(timer)
        if (failed) {
          sc.remove()
          turnstileScriptPromise = null
        }
      }
      const timer = window.setTimeout(() => {
        if (settled) return
        settled = true
        cleanup(true)
        reject(new Error("turnstile_load_timeout"))
      }, TURNSTILE_LOAD_TIMEOUT_MS)

      sc.onload = () => {
        if (settled) return
        settled = true
        if (window.turnstile) {
          cleanup(false)
          resolve()
        } else {
          cleanup(true)
          reject(new Error("turnstile_global_missing"))
        }
      }
      sc.onerror = () => {
        if (settled) return
        settled = true
        cleanup(true)
        reject(new Error("turnstile_load_failed"))
      }
      document.head.appendChild(sc)
    })
  }
  return turnstileScriptPromise
}

/** Seconds that really run, so that a wait of up to a minute never looks frozen */
function useRunSeconds(on: boolean): number {
  const [sec, setSec] = useState(0)
  useEffect(() => {
    if (!on) return
    const t0 = Date.now()
    const tick = () => setSec(Math.floor((Date.now() - t0) / 1000))
    const first = window.setTimeout(tick, 0)
    const id = window.setInterval(tick, 250)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(id)
    }
  }, [on])
  return on ? sec : 0
}

export function buildBattleRequestBody(params: {
  mode?: BrandBattleMode
  category: string
  brand: string
  competitor?: string
  market: string
  locale: string
  engines: [BrandBattleEngine, BrandBattleEngine]
  sourceSlug: string
  turnstileToken?: string
  presetOnly?: boolean
}) {
  const mode: BrandBattleMode = params.mode === "versus" ? "versus" : "category"
  return {
    mode,
    category: params.category.trim(),
    brand: params.brand.trim(),
    competitor: (params.competitor ?? "").trim(),
    market: params.market,
    locale: params.locale,
    engines: params.engines,
    source_slug: params.sourceSlug,
    turnstile_token: params.turnstileToken || "",
    preset_only: mode === "category" ? Boolean(params.presetOnly) : false,
    want_claim: true,
  }
}

const VALID_SAVE_URL_RE = /^\/app\/\?action=brand_battle_claim&bb=[a-f0-9]{64}(?:&ref=[a-zA-Z0-9%._:-]+)?$/

export function canRenderSaveCta(hasOkCard: boolean, saveUrl: string | null): boolean {
  return Boolean(hasOkCard && saveUrl && VALID_SAVE_URL_RE.test(saveUrl))
}

export function payloadMatchesRequestedMode(
  payload: { mode?: BrandBattleMode; competitor_input?: unknown } | null | undefined,
  requested: BrandBattleMode,
  hadCompetitor = false
): boolean {
  if (!payload) return false
  const actual: BrandBattleMode = payload.mode === "versus" ? "versus" : "category"
  if (actual !== requested) return false
  if (hadCompetitor && typeof payload.competitor_input !== "string") return false
  return true
}

type PendingReq = {
  id: number
  mode: BrandBattleMode
  cat: string
  br: string
  comp: string
  mkt: string
}

export function BrandBattleWidget({
  e1,
  e2,
  locale = "en",
  slug = "",
}: {
  e1: BrandBattleEngine
  e2: BrandBattleEngine
  locale?: string
  slug?: string
}) {
  const wl = widgetLocale(locale)
  const c = COPY[wl]
  const n1 = ENGINE_LABELS[e1]
  const n2 = ENGINE_LABELS[e2]
  const marketOptions = useMemo(() => getMarketOptions(wl), [wl])

  const catId = useId()
  const ctxId = useId()
  const brandId = useId()
  const compId = useId()
  const marketId = useId()
  const datalistId = useId()
  const tabCatId = useId()
  const tabVsId = useId()
  const panelId = useId()

  const [mode, setMode] = useState<BrandBattleMode>("category")
  const [category, setCategory] = useState("")
  const [versusCtx, setVersusCtx] = useState("")
  const [brand, setBrand] = useState("")
  const [competitor, setCompetitor] = useState("")
  const [market, setMarket] = useState(DEFAULT_MARKET[wl] ?? "US")
  const [cachedCats, setCachedCats] = useState<CachedCat[]>([])
  const [siteKey, setSiteKey] = useState("")
  const [initReady, setInitReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [liveRun, setLiveRun] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [needsTs, setNeedsTs] = useState(false)
  const [tsNonce, setTsNonce] = useState(0)
  const [battle, setBattle] = useState<BattlePayload | null>(null)
  const [saveUrl, setSaveUrl] = useState<string | null>(null)

  const rootRef = useRef<HTMLDivElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const tabCatRef = useRef<HTMLButtonElement>(null)
  const tabVsRef = useRef<HTMLButtonElement>(null)
  const reqIdRef = useRef(0)
  const pendingReqRef = useRef<PendingReq | null>(null)
  const tsContainerRef = useRef<HTMLDivElement>(null)
  const tsWidgetIdRef = useRef<string | null>(null)
  const tsGenRef = useRef(0)
  const mountedRef = useRef(true)
  const sentResultViewRef = useRef(false)

  useEffect(() => {
    mountedRef.current = true
    const onPageShow = () => {
      if (mountedRef.current) setSaving(false)
    }
    window.addEventListener("pageshow", onPageShow)
    return () => {
      mountedRef.current = false
      window.removeEventListener("pageshow", onPageShow)
      tsGenRef.current += 1
      if (tsWidgetIdRef.current && window.turnstile) {
        try { window.turnstile.remove(tsWidgetIdRef.current) } catch { /* ignore */ }
      }
    }
  }, [])

  const invalidatePending = useCallback(() => {
    // Increment request generation + reset loading so in-flight responses from prior edits cannot hijack Turnstile or overwrite newer input state
    reqIdRef.current += 1
    pendingReqRef.current = null
    tsGenRef.current += 1
    setNeedsTs(false)
    setLoading(false)
  }, [])

  const switchMode = useCallback((nextMode: BrandBattleMode) => {
    if (nextMode === mode) return
    invalidatePending()
    setMode(nextMode)
    setError("")
    setBattle(null)
    setSaveUrl(null)
    sentResultViewRef.current = false
  }, [invalidatePending, mode])

  // Trigger init fetch lazily only once widget approaches the viewport (or on user focus)
  useEffect(() => {
    if (initReady) return
    const el = rootRef.current
    if (!el || typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setInitReady(true), 0)
      return () => window.clearTimeout(id)
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((x) => x.isIntersecting)) {
          setInitReady(true)
          io.disconnect()
        }
      },
      { rootMargin: "250px 0px" }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [initReady])

  // Load Turnstile site key + curated cached categories for the selected market
  useEffect(() => {
    if (!initReady) return
    let active = true
    const qs = new URLSearchParams({
      action: "brand_battle",
      init: "1",
      engines: `${e1},${e2}`,
      market,
      locale: wl,
    })
    fetch(`/index.php?${qs.toString()}`, { method: "GET", headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d || !d.ok) return
        if (typeof d.turnstile_site_key === "string" && d.turnstile_site_key) setSiteKey(d.turnstile_site_key)
        if (Array.isArray(d.cached_categories)) setCachedCats(d.cached_categories)
      })
      .catch(() => {})
    return () => { active = false }
  }, [initReady, e1, e2, market, wl])

  const mapServerError = useCallback(
    (code: unknown): string => {
      switch (code) {
        case "invalid_category": return c.catError
        case "invalid_brand": return c.invalidBrandError
        case "invalid_competitor": return c.invalidCompError
        case "same_entities":
        case "same_versus_entities": return c.sameEntitiesError
        case "versus_required": return c.versusRequiredError
        case "rate_limited": return c.rateLimitError
        case "daily_live_limit": return c.dailyLimitError
        case "preset_uncached": return c.presetExpiredError
        case "turnstile_required": return c.verifyHint
        default: return c.networkError
      }
    },
    [
      c.catError,
      c.dailyLimitError,
      c.invalidBrandError,
      c.invalidCompError,
      c.networkError,
      c.presetExpiredError,
      c.rateLimitError,
      c.sameEntitiesError,
      c.verifyHint,
      c.versusRequiredError,
    ]
  )

  const executeBattle = useCallback(
    async (
      reqMode: BrandBattleMode,
      catText: string,
      brText: string,
      compText: string,
      mkt: string,
      opts?: { tsToken?: string; presetOnly?: boolean; reqId?: number }
    ) => {
      const trimmedCat = catText.trim()
      const trimmedBr = brText.trim()
      const trimmedComp = compText.trim()

      if (reqMode === "category") {
        if (trimmedCat.length < 3 || trimmedCat.length > 60) {
          setError(trimmedBr !== "" || trimmedComp !== "" ? c.catErrorWithSiteHint : c.catError)
          return
        }
      } else {
        if (trimmedBr.length < 2 || trimmedComp.length < 2) {
          setError(c.versusRequiredError)
          return
        }
        if (trimmedCat !== "" && (trimmedCat.length < 3 || trimmedCat.length > 60)) {
          setError(c.catError)
          return
        }
      }

      const reqId = opts?.reqId ?? ++reqIdRef.current
      if (!opts?.tsToken) {
        pendingReqRef.current = null
        bridgeBeacon("start", "brand-battle", { locale: wl, slug })
      }
      setError("")
      setLiveRun(!opts?.presetOnly)
      setLoading(true)
      try {
        const res = await fetch("/index.php?action=brand_battle", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(
            buildBattleRequestBody({
              mode: reqMode,
              category: trimmedCat,
              brand: trimmedBr,
              competitor: trimmedComp,
              market: mkt,
              locale: wl,
              engines: [e1, e2],
              sourceSlug: slug,
              turnstileToken: opts?.tsToken,
              presetOnly: opts?.presetOnly,
            })
          ),
        })
        const data = await res.json().catch(() => null)
        if (!mountedRef.current || reqId !== reqIdRef.current) return

        if (res.status === 403 && data?.needs_verification) {
          // If a Turnstile token was already sent and the server still demands verification, stop to prevent an auto-retry lockout loop
          if (opts?.tsToken) {
            setNeedsTs(false)
            setError(c.verifyUnavailable)
            setLoading(false)
            return
          }
          const srvKey = typeof data?.turnstile_site_key === "string" ? data.turnstile_site_key : ""
          const effectiveKey = srvKey || siteKey
          if (srvKey && srvKey !== siteKey) setSiteKey(srvKey)
          if (!effectiveKey) {
            setNeedsTs(false)
            setError(c.verifyUnavailable)
            setLoading(false)
            return
          }
          pendingReqRef.current = { id: reqId, mode: reqMode, cat: trimmedCat, br: trimmedBr, comp: trimmedComp, mkt }
          setNeedsTs(true)
          setTsNonce((n) => n + 1)
          setLoading(false)
          return
        }

        if (!res.ok || !data?.ok || !data.battle || !payloadMatchesRequestedMode(data.battle, reqMode, trimmedComp !== "")) {
          setNeedsTs(false)
          setError(mapServerError(data?.error))
          setLoading(false)
          return
        }

        const payload = data.battle as BattlePayload
        const hasOk = Array.isArray(payload.cards) && payload.cards.some((card) => card.status === "ok")
        const rawSave = typeof data.save_url === "string" && VALID_SAVE_URL_RE.test(data.save_url) ? data.save_url : null

        tsGenRef.current += 1
        setNeedsTs(false)
        setBattle(payload)
        setSaveUrl(hasOk ? rawSave : null)
        sentResultViewRef.current = false
        setLoading(false)
        if (hasOk) {
          bridgeBeacon("result", "brand-battle", { locale: wl, slug })
        }
      } catch {
        if (!mountedRef.current || reqId !== reqIdRef.current) return
        setNeedsTs(false)
        setError(c.networkError)
        setLoading(false)
      }
    },
    [c.catError, c.catErrorWithSiteHint, c.networkError, c.verifyUnavailable, c.versusRequiredError, e1, e2, mapServerError, siteKey, slug, wl]
  )

  const hasOkCard = Boolean(battle && battle.cards.some((card) => card.status === "ok"))
  useEffect(() => {
    if (!battle || !hasOkCard || sentResultViewRef.current) return
    const el = resultsRef.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((x) => x.isIntersecting && x.intersectionRatio >= 0.25) && !sentResultViewRef.current) {
          sentResultViewRef.current = true
          bridgeBeacon("view", "brand-battle", { locale: wl, slug })
          io.disconnect()
        }
      },
      { threshold: [0.25] }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [battle, hasOkCard, loading, wl, slug])

  // Mount or reset Cloudflare Turnstile on demand with full frozen request snapshot
  useEffect(() => {
    if (!needsTs || !siteKey || !tsContainerRef.current) {
      tsGenRef.current += 1
      if (tsWidgetIdRef.current && window.turnstile) {
        try { window.turnstile.remove(tsWidgetIdRef.current) } catch { /* ignore */ }
        tsWidgetIdRef.current = null
      }
      return
    }
    let cancelled = false
    const gen = ++tsGenRef.current
    loadTurnstileScript()
      .then(() => {
        if (cancelled || gen !== tsGenRef.current || !mountedRef.current || !tsContainerRef.current || !window.turnstile) return
        if (tsWidgetIdRef.current) {
          try { window.turnstile.remove(tsWidgetIdRef.current) } catch { /* ignore */ }
          tsWidgetIdRef.current = null
        }
        const availW = tsContainerRef.current.clientWidth
        const tsSize = availW > 0 && availW < 310 ? "compact" : "normal"
        tsWidgetIdRef.current = window.turnstile.render(tsContainerRef.current, {
          sitekey: siteKey,
          action: "brand_battle",
          theme: "light",
          size: tsSize,
          callback: (token: string) => {
            if (cancelled || gen !== tsGenRef.current || !mountedRef.current) return
            const p = pendingReqRef.current
            if (p && p.id === reqIdRef.current) {
              pendingReqRef.current = null
              void executeBattle(p.mode, p.cat, p.br, p.comp, p.mkt, { tsToken: token, reqId: p.id })
            }
          },
          "expired-callback": () => {
            if (cancelled || gen !== tsGenRef.current) return
            if (tsWidgetIdRef.current && window.turnstile) {
              try { window.turnstile.reset(tsWidgetIdRef.current) } catch { /* ignore */ }
            }
          },
          "error-callback": () => {
            if (cancelled || gen !== tsGenRef.current || !mountedRef.current) return
            setError(c.verifyUnavailable)
          },
        })
      })
      .catch(() => {
        if (cancelled || gen !== tsGenRef.current || !mountedRef.current) return
        setNeedsTs(false)
        setError(c.verifyUnavailable)
      })
    return () => {
      cancelled = true
      tsGenRef.current += 1
      if (tsWidgetIdRef.current && window.turnstile) {
        try { window.turnstile.remove(tsWidgetIdRef.current) } catch { /* ignore */ }
        tsWidgetIdRef.current = null
      }
    }
  }, [needsTs, tsNonce, siteKey, executeBattle, c.verifyUnavailable])

  function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault()
    setInitReady(true)
    const activeCat = mode === "versus" ? versusCtx : category
    void executeBattle(mode, activeCat, brand, competitor, market)
  }

  function handlePreset(presetText: string) {
    setInitReady(true)
    invalidatePending()
    setCategory(presetText)
    // Preset chips ALWAYS enforce preset_only: true — never trigger Turnstile or live billing
    void executeBattle("category", presetText, brand, competitor, market, { presetOnly: true })
  }

  function handleVersusExample(a: string, b: string) {
    setInitReady(true)
    invalidatePending()
    setError("")
    setBrand(a)
    setCompetitor(b)
  }

  function handleTabKeyDown(ev: React.KeyboardEvent<HTMLButtonElement>) {
    if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
      ev.preventDefault()
      const next: BrandBattleMode = mode === "category" ? "versus" : "category"
      switchMode(next)
      if (next === "category") tabCatRef.current?.focus()
      else tabVsRef.current?.focus()
    }
  }

  const running = loading && liveRun
  const runSec = useRunSeconds(running)
  const showSaveButton = canRenderSaveCta(hasOkCard, saveUrl)

  function handleSaveClick() {
    if (!battle || saving || !showSaveButton || !saveUrl) return
    bridgeBeacon("click", "brand-battle", { locale: wl, slug })
    trackEvent("blog_cta_click", {
      placement: "brand_battle_widget",
      cta_target: "brand-battle",
      article: slug,
      locale: wl,
    })
    setSaving(true)
    window.location.href = saveUrl
  }

  const cachedDisplaySet = new Set(cachedCats.map((x) => x.display.toLowerCase()))
  const battleMode: BrandBattleMode = battle?.mode === "versus" ? "versus" : "category"

  return (
    <div ref={rootRef}>
      <div className={s.body}>
        <div role="tablist" aria-label={c.modeListLabel} className={s.modeTabs}>
          <button
            ref={tabCatRef}
            id={tabCatId}
            type="button"
            role="tab"
            aria-selected={mode === "category"}
            aria-controls={panelId}
            tabIndex={mode === "category" ? 0 : -1}
            onClick={() => switchMode("category")}
            onKeyDown={handleTabKeyDown}
            className={`${s.modeTab} ${mode === "category" ? s.modeTabActive : ""}`}
          >
            {c.tabCategory}
          </button>
          <button
            ref={tabVsRef}
            id={tabVsId}
            type="button"
            role="tab"
            aria-selected={mode === "versus"}
            aria-controls={panelId}
            tabIndex={mode === "versus" ? 0 : -1}
            onClick={() => switchMode("versus")}
            onKeyDown={handleTabKeyDown}
            className={`${s.modeTab} ${mode === "versus" ? s.modeTabActive : ""}`}
          >
            {c.tabVersus}
          </button>
        </div>

        <div id={panelId} role="tabpanel" aria-labelledby={mode === "category" ? tabCatId : tabVsId} className={s.tabPanel}>
          {mode === "category" ? (
            <div className={s.presetsRow}>
              <span className={s.presetsLabel}>{c.presetsLabel}</span>
              {c.presets.map((p) => {
                const isInstant = cachedDisplaySet.has(p.toLowerCase())
                return (
                  <button
                    key={p}
                    type="button"
                    disabled={loading || !isInstant}
                    title={isInstant ? undefined : c.presetColdHint}
                    onClick={() => handlePreset(p)}
                    className={s.presetChip}
                  >
                    {isInstant && <span className={s.instantDot} aria-hidden="true" />}
                    <span>{p}</span>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className={s.presetsRow}>
              <span className={s.presetsLabel}>{c.versusExamplesLabel}</span>
              {VERSUS_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  disabled={loading}
                  onClick={() => handleVersusExample(ex.a, ex.b)}
                  className={s.presetChip}
                >
                  <span>{ex.label}</span>
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <div className={s.formGrid}>
              {mode === "category" ? (
                <>
                  <div className={s.field}>
                    <label htmlFor={catId} className={s.label}>
                      {c.catLabel}
                    </label>
                    <input
                      id={catId}
                      type="text"
                      list={cachedCats.length > 0 ? datalistId : undefined}
                      maxLength={60}
                      value={category}
                      onFocus={() => setInitReady(true)}
                      onChange={(e) => {
                        invalidatePending()
                        setCategory(e.target.value)
                      }}
                      placeholder={c.catPlaceholder}
                      className={s.input}
                    />
                    {cachedCats.length > 0 && (
                      <datalist id={datalistId}>
                        {cachedCats.map((item) => (
                          <option key={item.slug} value={item.display} />
                        ))}
                      </datalist>
                    )}
                  </div>

                  <div className={s.field}>
                    <label htmlFor={brandId} className={s.label}>
                      {c.brandLabel}
                    </label>
                    <input
                      id={brandId}
                      type="text"
                      maxLength={120}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={brand}
                      onFocus={() => setInitReady(true)}
                      onChange={(e) => {
                        invalidatePending()
                        setBrand(e.target.value)
                      }}
                      placeholder={c.brandPlaceholder}
                      className={s.input}
                    />
                  </div>

                  <div className={s.field}>
                    <label htmlFor={compId} className={s.label}>
                      {c.compLabelOpt}
                    </label>
                    <input
                      id={compId}
                      type="text"
                      maxLength={120}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={competitor}
                      onFocus={() => setInitReady(true)}
                      onChange={(e) => {
                        invalidatePending()
                        setCompetitor(e.target.value)
                      }}
                      placeholder={c.compPlaceholder}
                      className={s.input}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className={s.field}>
                    <label htmlFor={brandId} className={s.label}>
                      {c.brandLabel}
                    </label>
                    <input
                      id={brandId}
                      type="text"
                      maxLength={120}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={brand}
                      onFocus={() => setInitReady(true)}
                      onChange={(e) => {
                        invalidatePending()
                        setBrand(e.target.value)
                      }}
                      placeholder={c.brandPlaceholder}
                      className={s.input}
                    />
                  </div>

                  <div className={s.field}>
                    <label htmlFor={compId} className={s.label}>
                      {c.compLabelReq}
                    </label>
                    <input
                      id={compId}
                      type="text"
                      maxLength={120}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={competitor}
                      onFocus={() => setInitReady(true)}
                      onChange={(e) => {
                        invalidatePending()
                        setCompetitor(e.target.value)
                      }}
                      placeholder={c.compPlaceholder}
                      className={s.input}
                    />
                  </div>

                  <div className={s.field}>
                    <label htmlFor={ctxId} className={s.label}>
                      {c.ctxLabel}
                    </label>
                    <input
                      id={ctxId}
                      type="text"
                      maxLength={60}
                      value={versusCtx}
                      onFocus={() => setInitReady(true)}
                      onChange={(e) => {
                        invalidatePending()
                        setVersusCtx(e.target.value)
                      }}
                      placeholder={c.ctxPlaceholder}
                      className={s.input}
                    />
                  </div>
                </>
              )}

              <div className={s.field}>
                <label htmlFor={marketId} className={s.label}>
                  {c.marketLabel}
                </label>
                <select
                  id={marketId}
                  value={market}
                  onFocus={() => setInitReady(true)}
                  onChange={(e) => {
                    setInitReady(true)
                    invalidatePending()
                    setCachedCats([])
                    setMarket(e.target.value)
                  }}
                  className={s.select}
                >
                  {marketOptions.map((m) => (
                    <option key={m.code} value={m.code}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={s.submitRow}>
              <button type="submit" disabled={loading} className={`${s.primaryBtn} ${running ? s.primaryBtnRunning : ""}`}>
                {running && <span className={s.runSpin} aria-hidden="true" />}
                <span>
                  {loading
                    ? c.running(n1, n2)
                    : mode === "versus"
                      ? c.submitVersus(n1, n2)
                      : c.submitCategory(n1, n2)}
                </span>
                {!loading && <span aria-hidden="true">→</span>}
              </button>
            </div>
          </form>
        </div>

        <div
          aria-live="polite"
          className={loading || needsTs || battle ? s.responseSlotActive : undefined}
        >
          {needsTs && (
            <div className={s.tsWrap} hidden={running}>
              <p className={s.tsHint}>{c.verifyHint}</p>
              <div ref={tsContainerRef} className={s.tsHost} />
            </div>
          )}

          {error && (
            <p role="alert" className={s.errorBox}>
              {error}
            </p>
          )}

          {running && (
            <div className={s.runPanel}>
              <p className={s.srOnly}>{c.runTitle(n1, n2)}</p>
              <div aria-hidden="true">
                <div className={s.runHead}>
                  <span className={s.runTitle}>{c.runTitle(n1, n2)}</span>
                  <span className={s.runClock}>{runSec} s</span>
                </div>
                <div className={s.runBar}>
                  <span className={s.runBarMove} />
                </div>
                <p className={s.runNote}>{c.runSteps[runSec < 10 ? 0 : runSec < 35 ? 1 : 2]}</p>
                <div className={s.loadingSlot}>
                  {[n1, n2].map((n) => (
                    <div key={n} className={s.loadingCard}>
                      <div className={s.runCardHead}>
                        <span className={s.runCardName}>{n}</span>
                        <span className={s.runChip}>{c.runAsking}</span>
                      </div>
                      <span className={s.runLine} />
                      <span className={s.runLine} />
                      <span className={s.runLine} />
                      <span className={s.runLine} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {battle && !running && (
            <div ref={resultsRef} className={s.resultsWrap} data-brand-battle-results="true" data-brand-battle-mode={battleMode}>
              <div className={s.resultsMeta}>
                <span>
                  <strong>{battle.category_display}</strong>
                  {battleMode !== "versus" && battle.brand_input ? ` · ${battle.brand_input}` : ""}
                  {battleMode !== "versus" && battle.competitor_input ? ` vs ${battle.competitor_input}` : ""}
                  {" · "}
                  {battle.market}
                </span>
              </div>

              <div className={s.cardsGrid}>
                {battle.cards.map((card) => {
                  const engName = ENGINE_LABELS[card.engine] ?? card.engine
                  const cardDate = card.updated_at ? card.updated_at.slice(0, 10) : battle.captured_at

                  let badgeClass = s.badgeShelf
                  let badgeLabel = c.badgeShelf
                  if (card.status !== "ok") {
                    badgeClass = s.badgeUnavailable
                    badgeLabel = c.badgeUnavailable
                  } else if (battleMode === "versus") {
                    if (card.verdict === "a") {
                      badgeClass = s.badgeMentioned
                      badgeLabel = c.verdictFavors(battle.brand_input || "A")
                    } else if (card.verdict === "b") {
                      badgeClass = s.badgeMissing
                      badgeLabel = c.verdictFavors(battle.competitor_input || "B")
                    } else if (card.verdict === "tie") {
                      badgeClass = s.badgeShelf
                      badgeLabel = c.verdictTie
                    } else if (card.verdict === "insufficient") {
                      badgeClass = s.badgeUnavailable
                      badgeLabel = c.verdictInsufficient
                    } else {
                      badgeClass = s.badgeShelf
                      badgeLabel = c.verdictSummary
                    }
                  } else if (card.match === "mentioned") {
                    badgeClass = s.badgeMentioned
                    badgeLabel = card.brand_rank ? `${c.badgeMentioned} #${card.brand_rank}` : c.badgeMentioned
                  } else if (card.match === "not_mentioned") {
                    if (card.brand_cited === true) {
                      badgeClass = s.badgeShelf
                      badgeLabel = c.citedTag
                    } else {
                      badgeClass = s.badgeMissing
                      badgeLabel = c.badgeMissing
                    }
                  }

                  const showCatScore =
                    card.status === "ok" &&
                    battleMode === "category" &&
                    Boolean(battle.brand_input || battle.competitor_input)
                  const showVsCitations =
                    card.status === "ok" &&
                    battleMode === "versus" &&
                    (typeof card.brand_cited === "boolean" || typeof card.competitor_cited === "boolean")
                  const safeSources = card.sources.filter((src) => isSafeHttpUrl(src.url, src.host)).slice(0, battleMode === "versus" ? 3 : 2)

                  return (
                    <div key={card.engine} className={s.engineCard}>
                      <div className={s.engineHead}>
                        <span className={s.engineName}>{engName}</span>
                        <span className={`${s.badge} ${badgeClass}`}>{badgeLabel}</span>
                      </div>

                      {card.status === "ok" && (
                        <p className={s.cardMeta}>
                          {card.cached ? c.cachedTag : c.liveTag}
                          {cardDate ? ` · ${cardDate}` : ""}
                        </p>
                      )}

                      {card.status !== "ok" ? (
                        <p className={s.excerpt}>{c.unavailableCopy}</p>
                      ) : (
                        <>
                          {showCatScore && (
                            <div className={s.scoreStrip}>
                              {battle.brand_input && (
                                <span
                                  className={`${s.scoreItem} ${card.match === "mentioned" ? s.scoreHit : s.scoreMiss}`}
                                >
                                  <strong>{c.youLabel}:</strong> {battle.brand_input} —{" "}
                                  {card.match === "mentioned"
                                    ? `${c.badgeMentioned}${card.brand_rank ? ` #${card.brand_rank}` : ""}`
                                    : c.badgeMissing}
                                  {card.brand_cited === true ? ` · ${c.citedTag}` : ""}
                                </span>
                              )}
                              {battle.competitor_input && (
                                <span
                                  className={`${s.scoreItem} ${card.competitor_match === "mentioned" ? s.scoreCompHit : s.scoreNeutral}`}
                                >
                                  <strong>{c.compShortLabel}:</strong> {battle.competitor_input} —{" "}
                                  {card.competitor_match === "mentioned"
                                    ? `${c.badgeMentioned}${card.competitor_rank ? ` #${card.competitor_rank}` : ""}`
                                    : c.badgeMissing}
                                  {card.competitor_cited === true ? ` · ${c.citedTag}` : ""}
                                </span>
                              )}
                            </div>
                          )}

                          {showVsCitations && (
                            <div className={s.scoreStrip}>
                              {typeof card.brand_cited === "boolean" && (
                                <span className={`${s.scoreItem} ${card.brand_cited ? s.scoreHit : s.scoreNeutral}`}>
                                  <strong>{battle.brand_input}:</strong> {card.brand_cited ? c.citedTag : c.notCitedTag}
                                </span>
                              )}
                              {typeof card.competitor_cited === "boolean" && (
                                <span className={`${s.scoreItem} ${card.competitor_cited ? s.scoreCompHit : s.scoreNeutral}`}>
                                  <strong>{battle.competitor_input}:</strong> {card.competitor_cited ? c.citedTag : c.notCitedTag}
                                </span>
                              )}
                            </div>
                          )}

                          {card.brands.length > 0 && (
                            <ul className={s.brandsList} aria-label={c.topBrandsLabel}>
                              {card.brands.slice(0, 5).map((b, idx) => {
                                const rank = idx + 1
                                const isBrandHit = card.brand_rank === rank
                                const isCompHit = card.competitor_rank === rank
                                const pillCls = isBrandHit
                                  ? `${s.brandPill} ${s.brandPillHit}`
                                  : isCompHit
                                    ? `${s.brandPill} ${s.brandPillComp}`
                                    : s.brandPill
                                return (
                                  <li key={`${rank}-${b}`} className={pillCls}>
                                    {b}
                                  </li>
                                )
                              })}
                            </ul>
                          )}
                          {card.excerpt && <p className={s.excerpt}>{card.excerpt}</p>}
                          {safeSources.length > 0 && (
                            <div className={s.sourcesBlock}>
                              {battleMode === "versus" && (
                                <span className={s.sourcesLabel}>{c.sourcesByLabel(engName)}</span>
                              )}
                              <div className={s.sourcesRow}>
                                {safeSources.map((src) => (
                                  <a
                                    key={src.host}
                                    href={src.url}
                                    target="_blank"
                                    rel="noopener noreferrer nofollow"
                                    className={s.sourceChip}
                                  >
                                    {src.host}
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )
                })}
              </div>

              {hasOkCard && (
                <div className={s.saveBand}>
                  {showSaveButton ? (
                    <>
                      <div className={s.saveActions}>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleSaveClick}
                          className={s.primaryBtn}
                        >
                          <span>{saving ? c.savingCta : c.saveCta}</span>
                          <span aria-hidden="true">→</span>
                        </button>
                        <a
                          href={`mailto:${siteConfig.contactEmail}?subject=Brand%20Battle%20client%20pitch`}
                          className={s.agencyLink}
                        >
                          {c.agencyLink}
                        </a>
                      </div>
                      <p className={s.saveNote}>{c.saveNote}</p>
                    </>
                  ) : (
                    <>
                      <p className={s.saveNote}>{c.saveUnavailableError}</p>
                      <a
                        href={`mailto:${siteConfig.contactEmail}?subject=Brand%20Battle%20client%20pitch`}
                        className={s.agencyLink}
                      >
                        {c.agencyLink}
                      </a>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className={s.foot}>
        <p className={s.footNote}>{c.footNote}</p>
      </div>
    </div>
  )
}

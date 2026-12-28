"use client"

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { bridgeBeacon } from "@/components/tools/bridge-beacon"
import { l10n, widgetLocale, type L10n } from "@/components/tools/widget-i18n"
import { trackEvent } from "@/lib/analytics"
import { siteConfig } from "@/lib/config"
import type { BrandBattleEngine } from "@/lib/brand-battle-widgets"
import s from "./brand-battle-widget.module.css"

type CachedCat = { slug: string; display: string }

type BattleSource = { host: string; url: string; title: string }
type BattleCard = {
  engine: BrandBattleEngine
  status: "ok" | "unavailable"
  match: "mentioned" | "not_mentioned" | "none" | "unavailable"
  brands: string[]
  excerpt: string
  sources: BattleSource[]
  cached: boolean
  updated_at: string
}
type BattlePayload = {
  category_slug: string
  category_display: string
  market: string
  lang: string
  brand_input: string
  domain_input: string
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

type Copy = {
  presetsLabel: string
  presets: readonly [string, string, string]
  catLabel: string
  catPlaceholder: string
  brandLabel: string
  brandPlaceholder: string
  marketLabel: string
  submit: (e1: string, e2: string) => string
  running: (e1: string, e2: string) => string
  presetColdHint: string
  verifyHint: string
  verifyUnavailable: string
  catError: string
  rateLimitError: string
  dailyLimitError: string
  presetExpiredError: string
  saveUnavailableError: string
  networkError: string
  badgeMentioned: string
  badgeMissing: string
  badgeShelf: string
  badgeUnavailable: string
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
    presetsLabel: "Try a preset:",
    presets: ["CRM software", "Project management software", "SEO tools"],
    catLabel: "Category",
    catPlaceholder: "e.g. CRM software, accounting tools",
    brandLabel: "Brand or website (optional)",
    brandPlaceholder: "yourdomain.com or brand name",
    marketLabel: "Market",
    submit: (e1, e2) => `Compare ${e1} vs ${e2}`,
    running: (e1, e2) => `Asking ${e1} & ${e2}… (~15–45s)`,
    presetColdHint: "Cached snapshot not yet available for this market — enter a category below to compare.",
    verifyHint: "Complete the quick human check below to run a live AI lookup:",
    verifyUnavailable: "Human verification could not load right now. Try a cached preset or reload the page.",
    catError: "Enter a category (3–60 characters, no URLs).",
    rateLimitError: "Too many requests in a short window. Please wait a minute and try again.",
    dailyLimitError: "You reached today's free live lookup limit (3 per 24h). Try a cached preset or create a free account.",
    presetExpiredError: "This preset is refreshing right now. Click Compare to run a live lookup or pick another preset.",
    saveUnavailableError: "Save link is temporarily unavailable. You can still view the results above or retry shortly.",
    networkError: "Could not reach the comparison service. Please try again in a moment.",
    badgeMentioned: "Mentioned",
    badgeMissing: "Not mentioned",
    badgeShelf: "Brands named",
    badgeUnavailable: "Unavailable",
    unavailableCopy: "This engine did not return a complete answer right now. Try again shortly.",
    topBrandsLabel: "Top brands named:",
    cachedTag: "Cached",
    liveTag: "Live",
    saveCta: "Save this comparison free",
    savingCta: "Saving snapshot…",
    saveNote: "Save this comparison to a free account. No card required.",
    agencyLink: `Pitching a client? Email ${siteConfig.contactEmail}`,
    footNote: "Compares real public category answers from each engine. Custom categories are sent to external AI providers — do not enter personal or confidential data. Cached categories load instantly; custom live lookups are limited to 3 per 24h.",
  },
  fr: {
    presetsLabel: "Exemples :",
    presets: ["Logiciel CRM", "Gestion de projet", "Outils SEO"],
    catLabel: "Catégorie",
    catPlaceholder: "ex. logiciel CRM, outil comptable",
    brandLabel: "Marque ou site web (facultatif)",
    brandPlaceholder: "votre-site.fr ou nom de marque",
    marketLabel: "Marché",
    submit: (e1, e2) => `Comparer ${e1} et ${e2}`,
    running: (e1, e2) => `Interrogation de ${e1} et ${e2}… (~15–45 s)`,
    presetColdHint: "Exemple pas encore en cache pour ce marché — saisissez une catégorie ci-dessous.",
    verifyHint: "Validez cette vérification rapide pour lancer une requête IA en direct :",
    verifyUnavailable: "La vérification humaine n'a pas pu charger. Essayez un exemple en cache ou rechargez la page.",
    catError: "Indiquez une catégorie (3 à 60 caractères, sans URL).",
    rateLimitError: "Trop de requêtes sur une courte période. Patientez un instant avant de réessayer.",
    dailyLimitError: "Limite de 3 requêtes IA en direct par 24 h atteinte. Essayez une catégorie en cache ou créez un compte gratuit.",
    presetExpiredError: "Cet exemple est en cours d'actualisation. Cliquez sur Comparer pour lancer la requête en direct.",
    saveUnavailableError: "Le lien de sauvegarde est momentanément indisponible. Vous pouvez consulter les résultats ci-dessus ou réessayer sous peu.",
    networkError: "Impossible de joindre le service de comparaison. Réessayez dans un instant.",
    badgeMentioned: "Marque mentionnée",
    badgeMissing: "Aucune mention",
    badgeShelf: "Marques citées",
    badgeUnavailable: "Indisponible",
    unavailableCopy: "Ce moteur n'a pas renvoyé de réponse complète pour le moment. Réessayez sous peu.",
    topBrandsLabel: "Marques recommandées :",
    cachedTag: "En cache",
    liveTag: "En direct",
    saveCta: "Enregistrer ce comparatif gratuitement",
    savingCta: "Enregistrement…",
    saveNote: "Enregistrez ce comparatif dans un compte gratuit, sans carte bancaire.",
    agencyLink: `Vous préparez un pitch client ? Écrivez à ${siteConfig.contactEmail}`,
    footNote: "Compare les réponses publiques des deux IA pour votre catégorie. Les catégories personnalisées sont transmises à des fournisseurs d'IA externes : n'y saisissez aucune donnée personnelle ou confidentielle. Les catégories en cache s'affichent instantanément ; les requêtes en direct sont limitées à 3 par 24 h.",
  },
  es: {
    presetsLabel: "Ejemplos:",
    presets: ["Software CRM", "Gestión de proyectos", "Herramientas SEO"],
    catLabel: "Categoría",
    catPlaceholder: "ej. software CRM, contabilidad",
    brandLabel: "Marca o sitio web (opcional)",
    brandPlaceholder: "tu-dominio.com o marca",
    marketLabel: "Mercado",
    submit: (e1, e2) => `Comparar ${e1} y ${e2}`,
    running: (e1, e2) => `Consultando a ${e1} y ${e2}… (~15–45 s)`,
    presetColdHint: "Este ejemplo aún no está en caché para este mercado; escribe una categoría abajo.",
    verifyHint: "Completa esta verificación rápida para lanzar una consulta en vivo:",
    verifyUnavailable: "No se pudo cargar la verificación humana. Prueba un ejemplo en caché o recarga la página.",
    catError: "Escribe una categoría (3–60 caracteres, sin URL).",
    rateLimitError: "Demasiadas solicitudes seguidas. Espera un minuto y vuelve a intentarlo.",
    dailyLimitError: "Alcanzaste el límite de 3 consultas en vivo por 24 h. Prueba una categoría en caché o crea una cuenta gratuita.",
    presetExpiredError: "Este ejemplo se está actualizando. Pulsa Comparar para ejecutar una consulta en vivo.",
    saveUnavailableError: "El enlace para guardar no está disponible ahora mismo. Puedes revisar los resultados arriba o reintentar en un momento.",
    networkError: "No se pudo conectar con el servicio de comparación. Inténtalo de nuevo en unos segundos.",
    badgeMentioned: "Con mención",
    badgeMissing: "Sin mención",
    badgeShelf: "Marcas mencionadas",
    badgeUnavailable: "No disponible",
    unavailableCopy: "Este motor no devolvió una respuesta completa ahora mismo. Vuelve a intentarlo pronto.",
    topBrandsLabel: "Marcas recomendadas:",
    cachedTag: "En caché",
    liveTag: "En vivo",
    saveCta: "Guardar esta comparativa gratis",
    savingCta: "Guardando…",
    saveNote: "Guarda esta comparación en una cuenta gratuita. No necesitas tarjeta.",
    agencyLink: `¿Presentas una propuesta a un cliente? Escribe a ${siteConfig.contactEmail}`,
    footNote: "Compara respuestas reales por categoría en cada IA. Las categorías personalizadas se envían a proveedores de IA externos: no introduzcas datos personales ni confidenciales. Las categorías en caché cargan al instante; las consultas en vivo están limitadas a 3 cada 24 h.",
  },
  de: {
    presetsLabel: "Beispiele:",
    presets: ["CRM-Software", "Projektmanagement-Software", "SEO-Tools"],
    catLabel: "Kategorie",
    catPlaceholder: "z. B. CRM-Software, Buchhaltung",
    brandLabel: "Marke oder Website (optional)",
    brandPlaceholder: "deine-domain.de oder Markenname",
    marketLabel: "Markt",
    submit: (e1, e2) => `${e1} vs. ${e2} vergleichen`,
    running: (e1, e2) => `${e1} & ${e2} werden abgefragt … (~15–45 Sek.)`,
    presetColdHint: "Für diesen Markt noch nicht im Cache – gib unten eine Kategorie ein.",
    verifyHint: "Bestätige kurz die Prüfung unten für eine Live-Abfrage:",
    verifyUnavailable: "Die Sicherheitsprüfung konnte gerade nicht geladen werden. Nutze ein gecachtes Beispiel oder lade die Seite neu.",
    catError: "Gib eine Kategorie an (3–60 Zeichen, keine URL).",
    rateLimitError: "Zu viele Anfragen in kurzer Zeit. Bitte warte einen Moment und versuche es erneut.",
    dailyLimitError: "Du hast das Limit von 3 Live-Abfragen pro 24 Std. erreicht. Nutze eine gecachte Kategorie oder erstelle ein kostenloses Konto.",
    presetExpiredError: "Dieses Beispiel wird gerade aktualisiert. Klicke auf Vergleichen für eine Live-Abfrage.",
    saveUnavailableError: "Der Speicher-Link ist gerade nicht verfügbar. Du kannst die Ergebnisse oben ansehen oder es kurz darauf erneut versuchen.",
    networkError: "Der Vergleichsdienst war kurz nicht erreichbar. Bitte versuche es in Kürze erneut.",
    badgeMentioned: "Genannt",
    badgeMissing: "Nicht genannt",
    badgeShelf: "Genannte Marken",
    badgeUnavailable: "Nicht verfügbar",
    unavailableCopy: "Diese KI hat gerade keine vollständige Antwort geliefert. Bitte versuche es in Kürze erneut.",
    topBrandsLabel: "Genannte Marken:",
    cachedTag: "Aus dem Cache",
    liveTag: "Live",
    saveCta: "Vergleich kostenlos speichern",
    savingCta: "Wird gespeichert…",
    saveNote: "Speichere den Vergleich in einem kostenlosen Konto. Du brauchst keine Kreditkarte.",
    agencyLink: `Für einen Kunden-Pitch? Schreib an ${siteConfig.contactEmail}`,
    footNote: "Vergleicht echte öffentliche Kategorie-Antworten beider KIs. Eigene Kategorien werden an externe KI-Anbieter übermittelt – gib keine personenbezogenen oder vertraulichen Daten ein. Gecachte Kategorien laden sofort; eigene Live-Abfragen sind auf 3 pro 24 Std. begrenzt.",
  },
})

let turnstileScriptPromise: Promise<void> | null = null
const TURNSTILE_LOAD_TIMEOUT_MS = 10000

/**
 * Load Cloudflare Turnstile explicit-render script once with clean failure recovery:
 * removes any stale/failed <script> tag on error or 10s timeout so retries always inject a fresh element.
 */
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

export function buildBattleRequestBody(params: {
  category: string
  brand: string
  market: string
  locale: string
  engines: [BrandBattleEngine, BrandBattleEngine]
  sourceSlug: string
  turnstileToken?: string
  presetOnly?: boolean
}) {
  return {
    category: params.category.trim(),
    brand: params.brand.trim(),
    market: params.market,
    locale: params.locale,
    engines: params.engines,
    source_slug: params.sourceSlug,
    turnstile_token: params.turnstileToken || "",
    preset_only: Boolean(params.presetOnly),
    want_claim: true,
  }
}

const VALID_SAVE_URL_RE = /^\/app\/\?action=brand_battle_claim&bb=[a-f0-9]{64}(?:&ref=[a-zA-Z0-9%._:-]+)?$/

export function canRenderSaveCta(hasOkCard: boolean, saveUrl: string | null): boolean {
  return Boolean(hasOkCard && saveUrl && VALID_SAVE_URL_RE.test(saveUrl))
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
  const brandId = useId()
  const marketId = useId()
  const datalistId = useId()

  const [category, setCategory] = useState("")
  const [brand, setBrand] = useState("")
  const [market, setMarket] = useState(DEFAULT_MARKET[wl] ?? "US")
  const [cachedCats, setCachedCats] = useState<CachedCat[]>([])
  const [siteKey, setSiteKey] = useState("")
  const [initReady, setInitReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [needsTs, setNeedsTs] = useState(false)
  const [tsNonce, setTsNonce] = useState(0)
  const [battle, setBattle] = useState<BattlePayload | null>(null)
  const [saveUrl, setSaveUrl] = useState<string | null>(null)

  const rootRef = useRef<HTMLDivElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const reqIdRef = useRef(0)
  const pendingReqRef = useRef<{ id: number; cat: string; br: string; mkt: string } | null>(null)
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
        case "rate_limited": return c.rateLimitError
        case "daily_live_limit": return c.dailyLimitError
        case "preset_uncached": return c.presetExpiredError
        case "turnstile_required": return c.verifyHint
        default: return c.networkError
      }
    },
    [c.catError, c.dailyLimitError, c.networkError, c.presetExpiredError, c.rateLimitError, c.verifyHint]
  )

  const executeBattle = useCallback(
    async (catText: string, brText: string, mkt: string, opts?: { tsToken?: string; presetOnly?: boolean; reqId?: number }) => {
      const trimmedCat = catText.trim()
      if (trimmedCat.length < 3 || trimmedCat.length > 60) {
        setError(c.catError)
        return
      }
      const reqId = opts?.reqId ?? ++reqIdRef.current
      if (!opts?.tsToken) {
        pendingReqRef.current = null
        bridgeBeacon("start", "brand-battle", { locale: wl, slug })
      }
      setError("")
      setLoading(true)
      try {
        const res = await fetch("/index.php?action=brand_battle", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(
            buildBattleRequestBody({
              category: trimmedCat,
              brand: brText,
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
          const srvKey = typeof data?.turnstile_site_key === "string" ? data.turnstile_site_key : ""
          const effectiveKey = srvKey || siteKey
          if (srvKey && srvKey !== siteKey) setSiteKey(srvKey)
          if (!effectiveKey) {
            setNeedsTs(false)
            setError(c.verifyUnavailable)
            setLoading(false)
            return
          }
          pendingReqRef.current = { id: reqId, cat: trimmedCat, br: brText.trim(), mkt }
          setNeedsTs(true)
          setTsNonce((n) => n + 1)
          setLoading(false)
          return
        }

        if (!res.ok || !data?.ok || !data.battle) {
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
    [c.catError, c.networkError, c.verifyUnavailable, e1, e2, mapServerError, siteKey, slug, wl]
  )

  // Observe actual visibility of usable results before firing the `view` funnel beacon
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
  }, [battle, hasOkCard, wl, slug])

  // Mount or reset Cloudflare Turnstile on demand with generation guard, cleanup removal, & responsive compact sizing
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
              void executeBattle(p.cat, p.br, p.mkt, { tsToken: token, reqId: p.id })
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
    void executeBattle(category, brand, market)
  }

  function handlePreset(presetText: string) {
    setInitReady(true)
    setCategory(presetText)
    // Preset chips ALWAYS enforce preset_only: true — never trigger Turnstile or live billing
    void executeBattle(presetText, brand, market, { presetOnly: true })
  }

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

  return (
    <div ref={rootRef}>
      <div className={s.body}>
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

        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          <div className={s.formGrid}>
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
                onChange={(e) => setCategory(e.target.value)}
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
                onChange={(e) => setBrand(e.target.value)}
                placeholder={c.brandPlaceholder}
                className={s.input}
              />
            </div>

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
            <button type="submit" disabled={loading} className={s.primaryBtn}>
              <span>{loading ? c.running(n1, n2) : c.submit(n1, n2)}</span>
              {!loading && <span aria-hidden="true">→</span>}
            </button>
          </div>
        </form>

        <div
          aria-live="polite"
          className={loading || needsTs || battle ? s.responseSlotActive : undefined}
        >
          {needsTs && (
            <div className={s.tsWrap}>
              <p className={s.tsHint}>{c.verifyHint}</p>
              <div ref={tsContainerRef} className={s.tsHost} />
            </div>
          )}

          {error && (
            <p role="alert" className={s.errorBox}>
              {error}
            </p>
          )}

          {loading && !battle && !needsTs && (
            <div className={s.loadingSlot} aria-hidden="true">
              <div className={s.loadingCard} />
              <div className={s.loadingCard} />
            </div>
          )}

          {battle && (
            <div ref={resultsRef} className={s.resultsWrap} data-brand-battle-results="true">
              <div className={s.resultsMeta}>
                <span>
                  <strong>{battle.category_display}</strong>
                  {battle.brand_input ? ` · ${battle.brand_input}` : ""} · {battle.market}
                </span>
              </div>

              <div className={s.cardsGrid}>
                {battle.cards.map((card) => {
                  const engName = ENGINE_LABELS[card.engine] ?? card.engine
                  const cardDate = card.updated_at ? card.updated_at.slice(0, 10) : battle.captured_at
                  const badgeClass =
                    card.status !== "ok"
                      ? s.badgeUnavailable
                      : card.match === "mentioned"
                        ? s.badgeMentioned
                        : card.match === "not_mentioned"
                          ? s.badgeMissing
                          : s.badgeShelf
                  const badgeLabel =
                    card.status !== "ok"
                      ? c.badgeUnavailable
                      : card.match === "mentioned"
                        ? c.badgeMentioned
                        : card.match === "not_mentioned"
                          ? c.badgeMissing
                          : c.badgeShelf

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
                          {card.brands.length > 0 && (
                            <ul className={s.brandsList} aria-label={c.topBrandsLabel}>
                              {card.brands.slice(0, 5).map((b) => (
                                <li key={b} className={s.brandPill}>
                                  {b}
                                </li>
                              ))}
                            </ul>
                          )}
                          {card.excerpt && <p className={s.excerpt}>{card.excerpt}</p>}
                          {card.sources.length > 0 && (
                            <div className={s.sourcesRow}>
                              {card.sources.slice(0, 2).map((src) => (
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

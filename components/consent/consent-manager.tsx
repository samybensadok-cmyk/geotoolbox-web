"use client"

/**
 * SG_CONSENT_V1 (2026-07-28) — consent banner + hard gate for GA4 and Clarity.
 *
 * Replaces the unconditional <ClarityAnalytics/> + <GoogleAnalytics/> mounts in
 * RootShell. Decision tree (all client-side, first effect):
 *
 *   sg_consent=granted            → mount trackers, no banner
 *   sg_consent=denied             → nothing, no banner
 *   no cookie + non-EEA country   → mount trackers, no banner (unchanged UX)
 *   no cookie + EEA/unknown       → banner shown, trackers HARD-GATED until
 *                                   Accept (CNIL-strict: no tag fires at all
 *                                   before consent — no cookieless pings)
 *
 * Country comes from the sg_cc cookie, populated once via /consent/geo (edge
 * header probe, 24h cache). Unknown fails CLOSED. Accept mounts the trackers
 * immediately (no reload); Refuse persists for 6 months. The footer's "Cookie
 * settings" button re-opens the banner via CONSENT_OPEN_EVENT.
 *
 * SEO note: only measurement scripts are gated — content, meta and structured
 * data render identically; the banner is position:fixed (zero CLS) and
 * Googlebot (US IPs) never triggers the EEA path.
 */

import { useCallback, useEffect, useState } from "react"
import { ClarityAnalytics } from "@/components/analytics/clarity"
import { GoogleAnalytics } from "@/components/analytics/google-analytics"
import {
  CONSENT_OPEN_EVENT,
  cacheCountry,
  getCachedCountry,
  getConsent,
  requiresConsent,
  setConsent,
} from "@/lib/consent"
/* SG_SIGNUP_PROVENANCE_V1 (2026-09-21): layer 1 of signup attribution rides this component
   because this is where "are analytics allowed?" is already decided. snapshotAttribution() is a
   pure read of document.referrer and runs FIRST, before consent resolves — otherwise an EEA
   visitor who accepts on their third page has already lost their entry referrer and would be
   recorded as "direct". persistAttribution() is the part that stores, and it is called only on
   the allowed branches. See geotoolbox-main/SIGNUP-PROVENANCE-2026-09-21.md. */
import {
  clearAttribution,
  persistAttribution,
  snapshotAttribution,
} from "@/lib/attribution"
import styles from "./consent-manager.module.css"

const COPY = {
  en: {
    text: "We use cookies for analytics (Google Analytics, Microsoft Clarity) to understand how the site is used. Strictly necessary cookies are always on.",
    short: "Cookies for analytics (Google Analytics, Microsoft Clarity)?",
    accept: "Accept",
    refuse: "Refuse",
    policy: "Privacy policy",
    policyShort: "Details",
    policyHref: "/privacy",
    dialogLabel: "Cookie consent",
  },
  fr: {
    text: "Nous utilisons des cookies de mesure d’audience (Google Analytics, Microsoft Clarity) pour comprendre l’usage du site. Les cookies strictement nécessaires sont toujours actifs.",
    short: "Cookies statistiques (Google Analytics, Microsoft Clarity) ?",
    accept: "Accepter",
    refuse: "Refuser",
    policy: "Politique de confidentialité",
    policyShort: "Détails",
    policyHref: "/fr/privacy",
    dialogLabel: "Consentement aux cookies",
  },
  es: {
    text: "Usamos cookies de analítica (Google Analytics, Microsoft Clarity) para entender cómo se usa el sitio. Las cookies estrictamente necesarias están siempre activas.",
    short: "¿Cookies de analítica (Google Analytics, Microsoft Clarity)?",
    accept: "Aceptar",
    refuse: "Rechazar",
    policy: "Política de privacidad",
    policyShort: "Detalles",
    policyHref: "/es/privacy",
    dialogLabel: "Consentimiento de cookies",
  },
  de: {
    text: "Wir verwenden Cookies für Statistik (Google Analytics, Microsoft Clarity), um zu verstehen, wie die Website genutzt wird. Technisch notwendige Cookies sind immer aktiv.",
    short: "Cookies für Statistik (Google Analytics, Microsoft Clarity)?",
    accept: "Akzeptieren",
    refuse: "Ablehnen",
    policy: "Datenschutzerklärung",
    policyShort: "Details",
    policyHref: "/de/privacy",
    dialogLabel: "Cookie-Einwilligung",
  },
} as const

export function ConsentManager({ locale = "en" }: { locale?: string }) {
  const [trackersOn, setTrackersOn] = useState(false)
  const [bannerOpen, setBannerOpen] = useState(false)
  const copy = COPY[locale as keyof typeof COPY] ?? COPY.en

  // Initial decision. Runs client-only; until it resolves, nothing loads —
  // fail-closed by construction.
  useEffect(() => {
    // Pure read, no storage — must happen before any early return below, on every entry.
    snapshotAttribution()

    const consent = getConsent()
    if (consent === "granted") { setTrackersOn(true); persistAttribution(); return }
    if (consent === "denied") return

    const decide = (country: string) => {
      if (requiresConsent(country)) setBannerOpen(true)
      else { setTrackersOn(true); persistAttribution() }
    }

    const cached = getCachedCountry()
    if (cached !== "") { decide(cached); return } // "unknown" sentinel is a valid cache hit (fails closed in decide)

    let cancelled = false
    fetch("/consent/geo", { credentials: "omit" })
      .then((r) => (r.ok ? r.json() : { c: "" }))
      .then((d: { c?: string }) => {
        if (cancelled) return // StrictMode replay: only the live effect writes + decides
        cacheCountry((d.c ?? "").toUpperCase())
        decide((d.c ?? "").toUpperCase())
      })
      .catch(() => { if (!cancelled) decide("") }) // network failure → fail closed (banner)
    return () => { cancelled = true }
  }, [])

  // Footer "Cookie settings" re-opens the banner (works after refuse OR accept).
  useEffect(() => {
    const open = () => setBannerOpen(true)
    window.addEventListener(CONSENT_OPEN_EVENT, open)
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, open)
  }, [])

  const accept = useCallback(() => {
    setConsent("granted")
    setBannerOpen(false)
    setTrackersOn(true)
    // Writes the snapshot taken at mount, not the current page — so a visitor who accepts deep
    // into the session is still attributed to the page and referrer they actually arrived on.
    persistAttribution()
  }, [])

  const refuse = useCallback(() => {
    setConsent("denied")
    setBannerOpen(false)
    // CNIL hygiene (Fable P3-5): best-effort expiry of tracker cookies already
    // set by a prior acceptance. GA sets _ga* with Domain=.<apex>, Clarity sets
    // _clck/_clsk host-only — expire under both scopes; unknown names are left
    // alone. Failures are non-fatal (the trackers themselves stay unloaded).
    try {
      const apex = "." + window.location.hostname.split(".").slice(-2).join(".")
      document.cookie.split(";").forEach((part) => {
        const name = part.split("=")[0].trim()
        if (/^(_ga|_gid|_gat|_clck|_clsk)/.test(name)) {
          document.cookie = `${name}=; path=/; max-age=0`
          document.cookie = `${name}=; path=/; domain=${apex}; max-age=0`
        }
      })
    } catch { /* non-fatal */ }
    clearAttribution() // SG_SIGNUP_PROVENANCE_V1: the attribution cookie is non-essential too.
    // If trackers were already mounted (settings reopened after accept), a
    // reload is the only clean way to unload them — scripts can't be un-run.
    if (trackersOn) window.location.reload()
  }, [trackersOn])

  return (
    <>
      {trackersOn && (
        <>
          <ClarityAnalytics />
          <GoogleAnalytics />
        </>
      )}
      {bannerOpen && (
        <div
          role="dialog"
          aria-live="polite"
          aria-label={copy.dialogLabel}
          className={styles.bar}
        >
          <div className={styles.inner}>
            <p className={styles.text}>
              {/* phones: one short sentence beside the buttons, so the notice does not lie over the page's main button */}
              <span className={styles.full}>{copy.text}</span>
              <span className={styles.short}>{copy.short}</span>{" "}
              <a href={copy.policyHref} className={styles.link} aria-label={`${copy.policyShort}: ${copy.policy}`}>
                <span className={styles.full}>{copy.policy}</span>
                <span className={styles.short}>{copy.policyShort}</span>
              </a>
            </p>
            {/* CNIL: refusing must be as easy as accepting — two equal buttons (one shared class). */}
            <div className={styles.actions}>
              <button
                type="button"
                onClick={refuse}
                className={styles.btn}
              >
                {copy.refuse}
              </button>
              <button
                type="button"
                onClick={accept}
                className={styles.btn}
              >
                {copy.accept}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

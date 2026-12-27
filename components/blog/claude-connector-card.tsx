"use client"

import { useEffect, useId, useRef, useState } from "react"
import { bridgeBeacon } from "@/components/tools/bridge-beacon"
import { cleanHost } from "@/components/tools/clean-host"
import { l10n, widgetLocale, type L10n, type WidgetLocale } from "@/components/tools/widget-i18n"
import { trackEvent } from "@/lib/analytics"
import s from "./claude-connector-card.module.css"

const CLAUDE_DIRECTORY_URL = "https://claude.ai/directory/geotoolbox"

// Only the 3 verified read-only free MCP tools — no account or report-creation tools.
export const CLAUDE_CONNECTOR_FREE_TOOLS = [
  "check_agent_readiness",
  "check_ai_crawler_access",
  "check_llms_txt",
] as const

type ConnectorCopy = {
  kicker: string
  name: string
  ask: string
  get: string
  domainLabel: string
  domainPlaceholder: string
  placeholderHost: string
  domainInvalidHint: string
  promptLabel: string
  promptBefore: string
  promptBetween12: string
  promptBetween23: string
  promptBeforeUrl: string
  promptAfterUrl: string
  primaryCta: string
  copyBtn: string
  copiedBtn: string
  copiedStatus: string
  copyFailedStatus: string
  footnote: string
}

const COPY: L10n<ConnectorCopy> = l10n({
  en: {
    kicker: "Claude connector",
    name: "GEO Toolbox for Claude",
    ask: "Already using Claude? Audit a public site right in your chat.",
    get: "Add the GEO Toolbox connector from the Claude Directory, then paste this prompt.",
    domainLabel: "Domain to audit (optional)",
    domainPlaceholder: "yourdomain.com",
    placeholderHost: "yourdomain.com",
    domainInvalidHint: "Enter a domain like yourdomain.com to personalize the prompt.",
    promptLabel: "Ready-to-paste Claude prompt",
    promptBefore: "Use GEO Toolbox to run ",
    promptBetween12: ", ",
    promptBetween23: ", and ",
    promptBeforeUrl: " on ",
    promptAfterUrl: ". Summarize what is blocking ChatGPT, Claude, and Perplexity and list the top 3 fixes.",
    primaryCta: "Add GEO Toolbox in Claude",
    copyBtn: "Copy audit prompt",
    copiedBtn: "Prompt copied",
    copiedStatus: "Audit prompt copied to clipboard.",
    copyFailedStatus: "Could not copy automatically. Select and copy the prompt above.",
    footnote: "These 3 technical checks are free and require no GEO Toolbox account. Tracking whether AI answers recommend your brand requires a GEO Toolbox account.",
  },
  fr: {
    kicker: "Connecteur Claude",
    name: "GEO Toolbox pour Claude",
    ask: "Vous utilisez déjà Claude ? Auditez un site public dans votre conversation.",
    get: "Ajoutez le connecteur GEO Toolbox depuis le répertoire Claude, puis collez ce prompt.",
    domainLabel: "Domaine à auditer (facultatif)",
    domainPlaceholder: "votre-site.fr",
    placeholderHost: "votre-site.fr",
    domainInvalidHint: "Indiquez un domaine comme votre-site.fr pour personnaliser le prompt.",
    promptLabel: "Prompt prêt à coller dans Claude",
    promptBefore: "Utilise GEO Toolbox pour exécuter ",
    promptBetween12: ", ",
    promptBetween23: " et ",
    promptBeforeUrl: " sur ",
    promptAfterUrl: ". Résume ce qui bloque ChatGPT, Claude et Perplexity, puis liste les 3 corrections prioritaires.",
    primaryCta: "Ajouter GEO Toolbox dans Claude",
    copyBtn: "Copier le prompt d'audit",
    copiedBtn: "Prompt copié",
    copiedStatus: "Prompt d'audit copié dans le presse-papiers.",
    copyFailedStatus: "Copie automatique impossible. Sélectionnez et copiez le prompt ci-dessus.",
    footnote: "Ces 3 contrôles techniques sont gratuits et ne nécessitent aucun compte GEO Toolbox. Le suivi des recommandations de votre marque dans les réponses IA nécessite un compte GEO Toolbox.",
  },
  es: {
    kicker: "Conector de Claude",
    name: "GEO Toolbox para Claude",
    ask: "¿Ya usas Claude? Audita un sitio público desde tu propio chat.",
    get: "Añade el conector de GEO Toolbox desde el directorio de Claude y pega este prompt.",
    domainLabel: "Dominio a auditar (opcional)",
    domainPlaceholder: "tu-dominio.com",
    placeholderHost: "tu-dominio.com",
    domainInvalidHint: "Escribe un dominio como tu-dominio.com para personalizar el prompt.",
    promptLabel: "Prompt listo para pegar en Claude",
    promptBefore: "Usa GEO Toolbox para ejecutar ",
    promptBetween12: ", ",
    promptBetween23: " y ",
    promptBeforeUrl: " en ",
    promptAfterUrl: ". Resume qué está bloqueando a ChatGPT, Claude y Perplexity y enumera las 3 correcciones prioritarias.",
    primaryCta: "Añadir GEO Toolbox en Claude",
    copyBtn: "Copiar prompt de auditoría",
    copiedBtn: "Prompt copiado",
    copiedStatus: "Prompt de auditoría copiado al portapapeles.",
    copyFailedStatus: "No se pudo copiar automáticamente. Selecciona y copia el prompt de arriba.",
    footnote: "Estas 3 comprobaciones técnicas son gratuitas y no requieren cuenta de GEO Toolbox. Medir si las respuestas de la IA recomiendan tu marca requiere una cuenta de GEO Toolbox.",
  },
  de: {
    kicker: "Claude-Connector",
    name: "GEO Toolbox für Claude",
    ask: "Du nutzt schon Claude? Prüfe eine öffentliche Website direkt im Chat.",
    get: "Füge den Connector von GEO Toolbox aus dem Claude-Verzeichnis hinzu und nutze diesen Prompt.",
    domainLabel: "Zu prüfende Domain (optional)",
    domainPlaceholder: "deine-domain.de",
    placeholderHost: "deine-domain.de",
    domainInvalidHint: "Gib eine Domain wie deine-domain.de ein, um den Prompt anzupassen.",
    promptLabel: "Prompt zum Einfügen in Claude",
    promptBefore: "Nutze GEO Toolbox und führe ",
    promptBetween12: ", ",
    promptBetween23: " und ",
    promptBeforeUrl: " für ",
    promptAfterUrl: " aus. Fasse zusammen, was den Zugriff von ChatGPT, Claude und Perplexity blockiert, und nenne die 3 wichtigsten Korrekturen.",
    primaryCta: "GEO Toolbox in Claude hinzufügen",
    copyBtn: "Audit-Prompt kopieren",
    copiedBtn: "Prompt kopiert",
    copiedStatus: "Audit-Prompt in die Zwischenablage kopiert.",
    copyFailedStatus: "Automatisches Kopieren fehlgeschlagen. Bitte den Prompt oben markieren und kopieren.",
    footnote: "Diese 3 technischen Checks sind kostenlos und erfordern kein Konto bei GEO Toolbox. Um zu verfolgen, ob KI-Antworten deine Marke empfehlen, brauchst du ein Konto bei GEO Toolbox.",
  },
})

export function buildClaudeAuditPrompt(locale: WidgetLocale, host?: string): string {
  const c = COPY[locale]
  const safeHost = cleanHost(host) || c.placeholderHost
  const [t1, t2, t3] = CLAUDE_CONNECTOR_FREE_TOOLS
  return `${c.promptBefore}${t1}${c.promptBetween12}${t2}${c.promptBetween23}${t3}${c.promptBeforeUrl}https://${safeHost}${c.promptAfterUrl}`
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through to legacy copy */
  }
  const prevFocus = typeof document !== "undefined" && document.activeElement instanceof HTMLElement ? document.activeElement : null
  let ta: HTMLTextAreaElement | null = null
  try {
    ta = document.createElement("textarea")
    ta.value = text
    ta.setAttribute("readonly", "")
    ta.style.position = "fixed"
    ta.style.opacity = "0"
    document.body.appendChild(ta)
    ta.focus()
    ta.select()
    ta.setSelectionRange(0, text.length)
    return document.execCommand("copy")
  } catch {
    return false
  } finally {
    if (ta && ta.parentNode) ta.parentNode.removeChild(ta)
    if (prevFocus && typeof prevFocus.focus === "function") {
      try { prevFocus.focus() } catch { /* ignore focus restore errors */ }
    }
  }
}

/**
 * Native light-slab Claude Directory connector card for Claude blog posts (2026-12-27).
 * Uses <p> labels (zero h1-h6) so the article's heading outline and TOC stay untouched.
 */
export function ClaudeConnectorCard({
  locale = "en",
  slug = "",
}: {
  locale?: string
  slug?: string
}) {
  const wl = widgetLocale(locale)
  const c = COPY[wl]
  const inputId = useId()
  const hintId = useId()
  const slabRef = useRef<HTMLElement>(null)
  const sentImp = useRef(false)
  const mountedRef = useRef(true)
  const resetTimer = useRef<number | null>(null)
  const [rawHost, setRawHost] = useState("")
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle")

  const parsedHost = cleanHost(rawHost)
  const showInvalidHint = rawHost.trim().length > 0 && !parsedHost
  const targetHost = parsedHost || c.placeholderHost
  const promptText = buildClaudeAuditPrompt(wl, parsedHost)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current)
    }
  }, [])

  useEffect(() => {
    const el = slabRef.current
    if (!el || sentImp.current || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver((entries) => {
      const visible = entries.some(
        (x) =>
          x.isIntersecting &&
          (x.intersectionRatio >= 0.5 || (x.rootBounds !== null && x.intersectionRect.height >= 0.5 * x.rootBounds.height))
      )
      if (visible && !sentImp.current) {
        sentImp.current = true
        bridgeBeacon("imp", "claude-connector", { locale: wl, slug })
        io.disconnect()
      }
    }, { threshold: [0.1, 0.5] })
    io.observe(el)
    return () => io.disconnect()
  }, [wl, slug])

  async function handleCopy() {
    const ok = await copyText(promptText)
    if (!mountedRef.current) return
    setCopyState(ok ? "copied" : "failed")
    if (ok) {
      bridgeBeacon("copy", "claude-connector", { locale: wl, slug })
    }
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current)
    if (ok) {
      resetTimer.current = window.setTimeout(() => {
        if (mountedRef.current) setCopyState("idle")
      }, 2600)
    }
  }

  const [t1, t2, t3] = CLAUDE_CONNECTOR_FREE_TOOLS

  return (
    <aside
      ref={slabRef}
      className={`not-prose ${s.slab}`}
      aria-label={`${c.kicker}: ${c.name}`}
      data-claude-connector="true"
    >
      <div className={s.bar}>
        <p className={s.kicker}>
          <span className={s.mark}>{c.kicker}</span>
          <strong className={s.name}>{c.name}</strong>
        </p>
        <p className={s.intro}>
          <span className={s.ask}>{c.ask}</span> {c.get}
        </p>
      </div>

      <div className={s.body}>
        <div className={s.field}>
          <label htmlFor={inputId} className={s.label}>
            {c.domainLabel}
          </label>
          <input
            id={inputId}
            type="text"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={showInvalidHint || undefined}
            aria-describedby={showInvalidHint ? hintId : undefined}
            value={rawHost}
            onChange={(e) => setRawHost(e.target.value)}
            placeholder={c.domainPlaceholder}
            className={s.input}
          />
          {showInvalidHint && (
            <p id={hintId} className={s.hint}>
              {c.domainInvalidHint}
            </p>
          )}
        </div>

        <div className={s.promptWrap}>
          <p className={s.label}>{c.promptLabel}</p>
          <p className={s.promptBox}>
            {c.promptBefore}
            <code className={s.toolCode}>{t1}</code>
            {c.promptBetween12}
            <code className={s.toolCode}>{t2}</code>
            {c.promptBetween23}
            <code className={s.toolCode}>{t3}</code>
            {c.promptBeforeUrl}
            <span className={s.domainHighlight}>https://{targetHost}</span>
            {c.promptAfterUrl}
          </p>
        </div>

        <div className={s.actions}>
          <a
            href={CLAUDE_DIRECTORY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={s.primaryCta}
            onClick={() => {
              bridgeBeacon("click", "claude-connector", { locale: wl, slug })
              trackEvent("blog_cta_click", {
                placement: "claude_connector_card",
                cta_target: "claude-connector",
                article: slug,
                locale: wl,
              })
            }}
          >
            <span>{c.primaryCta}</span>
            <span aria-hidden="true">→</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className={`${s.secondaryBtn} ${copyState === "copied" ? s.secondaryBtnCopied : ""}`}
          >
            <span>{copyState === "copied" ? c.copiedBtn : c.copyBtn}</span>
          </button>
        </div>

        {copyState === "failed" && (
          <p role="status" aria-live="polite" className={s.copyError}>
            {c.copyFailedStatus}
          </p>
        )}
        {copyState !== "failed" && (
          <p role="status" aria-live="polite" className={s.srOnly}>
            {copyState === "copied" ? c.copiedStatus : ""}
          </p>
        )}
      </div>

      <div className={s.foot}>
        <p className={s.note}>{c.footnote}</p>
      </div>
    </aside>
  )
}

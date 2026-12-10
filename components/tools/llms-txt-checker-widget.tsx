"use client"

import { useState } from "react"

import { trackEvent } from "@/lib/analytics"
import { useToolPlacement } from "@/components/tools/tool-placement"
import { TrialBridge } from "@/components/tools/trial-bridge"
import { CompactDetails } from "@/components/tools/compact-details"
import Link from "next/link"
import { ToolResultCapture } from "@/components/tools/tool-result-capture"
import tk from "./tools-dark.module.css"
import { ToolArrow } from "./tool-arrow"
import { l10n, NUMBER_LOCALE, useWidgetLocale, type L10n } from "./widget-i18n"

/**
 * Free llms.txt checker — the interactive widget. POSTs the user's URL to the
 * Replit endpoint (api/llms_txt_check.php, same-origin via the /api/* rewrite,
 * so no CORS — the bug that breaks client-side incumbents) and renders the
 * server's verdict: spec validity (binary), a 0-100 quality score, and an
 * honest "AI impact: not proven" line. Single-URL checks are free + unmetered.
 */

type Severity = "error" | "broken" | "warning" | "advisory"

interface Issue {
  id: string
  severity: Severity
  title: string
  detail: string
  line: number | null
  fix: string | null
}

interface LinkResult {
  url: string
  status: "ok" | "dead" | "unverified"
  http_code: number
  final_url: string
  note: string
}

interface CheckResult {
  success: boolean
  error?: string
  detail?: string
  input?: { url: string; origin: string; host: string }
  fetch?: {
    http_code: number
    content_type: string
    final_url: string
    redirects: number
    bytes: number
    last_modified: string
  }
  validity?: "valid" | "invalid" | "not_found"
  score?: number | null
  grade?: string
  ai_impact?: string
  buckets?: Record<string, { earned: number; max: number }>
  structure?: Record<string, number | boolean>
  issues?: Issue[]
  links?: {
    summary: { total: number; ok: number; dead: number; unverified: number }
    checked: number
    total_unique: number
    results: LinkResult[]
  }
  robots?: { present: boolean; checked: Record<string, { allowed: boolean; reason: string }> }
  companion?: { llms_full_txt: boolean }
}

const EXAMPLES = [
  { label: "stripe.com", url: "https://docs.stripe.com" },
  { label: "anthropic", url: "https://platform.claude.com" },
  { label: "cloudflare", url: "https://developers.cloudflare.com" },
]

const SEVERITY_META: Record<Severity, { dot: string; chip: string; text: string }> = {
  error: { dot: "bg-[color:var(--fail)]", chip: "bg-[color:var(--fail-bg)] text-[color:var(--fail)] border-[color:var(--fail-line)]", text: "text-[color:var(--fail)]" },
  broken: { dot: "bg-[color:var(--warn-strong)]", chip: "bg-[color:var(--warn-strong-bg)] text-[color:var(--warn-strong)] border-[color:var(--warn-strong-line)]", text: "text-[color:var(--warn-strong)]" },
  warning: { dot: "bg-[color:var(--warn)]", chip: "bg-[color:var(--warn-bg)] text-[color:var(--warn)] border-[color:var(--warn-line)]", text: "text-[color:var(--warn)]" },
  advisory: { dot: "bg-[color:var(--subtle)]", chip: "bg-[color:var(--surface-2)] text-[color:var(--muted)] border-[color:var(--line-strong)]", text: "text-[color:var(--muted)]" },
}

function gradeColor(grade?: string): string {
  switch (grade) {
    case "A": return "text-[color:var(--accent)]"
    case "B": return "text-[color:var(--accent)]"
    case "C": return "text-[color:var(--warn)]"
    case "D": return "text-[color:var(--warn-strong)]"
    case "invalid": return "text-[color:var(--fail)]"
    default: return "text-[color:var(--muted)]"
  }
}

type ErrorCode = "invalid_url" | "host_not_allowed" | "url_required" | "url_too_long" | "fetch_failed" | "rate_limited" | "internal_error"
type BucketKey = "core_validity" | "link_health" | "summary_sections" | "curation_size" | "companion_polish"

type CheckerCopy = {
  siteUrl: string
  placeholder: string
  checking: string
  checkBtn: string
  tryLabel: string
  introBefore: string
  introAfter: string
  loading: string
  errors: Record<ErrorCode, string>
  errFallback: string
  errTimeout: string
  severity: Record<Severity, string>
  buckets: Record<BucketKey, string>
  notFoundTitle: (host: string) => string
  nothingBefore: string
  nothingAfter: string
  generate: string
  reportFor: (host: string) => string
  specValidity: string
  invalid: string
  valid: string
  invalidHint: string
  validHint: string
  qualityScore: string
  cappedHint: string
  qualityHint: string
  aiImpact: string
  notProven: string
  aiImpactHint: string
  kb: (n: string) => string
  linksResolve: (ok: number, total: number, dead: number) => string
  companion: (present: boolean) => string
  rubric: string
  findings: (n: number) => string
  line: (n: number) => string
  copied: string
  copy: string
  clean: string
  linkedUrls: (ok: number | undefined, checked: number, totalUnique: number) => string
  linkOk: string
  linkDead: string
  allowed: string
  blocked: string
  funnelBefore: string
  funnelEm: string
  funnelAfter: string
  funnelPBefore: string
  funnelStrong: string
  funnelPAfter: string
  checkFull: string
  runScan: string
}

// Server-origin text (issue title/detail/fix, link notes, robots reasons) is rendered as received:
// the backend localizes it from the `lang` field sent with the check.
const COPY: L10n<CheckerCopy> = l10n({
  en: {
    siteUrl: "Site URL",
    placeholder: "yourdomain.com",
    checking: "Checking…",
    checkBtn: "Check llms.txt",
    tryLabel: "Try:",
    introBefore: "We fetch ",
    introAfter: " server-side, validate it against the spec, and check that every linked URL resolves. Free, no sign-up.",
    loading: "Fetching the file and resolving its links — this can take up to a minute for large files.",
    errors: {
      invalid_url: "That doesn't look like a valid URL. Try a domain like example.com.",
      host_not_allowed: "We can't reach that host (it may be internal, private, or unresolvable).",
      url_required: "Enter a URL to check.",
      url_too_long: "That URL is too long.",
      fetch_failed: "We couldn't reach that site. Check the domain and try again.",
      rate_limited: "You've run a lot of checks — give it a minute and try again.",
      internal_error: "Something went wrong on our end. Try again in a moment.",
    },
    errFallback: "Something went wrong. Try again.",
    errTimeout: "The check timed out or the network failed. Try again.",
    severity: { error: "Error", broken: "Broken", warning: "Warning", advisory: "Advisory" },
    buckets: {
      core_validity: "Core validity",
      link_health: "Link health",
      summary_sections: "Summary & sections",
      curation_size: "Curation & size",
      companion_polish: "Companion & polish",
    },
    notFoundTitle: (h) => `No llms.txt found on ${h}`,
    nothingBefore: "Nothing at ",
    nothingAfter: ". That's fine — it's optional, and most sites don't have one yet.",
    generate: "Generate an llms.txt ↓",
    reportFor: (h) => `Report for ${h}`,
    specValidity: "Spec validity",
    invalid: "Invalid",
    valid: "Valid",
    invalidHint: "Fix the errors below first",
    validHint: "Conforms to the llms.txt spec",
    qualityScore: "Quality score",
    cappedHint: "Capped — validity errors present",
    qualityHint: "Implementation quality",
    aiImpact: "AI impact",
    notProven: "Not proven",
    aiImpactHint: "No AI engine confirms it uses llms.txt",
    kb: (n) => `${n} KB`,
    linksResolve: (ok, total, dead) => `${ok}/${total} links resolve${dead > 0 ? `, ${dead} dead` : ""}`,
    companion: (p) => `llms-full.txt ${p ? "present" : "absent"}`,
    rubric: "How this score is calculated",
    findings: (n) => `${n} finding${n > 1 ? "s" : ""}`,
    line: (n) => `line ${n}`,
    copied: "Copied",
    copy: "Copy",
    clean: "Clean — no issues found. This is a well-formed llms.txt.",
    linkedUrls: (ok, checked, tu) => `Linked URLs — ${ok ?? ""}/${checked} resolve${tu > checked ? ` (first ${checked} of ${tu})` : ""}`,
    linkOk: "OK",
    linkDead: "DEAD",
    allowed: "allowed",
    blocked: "blocked",
    funnelBefore: "A valid llms.txt only means agents ",
    funnelEm: "can",
    funnelAfter: " read one optional file.",
    funnelPBefore: "It doesn't tell you whether AI crawlers can actually reach and render your ",
    funnelStrong: "whole site",
    funnelPAfter: " — or whether any AI engine cites you. Agent Readiness runs 28 checks, live-fetches your site as six AI crawlers and shows what an agent really sees.",
    checkFull: "Check full agent readiness",
    runScan: "Run a free Agent Readiness scan",
  },
  fr: {
    siteUrl: "URL du site",
    placeholder: "votredomaine.com",
    checking: "Vérification…",
    checkBtn: "Vérifier le llms.txt",
    tryLabel: "Essayez :",
    introBefore: "Nous récupérons ",
    introAfter: " côté serveur, le validons selon la spécification et vérifions que chaque URL liée répond. Gratuit, sans inscription.",
    loading: "Récupération du fichier et vérification de ses liens : comptez jusqu'à une minute pour les gros fichiers.",
    errors: {
      invalid_url: "Cette URL ne semble pas valide. Essayez un domaine comme example.com.",
      host_not_allowed: "Impossible de joindre cet hôte (il est peut-être interne, privé ou introuvable).",
      url_required: "Saisissez une URL à vérifier.",
      url_too_long: "Cette URL est trop longue.",
      fetch_failed: "Impossible de joindre ce site. Vérifiez le domaine et réessayez.",
      rate_limited: "Vous avez lancé beaucoup de vérifications : patientez une minute et réessayez.",
      internal_error: "Une erreur s'est produite de notre côté. Réessayez dans un instant.",
    },
    errFallback: "Une erreur s'est produite. Réessayez.",
    errTimeout: "La vérification a expiré ou la connexion a échoué. Réessayez.",
    severity: { error: "Erreur", broken: "Cassé", warning: "Avertissement", advisory: "Conseil" },
    buckets: {
      core_validity: "Validité de base",
      link_health: "État des liens",
      summary_sections: "Résumé et sections",
      curation_size: "Sélection et taille",
      companion_polish: "Fichier compagnon et finition",
    },
    notFoundTitle: (h) => `Aucun llms.txt trouvé sur ${h}`,
    nothingBefore: "Rien à l'adresse ",
    nothingAfter: ". Pas de souci : ce fichier est facultatif et la plupart des sites n'en ont pas encore.",
    generate: "Générer un llms.txt ↓",
    reportFor: (h) => `Rapport pour ${h}`,
    specValidity: "Conformité à la spec",
    invalid: "Invalide",
    valid: "Valide",
    invalidHint: "Corrigez d'abord les erreurs ci-dessous",
    validHint: "Conforme à la spécification llms.txt",
    qualityScore: "Score de qualité",
    cappedHint: "Plafonné : erreurs de validité présentes",
    qualityHint: "Qualité de l'implémentation",
    aiImpact: "Impact IA",
    notProven: "Non prouvé",
    aiImpactHint: "Aucun moteur IA ne confirme utiliser llms.txt",
    kb: (n) => `${n} ko`,
    linksResolve: (ok, total, dead) => `${ok}/${total} liens répondent${dead > 0 ? `, ${dead} ${dead > 1 ? "morts" : "mort"}` : ""}`,
    companion: (p) => `llms-full.txt ${p ? "présent" : "absent"}`,
    rubric: "Comment ce score est calculé",
    findings: (n) => `${n} constat${n > 1 ? "s" : ""}`,
    line: (n) => `ligne ${n}`,
    copied: "Copié",
    copy: "Copier",
    clean: "Rien à signaler : aucun problème détecté. Ce llms.txt est bien formé.",
    linkedUrls: (ok, checked, tu) => `URL liées — ${ok ?? ""}/${checked} répondent${tu > checked ? ` (les ${checked} premières sur ${tu})` : ""}`,
    linkOk: "OK",
    linkDead: "MORT",
    allowed: "autorisé",
    blocked: "bloqué",
    funnelBefore: "Un llms.txt valide signifie seulement que les agents ",
    funnelEm: "peuvent",
    funnelAfter: " lire un fichier facultatif.",
    funnelPBefore: "Il ne vous dit pas si les robots IA peuvent réellement atteindre et afficher ",
    funnelStrong: "l'ensemble de votre site",
    funnelPAfter: ", ni si un moteur IA vous cite. Agent Readiness exécute 28 contrôles, consulte votre site en direct en simulant six robots IA et montre ce qu'un agent voit vraiment.",
    checkFull: "Vérifier la préparation complète aux agents IA",
    runScan: "Lancer une analyse Agent Readiness gratuite",
  },
  es: {
    siteUrl: "URL del sitio",
    placeholder: "tudominio.com",
    checking: "Comprobando…",
    checkBtn: "Comprobar llms.txt",
    tryLabel: "Prueba:",
    introBefore: "Obtenemos ",
    introAfter: " desde nuestro servidor, lo validamos según la especificación y comprobamos que cada URL enlazada responde. Gratis, sin registro.",
    loading: "Obteniendo el archivo y comprobando sus enlaces: con archivos grandes puede tardar hasta un minuto.",
    errors: {
      invalid_url: "Eso no parece una URL válida. Prueba con un dominio como example.com.",
      host_not_allowed: "No podemos acceder a ese host (puede ser interno, privado o imposible de resolver).",
      url_required: "Escribe una URL para comprobarla.",
      url_too_long: "Esa URL es demasiado larga.",
      fetch_failed: "No pudimos acceder a ese sitio. Revisa el dominio y vuelve a intentarlo.",
      rate_limited: "Has hecho muchas comprobaciones: espera un minuto y vuelve a intentarlo.",
      internal_error: "Algo falló por nuestra parte. Vuelve a intentarlo en un momento.",
    },
    errFallback: "Algo falló. Vuelve a intentarlo.",
    errTimeout: "Se agotó el tiempo de la comprobación o falló la red. Vuelve a intentarlo.",
    severity: { error: "Error", broken: "Roto", warning: "Advertencia", advisory: "Recomendación" },
    buckets: {
      core_validity: "Validez básica",
      link_health: "Estado de los enlaces",
      summary_sections: "Resumen y secciones",
      curation_size: "Selección y tamaño",
      companion_polish: "Archivo complementario y acabado",
    },
    notFoundTitle: (h) => `No se encontró ningún llms.txt en ${h}`,
    nothingBefore: "No hay nada en ",
    nothingAfter: ". No pasa nada: es opcional y la mayoría de los sitios aún no tiene uno.",
    generate: "Generar un llms.txt ↓",
    reportFor: (h) => `Informe de ${h}`,
    specValidity: "Validez según la spec",
    invalid: "No válido",
    valid: "Válido",
    invalidHint: "Corrige primero los errores de abajo",
    validHint: "Cumple la especificación de llms.txt",
    qualityScore: "Puntuación de calidad",
    cappedHint: "Limitada: hay errores de validez",
    qualityHint: "Calidad de la implementación",
    aiImpact: "Impacto en la IA",
    notProven: "No demostrado",
    aiImpactHint: "Ningún motor de IA confirma que use llms.txt",
    kb: (n) => `${n} KB`,
    linksResolve: (ok, total, dead) => `${ok}/${total} enlaces responden${dead > 0 ? `, ${dead} ${dead > 1 ? "rotos" : "roto"}` : ""}`,
    companion: (p) => `llms-full.txt ${p ? "presente" : "ausente"}`,
    rubric: "Cómo se calcula esta puntuación",
    findings: (n) => `${n} ${n === 1 ? "hallazgo" : "hallazgos"}`,
    line: (n) => `línea ${n}`,
    copied: "Copiado",
    copy: "Copiar",
    clean: "Todo correcto: no se encontraron problemas. Este llms.txt está bien formado.",
    linkedUrls: (ok, checked, tu) => `URL enlazadas — ${ok ?? ""}/${checked} responden${tu > checked ? ` (las primeras ${checked} de ${tu})` : ""}`,
    linkOk: "OK",
    linkDead: "ROTO",
    allowed: "permitido",
    blocked: "bloqueado",
    funnelBefore: "Un llms.txt válido solo significa que los agentes ",
    funnelEm: "pueden",
    funnelAfter: " leer un archivo opcional.",
    funnelPBefore: "No te dice si los rastreadores de IA pueden acceder de verdad a ",
    funnelStrong: "todo tu sitio",
    funnelPAfter: " y renderizarlo, ni si algún motor de IA te cita. Agent Readiness ejecuta 28 comprobaciones, accede a tu sitio en tiempo real con los User-Agent de seis rastreadores de IA y muestra lo que un agente ve realmente.",
    checkFull: "Comprobar la preparación completa para agentes de IA",
    runScan: "Hacer un análisis gratuito de Agent Readiness",
  },
  de: {
    siteUrl: "Website-URL",
    placeholder: "deinedomain.de",
    checking: "Wird geprüft…",
    checkBtn: "llms.txt prüfen",
    tryLabel: "Beispiele:",
    introBefore: "Wir rufen ",
    introAfter: " serverseitig ab, validieren die Datei anhand der Spezifikation und prüfen, ob jede verlinkte URL erreichbar ist. Kostenlos, ohne Anmeldung.",
    loading: "Datei wird abgerufen und ihre Links werden geprüft. Bei großen Dateien kann das bis zu einer Minute dauern.",
    errors: {
      invalid_url: "Das sieht nicht nach einer gültigen URL aus. Versuch es mit einer Domain wie example.com.",
      host_not_allowed: "Wir können diesen Host nicht erreichen (er ist möglicherweise intern, privat oder nicht auflösbar).",
      url_required: "Gib eine URL zum Prüfen ein.",
      url_too_long: "Diese URL ist zu lang.",
      fetch_failed: "Wir konnten die Website nicht erreichen. Prüf die Domain und versuch es erneut.",
      rate_limited: "Du hast viele Checks ausgeführt. Warte eine Minute und versuch es dann erneut.",
      internal_error: "Bei uns ist etwas schiefgelaufen. Versuch es gleich noch einmal.",
    },
    errFallback: "Etwas ist schiefgelaufen. Versuch es erneut.",
    errTimeout: "Zeitüberschreitung oder Netzwerkfehler. Versuch es erneut.",
    severity: { error: "Fehler", broken: "Defekt", warning: "Warnung", advisory: "Hinweis" },
    buckets: {
      core_validity: "Basis-Validität",
      link_health: "Link-Zustand",
      summary_sections: "Zusammenfassung & Abschnitte",
      curation_size: "Auswahl & Umfang",
      companion_polish: "Begleitdatei & Feinschliff",
    },
    notFoundTitle: (h) => `Keine llms.txt auf ${h} gefunden`,
    nothingBefore: "Unter ",
    nothingAfter: " liegt nichts. Kein Problem: Die Datei ist optional und die meisten Websites haben noch keine.",
    generate: "llms.txt erstellen ↓",
    reportFor: (h) => `Bericht für ${h}`,
    specValidity: "Spec-Konformität",
    invalid: "Ungültig",
    valid: "Gültig",
    invalidHint: "Behebe zuerst die Fehler unten",
    validHint: "Entspricht der llms.txt-Spezifikation",
    qualityScore: "Qualitäts-Score",
    cappedHint: "Gedeckelt: Validitätsfehler vorhanden",
    qualityHint: "Umsetzungsqualität",
    aiImpact: "KI-Wirkung",
    notProven: "Nicht belegt",
    aiImpactHint: "Keine KI-Engine bestätigt, dass sie llms.txt nutzt",
    kb: (n) => `${n} KB`,
    linksResolve: (ok, total, dead) => `${ok}/${total} Links erreichbar${dead > 0 ? `, ${dead} defekt` : ""}`,
    companion: (p) => `llms-full.txt ${p ? "vorhanden" : "fehlt"}`,
    rubric: "So wird der Score berechnet",
    findings: (n) => `${n} ${n === 1 ? "Meldung" : "Meldungen"}`,
    line: (n) => `Zeile ${n}`,
    copied: "Kopiert",
    copy: "Kopieren",
    clean: "Alles sauber: keine Probleme gefunden. Diese llms.txt ist korrekt aufgebaut.",
    linkedUrls: (ok, checked, tu) => `Verlinkte URLs — ${ok ?? ""}/${checked} erreichbar${tu > checked ? ` (die ersten ${checked} von ${tu})` : ""}`,
    linkOk: "OK",
    linkDead: "DEFEKT",
    allowed: "zugelassen",
    blocked: "blockiert",
    funnelBefore: "Eine gültige llms.txt heißt nur, dass KI-Agenten eine optionale Datei lesen ",
    funnelEm: "können",
    funnelAfter: ".",
    funnelPBefore: "Sie verrät dir nicht, ob KI-Crawler ",
    funnelStrong: "deine gesamte Website",
    funnelPAfter: " tatsächlich erreichen und rendern können – oder ob dich eine KI-Engine zitiert. Agent Readiness führt 28 Checks aus, ruft deine Website live mit den User-Agents von sechs KI-Crawlern ab und zeigt, was ein Agent wirklich sieht.",
    checkFull: "Agent Readiness vollständig prüfen",
    runScan: "Kostenlosen Scan mit Agent Readiness starten",
  },
})

export function LlmsTxtCheckerWidget() {
  const toolPlacement = useToolPlacement()
  const locale = useWidgetLocale()
  const c = COPY[locale]
  const [url, setUrl] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<CheckResult | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  async function runCheck(target: string) {
    const value = target.trim()
    if (!value) { setErrorMsg(c.errors.url_required); return }
    setLoading(true)
    setErrorMsg(null)
    setResult(null)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 70000)
    try {
      const res = await fetch("/api/llms_txt_check.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: value, lang: locale }),
        signal: controller.signal,
      })
      const data: CheckResult = await res.json()
      if (!data.success) {
        setErrorMsg((c.errors as Record<string, string>)[data.error ?? "internal_error"] ?? c.errFallback)
      } else {
        // SG_GA4_EVENTS_V1: tracked, NOT a key event — free-tool usage is
        // engagement, not a conversion; counting it would swamp the ROI number.
        trackEvent("free_tool_used", { tool: "llms_txt_checker", ...toolPlacement })
        setResult(data)
      }
    } catch {
      setErrorMsg(c.errTimeout)
    } finally {
      clearTimeout(timer)
      setLoading(false)
    }
  }

  function copyFix(text: string, id: string) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(id)
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 1600)
    })
  }

  return (
    <div className="mx-auto max-w-3xl">
      {/* Input */}
      <form
        onSubmit={(e) => { e.preventDefault(); runCheck(url) }}
        className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-4 shadow-sm sm:p-5"
      >
        <label htmlFor="llms-url" className="sr-only">{c.siteUrl}</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="llms-url"
            type="text"
            inputMode="url"
            autoComplete="url"
            placeholder={c.placeholder}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={loading}
            className="min-w-0 flex-1 rounded-[4px] border border-[color:var(--line-strong)] bg-[color:var(--bg)] px-4 py-3 text-[15px] text-[color:var(--white)] outline-none transition-colors placeholder:text-[color:var(--subtle)] focus:border-[color:var(--accent)] focus:ring-2 focus:ring-[color:var(--focus-ring)] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[3px] bg-[color:var(--accent)] px-6 py-3 text-[15px] font-semibold text-[color:var(--accent-ink)] transition-all hover:bg-[color:var(--accent-hover)] active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
                </svg>
                {c.checking}
              </>
            ) : <>{c.checkBtn}<ToolArrow /></>}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-[color:var(--muted)]">{c.tryLabel}</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex.url}
              type="button"
              disabled={loading}
              onClick={() => { setUrl(ex.url); runCheck(ex.url) }}
              className={`rounded-[3px] border border-[color:var(--line-strong)] px-3 py-1 font-mono text-[12px] text-[color:var(--muted)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] disabled:opacity-50 ${tk.chip}`}
            >
              {ex.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-[color:var(--muted)]">
          {c.introBefore}<code className="rounded bg-[color:var(--surface-2)] px-1 py-0.5 text-[color:var(--muted)]">/llms.txt</code>{c.introAfter}
        </p>
      </form>

      {loading && (
        <p className="mt-4 text-center text-[13px] text-[color:var(--muted)]">
          {c.loading}
        </p>
      )}

      {errorMsg && !loading && (
        <div className="mt-4 rounded-[4px] border border-[color:var(--fail-line)] bg-[color:var(--fail-bg)] px-4 py-3 text-[14px] text-[color:var(--fail)]">
          {errorMsg}
        </div>
      )}

      {result && !loading && <ResultCard result={result} copyFix={copyFix} copied={copied} />}
      {result && !loading && (toolPlacement.placement === "article"
        ? result.validity ? <TrialBridge result={{ tool: "llms-txt-checker", host: result.input?.host ?? "", validity: result.validity }} /> : null
        : <ToolResultCapture slug="llms-txt-checker" what="llms.txt report" />)}
    </div>
  )
}

function ResultCard({
  result,
  copyFix,
  copied,
}: {
  result: CheckResult
  copyFix: (text: string, id: string) => void
  copied: string | null
}) {
  const locale = useWidgetLocale()
  const c = COPY[locale]
  // In an article there is no #generator section on the page: send the reader to the generator tool.
  const inArticle = useToolPlacement().placement === "article"
  const validity = result.validity
  const issues = result.issues ?? []
  const host = result.input?.host ?? ""

  // Not found — friendly, point to the generator.
  if (validity === "not_found") {
    return (
      <div className="mt-6 rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-[3px] bg-[color:var(--surface-2)] text-[color:var(--muted)]">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 9v4m0 4h.01M10.3 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.7 3.86a2 2 0 0 0-3.42 0z" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <div>
            <h3 className="text-lg font-bold tracking-tight text-[color:var(--white)]">{c.notFoundTitle(host)}</h3>
            <p className="text-[14px] text-[color:var(--muted)]">{c.nothingBefore}<code className="rounded bg-[color:var(--surface-2)] px-1 text-[color:var(--muted)]">{result.input?.url}</code>{c.nothingAfter}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href={inArticle ? "/tools/llms-txt-generator" : "#generator"} className="inline-flex items-center gap-2 rounded-[3px] bg-[color:var(--accent)] px-5 py-2.5 text-[14px] font-semibold text-[color:var(--accent-ink)] transition-colors hover:bg-[color:var(--accent-hover)]">
            {c.generate}
          </Link>
          <AgentReadinessLink subtle />
        </div>
      </div>
    )
  }

  const isInvalid = validity === "invalid"
  const score = result.score
  const links = result.links?.summary
  const order: Severity[] = ["error", "broken", "warning", "advisory"]
  const grouped = order
    .map((sev) => ({ sev, items: issues.filter((i) => i.severity === sev) }))
    .filter((g) => g.items.length > 0)

  return (
    <div className="mt-6 space-y-5">
      {/* Verdict header — three clearly separated signals */}
      <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-6 sm:p-7">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">
          {c.reportFor(host)}
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Spec validity */}
          <div className={`rounded-[4px] border p-4 ${isInvalid ? "border-[color:var(--fail-line)] bg-[color:var(--fail-bg)]" : "border-[color:var(--line-lime)] bg-[color:var(--pass-bg)]"}`}>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">{c.specValidity}</p>
            <p className={`mt-1 text-2xl font-bold tracking-tight ${isInvalid ? "text-[color:var(--fail)]" : "text-[color:var(--accent)]"}`}>
              {isInvalid ? c.invalid : c.valid}
            </p>
            <p className="mt-1 text-[12px] text-[color:var(--muted)]">{isInvalid ? c.invalidHint : c.validHint}</p>
          </div>
          {/* Quality score */}
          <div className="rounded-[4px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-4">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">{c.qualityScore}</p>
            <p className={`mt-1 text-2xl font-bold tracking-tight tabular-nums ${gradeColor(result.grade)}`}>
              {score == null ? "—" : `${score}`}<span className="text-base font-semibold text-[color:var(--muted)]">/100</span>
              {result.grade && result.grade !== "invalid" && <span className="ml-2 text-base">{result.grade}</span>}
            </p>
            <p className="mt-1 text-[12px] text-[color:var(--muted)]">{isInvalid ? c.cappedHint : c.qualityHint}</p>
          </div>
          {/* AI impact — the honest line */}
          <div className="rounded-[4px] border border-[color:var(--line-strong)] bg-[color:var(--surface-2)] p-4">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">{c.aiImpact}</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-[color:var(--muted)]">{c.notProven}</p>
            <p className="mt-1 text-[12px] text-[color:var(--muted)]">{c.aiImpactHint}</p>
          </div>
        </div>

        {/* fetch facts */}
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-[color:var(--muted)]">
          <span>HTTP {result.fetch?.http_code}</span>
          {result.fetch?.content_type && <span>· {result.fetch.content_type.split(";")[0]}</span>}
          {typeof result.fetch?.bytes === "number" && <span>· {c.kb((result.fetch.bytes / 1024).toLocaleString(NUMBER_LOCALE[locale], { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }))}</span>}
          {links && <span>· {c.linksResolve(links.ok, links.total, links.dead)}</span>}
          {result.companion && <span>· {c.companion(result.companion.llms_full_txt)}</span>}
        </div>
      </div>

      <CompactDetails tool="llms-txt-checker">
      {/* Score rubric (transparent) */}
      {result.buckets && score != null && (
        <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 sm:p-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">{c.rubric}</p>
          <div className="mt-3 space-y-2.5">
            {Object.entries(result.buckets).map(([key, b]) => {
              const pct = b.max > 0 ? Math.round((b.earned / b.max) * 100) : 0
              return (
                <div key={key} className="flex items-center gap-3">
                  <span className="w-40 shrink-0 text-[13px] text-[color:var(--muted)]">{(c.buckets as Record<string, string>)[key] ?? key}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[color:var(--surface-2)]">
                    <div className="h-full rounded-[3px] bg-[color:var(--accent)]" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-14 shrink-0 text-right font-mono text-[12px] tabular-nums text-[color:var(--muted)]">{b.earned}/{b.max}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Issues */}
      {grouped.length > 0 ? (
        <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 sm:p-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">
            {c.findings(issues.length)}
          </p>
          <ul className="mt-4 space-y-3">
            {grouped.flatMap((g) =>
              g.items.map((issue, idx) => {
                const meta = SEVERITY_META[issue.severity]
                return (
                  <li key={`${issue.id}-${idx}`} className="rounded-[4px] border border-[color:var(--line)] bg-[color:var(--surface-2)] p-4">
                    <div className="flex items-start gap-3">
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${meta.dot}`} aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-[3px] border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.chip}`}>{c.severity[issue.severity]}</span>
                          <span className="text-[15px] font-semibold text-[color:var(--white)]">{issue.title}</span>
                          {issue.line != null && <span className="font-mono text-[11px] text-[color:var(--muted)]">{c.line(issue.line)}</span>}
                        </div>
                        {issue.detail && <p className="mt-1 text-[13px] leading-relaxed text-[color:var(--muted)]">{issue.detail}</p>}
                        {issue.fix && (
                          <div className="mt-2 flex items-start gap-2">
                            <code className="min-w-0 flex-1 break-words rounded-[4px] bg-[color:var(--surface)] px-3 py-2 text-[12px] leading-relaxed text-[color:var(--text)] ring-1 ring-[color:var(--line-strong)]">{issue.fix}</code>
                            <button
                              type="button"
                              onClick={() => copyFix(issue.fix as string, `${issue.id}-${idx}`)}
                              className="shrink-0 rounded-[4px] border border-[color:var(--line-strong)] px-2.5 py-2 text-[11px] font-medium text-[color:var(--muted)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]"
                            >
                              {copied === `${issue.id}-${idx}` ? c.copied : c.copy}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                )
              }),
            )}
          </ul>
        </div>
      ) : (
        <div className="rounded-[8px] border border-[color:var(--line-lime)] bg-[color:var(--pass-bg)] p-5 text-[14px] text-[color:var(--accent)]">
          {c.clean}
        </div>
      )}

      {/* Link table */}
      {result.links && result.links.results.length > 0 && (
        <details className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 sm:p-6">
          <summary className="cursor-pointer font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">
            {c.linkedUrls(links?.ok, result.links.checked, result.links.total_unique)}
          </summary>
          <div className="mt-4 space-y-1.5">
            {result.links.results.map((l, i) => (
              <div key={i} className="flex items-center gap-3 text-[12px]">
                <span className={`w-16 shrink-0 font-mono font-semibold ${l.status === "ok" ? "text-[color:var(--accent)]" : l.status === "dead" ? "text-[color:var(--fail)]" : "text-[color:var(--muted)]"}`}>
                  {l.status === "ok" ? c.linkOk : l.status === "dead" ? c.linkDead : "—"}
                </span>
                <span className="min-w-0 flex-1 truncate text-[color:var(--muted)]" title={l.url}>{l.url}</span>
                {l.note && <span className="shrink-0 text-[color:var(--muted)]">{l.note}</span>}
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Robots */}
      {result.robots && Object.keys(result.robots.checked).length > 0 && (
        <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 text-[13px] text-[color:var(--muted)]">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">robots.txt</span>
          <span className="ml-3">
            {Object.entries(result.robots.checked).map(([ua, rc], i) => (
              <span key={ua}>
                {i > 0 && <span className="text-[color:var(--muted)]"> · </span>}
                {ua}: <span className={rc.allowed ? "text-[color:var(--accent)]" : "text-[color:var(--fail)]"}>{rc.allowed ? c.allowed : c.blocked}</span>
              </span>
            ))}
          </span>
        </div>
      )}

      </CompactDetails>

      {/* Funnel CTA → Agent Readiness */}
      <div className={`rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--code-bg)] p-6 sm:p-7 ${tk.bridgeIn}`}>
        <h3 className="text-lg font-bold tracking-tight text-white">
          {c.funnelBefore}<em className="not-italic text-[color:var(--accent)]">{c.funnelEm}</em>{c.funnelAfter}
        </h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--muted)]">
          {c.funnelPBefore}<strong className="text-white">{c.funnelStrong}</strong>{c.funnelPAfter}
        </p>
        <div className="mt-5">
          <AgentReadinessLink />
        </div>
      </div>
    </div>
  )
}

function AgentReadinessLink({ subtle = false }: { subtle?: boolean }) {
  const c = COPY[useWidgetLocale()]
  if (subtle) {
    return (
      <Link
        href="/features/agent-readiness?utm_source=llms-checker"
        className="inline-flex items-center gap-2 rounded-[3px] border border-[color:var(--line-strong)] px-5 py-2.5 text-[14px] font-medium text-[color:var(--text)] transition-colors hover:border-[color:var(--line-lime)] hover:text-[color:var(--white)]"
      >
        {c.checkFull}
      </Link>
    )
  }
  return (
    <Link
      href="/features/agent-readiness?utm_source=llms-checker"
      className="inline-flex items-center gap-2 rounded-[3px] bg-[color:var(--accent)] px-6 py-3 text-[15px] font-semibold text-[color:var(--accent-ink)] transition-colors hover:bg-[color:var(--accent-hover)]"
    >
      {c.runScan}
      <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 10h12m0 0-4-4m4 4-4 4" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </Link>
  )
}

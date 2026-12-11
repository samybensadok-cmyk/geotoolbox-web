"use client"

import { useState } from "react"
import Link from "next/link"
import { siteConfig } from "@/lib/config"
import { badgeColor, badgeSvg } from "@/lib/ai-readiness-badge"
import { ToolResultCapture } from "@/components/tools/tool-result-capture"
import { useToolPlacement } from "@/components/tools/tool-placement"
import { TrialBridge } from "@/components/tools/trial-bridge"
import { CompactDetails } from "@/components/tools/compact-details"
import { trackEvent } from "@/lib/analytics"
import { l10n, NUMBER_LOCALE, useWidgetLocale, type L10n } from "@/components/tools/widget-i18n"
import tk from "./tools-dark.module.css"
import { ToolArrow } from "./tool-arrow"

/**
 * Free AI-Readiness Score widget. POSTs to the hardened Replit endpoint
 * (api/ai_readiness.php, same-origin via the /api/* rewrite). Renders a composite
 * built from 5 SSRF-safe checks that are a fixed subset of the full paid
 * rubric — shown explicitly as a PARTIAL ("5 checks out of the full rubric"),
 * never the paid /100.
 */

type Status = "pass" | "warn" | "fail" | "na"

interface Check {
  id: string
  label: string
  category: string
  tier?: "core" | "emerging"
  status: Status
  points: number
  max_points: number
  evidence: string
  free: boolean
}

interface ReadinessResult {
  success: boolean
  error?: string
  detail?: string
  input?: { url: string; origin: string; host: string }
  composite?: { points_awarded: number; points_possible: number; pct: number; grade: string; basis?: string }
  emerging?: { points_awarded: number; points_possible: number; checks: number }
  coverage?: { free_checks: number; total_checks: number; free_points: number; total_points: number; core_checks?: number; emerging_checks?: number }
  checks?: Check[]
  robots?: { present: boolean; fetch_status: number }
  ai_impact?: string
  percentile?: { better_than_pct: number; sample_size: number }
}

const EXAMPLES = [
  { label: "stripe docs", url: "https://docs.stripe.com" },
  { label: "cloudflare", url: "https://developers.cloudflare.com" },
  { label: "nytimes.com", url: "https://www.nytimes.com" },
]

type ErrorCode =
  | "invalid_url" | "host_not_allowed" | "url_required" | "url_too_long" | "fetch_failed"
  | "rate_limited" | "daily_limit" | "target_throttled" | "internal_error"

/**
 * UI copy (2026-12-10). Values are strings or string-returning functions only (no JSX: l10n()
 * rewrites FR values). Server-origin text (check label/evidence) is NOT here: the endpoint gets
 * `lang` and returns it translated. Badge SVG text and the embed snippet stay English on purpose.
 */
type WhatItem = { b: string; t: string }
type ReadinessCopy = {
  errors: Record<ErrorCode, string>
  errGeneric: string
  errNetwork: string
  status: Record<Status, string>
  siteUrl: string
  placeholder: string
  scoring: string
  getScore: string
  tryLabel: string
  intro: string
  loadingNote: string
  readinessFor: (host: string) => string
  corePoints: (awarded: number, possible: number, grade: string) => string
  betterThan: string
  pct: (p: number) => string
  sitesScanned: (n: string) => string
  tieNote: string
  freeScoreLead: (free: number, total: number) => string
  freeScoreRest: (total: number) => string
  checksRun: (free: number, total: number) => string
  moreInFull: (n: number) => string
  coreTitle: string
  coreSub: string
  emergingTitle: string
  emergingSub: string
  bonusEarned: (awarded: number, possible: number) => string
  emergingNote: string
  whatTitle: string
  whatList: [WhatItem, WhatItem, WhatItem]
  shareTitle: string
  shareNote: string
  creatingLink: string
  createLink: string
  shareError: string
  copied: string
  copy: string
  open: string
  embedTitle: string
  embedNote: string
  badgeAlt: (host: string) => string
  funnelTitle: (free: number, total: number, rest: number) => string
  funnelBody: string
  funnelCta: string
}

const COPY: L10n<ReadinessCopy> = l10n<ReadinessCopy>({
  en: {
    errors: {
      invalid_url: "That doesn't look like a valid URL. Try a domain like example.com.",
      host_not_allowed: "We can't reach that host (it may be internal, private, or unresolvable).",
      url_required: "Enter a URL to check.",
      url_too_long: "That URL is too long.",
      fetch_failed: "We couldn't reach that site. Check the domain and try again.",
      rate_limited: "You've run a lot of checks this hour. Try again a bit later.",
      daily_limit: "The free checker has reached today's limit. Try again tomorrow.",
      target_throttled: "That domain has been checked a lot recently — try again shortly.",
      internal_error: "Something went wrong on our end. Try again in a moment.",
    },
    errGeneric: "Something went wrong. Try again.",
    errNetwork: "The check timed out or the network failed. Try again.",
    status: { pass: "Pass", warn: "Warn", fail: "Fix", na: "N/A" },
    siteUrl: "Site URL",
    placeholder: "yourdomain.com",
    scoring: "Scoring…",
    getScore: "Get my score",
    tryLabel: "Try:",
    intro: "We run 5 foundational checks server-side (robots, AI-crawler access, content signals, sitemap, markdown). Free, no sign-up.",
    loadingNote: "Fetching robots.txt + sitemap and scoring 5 checks…",
    readinessFor: (h) => `AI-Readiness for ${h}`,
    corePoints: (a, p, g) => `${a} of ${p} core points · grade ${g}`,
    betterThan: "",
    pct: (p) => `${p}%`,
    sitesScanned: (n) => ` of ${n} scanned sites scored lower.`,
    tieNote: " Sites tied at 100% are not counted as lower.",
    freeScoreLead: (f, t) => `Free score · ${f} of ${t} checks.`,
    freeScoreRest: (t) => `This covers the foundations. The full Agent Readiness scan runs all ${t}.`,
    checksRun: (f, t) => `${f} of ${t} readiness checks run`,
    moreInFull: (n) => `${n} more in the full scan`,
    coreTitle: "Core checks ",
    coreSub: "· your score",
    emergingTitle: "Emerging signals ",
    emergingSub: "· bonus, not in your score",
    bonusEarned: (a, p) => `${a} of ${p} bonus earned`,
    emergingNote: "Almost no site implements these yet, so they don't count against your score — but adopting them is cheap future-proofing as more AI clients start to use them.",
    whatTitle: "What this score is — and isn't",
    whatList: [
      { b: "These are infrastructure signals", t: "— whether AI agents can reach, crawl, and parse your site. They're table stakes, not a guarantee of citations." },
      { b: "It's a partial.", t: "5 checks out of the full rubric. A high free score doesn't mean the remaining checks (rendering, structured data, MCP, commerce, visual) pass." },
      { b: "No score buys visibility.", t: "Getting cited depends on your content and authority. This fixes the plumbing so you're not invisible by accident." },
    ],
    shareTitle: "Share this result",
    shareNote: "Creates a public report page anyone can open. It re-checks live on save, so the score it shows is always real — not a number you can edit.",
    creatingLink: "Creating link…",
    createLink: "Create a share link",
    shareError: "Couldn't create the link. Try again in a moment.",
    copied: "Copied",
    copy: "Copy",
    open: "Open",
    embedTitle: "Embed your score",
    embedNote: "It re-checks live, so it always reflects your current score.",
    badgeAlt: (h) => `AI-Readiness score for ${h}`,
    funnelTitle: (f, t, r) => `You've scored ${f} of ${t} checks. See the other ${r}.`,
    funnelBody: "The full Agent Readiness scan live-fetches your site as six AI crawlers, checks robots.txt for 34, and adds rendering, structured-data, MCP, commerce and visual checks — the parts a robots.txt can't tell you.",
    funnelCta: "Run the full Agent Readiness scan",
  },
  fr: {
    errors: {
      invalid_url: "Cette URL ne semble pas valide. Essayez un domaine comme example.com.",
      host_not_allowed: "Impossible de joindre cet hôte (il est peut-être interne, privé ou introuvable).",
      url_required: "Saisissez une URL à vérifier.",
      url_too_long: "Cette URL est trop longue.",
      fetch_failed: "Impossible de joindre ce site. Vérifiez le domaine et réessayez.",
      rate_limited: "Vous avez lancé beaucoup de contrôles en une heure. Réessayez un peu plus tard.",
      daily_limit: "Le vérificateur gratuit a atteint sa limite du jour. Réessayez demain.",
      target_throttled: "Ce domaine a été vérifié très souvent ces derniers temps. Réessayez dans un instant.",
      internal_error: "Un problème est survenu de notre côté. Réessayez dans un instant.",
    },
    errGeneric: "Un problème est survenu. Réessayez.",
    errNetwork: "Le contrôle a expiré ou la connexion a échoué. Réessayez.",
    status: { pass: "OK", warn: "À revoir", fail: "À corriger", na: "N/A" },
    siteUrl: "URL du site",
    placeholder: "votredomaine.fr",
    scoring: "Calcul du score…",
    getScore: "Obtenir mon score",
    tryLabel: "Essayez :",
    intro: "Nous lançons 5 contrôles de base côté serveur (robots, accès des robots IA, signaux de contenu, sitemap, Markdown). Gratuit, sans inscription.",
    loadingNote: "Récupération du robots.txt et du sitemap, calcul des 5 contrôles…",
    readinessFor: (h) => `AI-Readiness de ${h}`,
    corePoints: (a, p, g) => `${a} ${a > 1 ? "points essentiels" : "point essentiel"} sur ${p} · note ${g}`,
    betterThan: "",
    pct: (p) => `${p} %`,
    sitesScanned: (n) => ` des ${n} sites analysés ont un score plus bas.`,
    tieNote: " Les sites à égalité à 100 % ne comptent pas comme plus bas.",
    freeScoreLead: (f, t) => `Score gratuit · ${f} contrôles sur ${t}.`,
    freeScoreRest: (t) => `Il couvre les fondamentaux. L'analyse complète Agent Readiness lance les ${t}.`,
    checksRun: (f, t) => `${f} contrôles sur ${t} effectués`,
    moreInFull: (n) => `${n} de plus dans l'analyse complète`,
    coreTitle: "Contrôles essentiels ",
    coreSub: "· votre score",
    emergingTitle: "Signaux émergents ",
    emergingSub: "· bonus, hors score",
    bonusEarned: (a, p) => `${a} ${a > 1 ? "points" : "point"} bonus sur ${p}`,
    emergingNote: "Presque aucun site ne les applique encore, ils ne pénalisent donc pas votre score. Les adopter reste une façon peu coûteuse d'anticiper, à mesure que davantage de clients IA les utilisent.",
    whatTitle: "Ce que ce score est, et ce qu'il n'est pas",
    whatList: [
      { b: "Ce sont des signaux d'infrastructure", t: "— ils indiquent si les agents IA peuvent atteindre, explorer et analyser votre site. C'est le strict minimum, pas une garantie d'être cité." },
      { b: "C'est un score partiel.", t: "5 contrôles sur l'ensemble de la grille. Un bon score gratuit ne signifie pas que les autres contrôles (rendu, données structurées, MCP, commerce, visuel) sont réussis." },
      { b: "Aucun score n'achète la visibilité.", t: "Être cité dépend de votre contenu et de votre autorité. Corriger ces points règle les bases techniques pour que vous ne restiez pas invisible par accident." },
    ],
    shareTitle: "Partager ce résultat",
    shareNote: "Crée une page de rapport publique que tout le monde peut ouvrir. Le site est revérifié en direct à l'enregistrement : le score affiché est donc toujours réel, pas un chiffre modifiable.",
    creatingLink: "Création du lien…",
    createLink: "Créer un lien de partage",
    shareError: "Impossible de créer le lien. Réessayez dans un instant.",
    copied: "Copié",
    copy: "Copier",
    open: "Ouvrir",
    embedTitle: "Intégrer votre score",
    embedNote: "Le badge revérifie en direct : il reflète toujours votre score actuel.",
    badgeAlt: (h) => `Score AI-Readiness de ${h}`,
    funnelTitle: (f, t, r) => `Votre score couvre ${f} contrôles sur ${t}. Découvrez les ${r} autres.`,
    funnelBody: "L'analyse complète Agent Readiness récupère votre site en direct en simulant six robots IA, vérifie le robots.txt pour 34 d'entre eux et ajoute des contrôles de rendu, de données structurées, de MCP, de commerce et de visuel : ce qu'un robots.txt ne peut pas vous dire.",
    funnelCta: "Lancer l'analyse complète Agent Readiness",
  },
  es: {
    errors: {
      invalid_url: "Esa URL no parece válida. Prueba con un dominio como example.com.",
      host_not_allowed: "No podemos acceder a ese host (puede ser interno, privado o imposible de resolver).",
      url_required: "Introduce una URL para comprobarla.",
      url_too_long: "Esa URL es demasiado larga.",
      fetch_failed: "No hemos podido acceder a ese sitio. Revisa el dominio e inténtalo de nuevo.",
      rate_limited: "Has hecho muchas comprobaciones en la última hora. Inténtalo de nuevo un poco más tarde.",
      daily_limit: "La herramienta gratuita ha alcanzado el límite de hoy. Inténtalo de nuevo mañana.",
      target_throttled: "Ese dominio se comprobó muchas veces hace poco. Inténtalo de nuevo en breve.",
      internal_error: "Algo ha fallado por nuestra parte. Inténtalo de nuevo en un momento.",
    },
    errGeneric: "Algo ha fallado. Inténtalo de nuevo.",
    errNetwork: "La comprobación tardó demasiado o falló la conexión. Inténtalo de nuevo.",
    status: { pass: "Correcto", warn: "Revisar", fail: "Corregir", na: "N/A" },
    siteUrl: "URL del sitio",
    placeholder: "tudominio.com",
    scoring: "Calculando…",
    getScore: "Ver mi puntuación",
    tryLabel: "Prueba:",
    intro: "Ejecutamos 5 comprobaciones básicas en el servidor (robots, acceso de rastreadores de IA, señales de contenido, sitemap, Markdown). Gratis y sin registro.",
    loadingNote: "Leyendo robots.txt y el sitemap, puntuando 5 comprobaciones…",
    readinessFor: (h) => `AI-Readiness de ${h}`,
    corePoints: (a, p, g) => `${a} de ${p} puntos principales · nota ${g}`,
    betterThan: "El ",
    pct: (p) => `${p} %`,
    sitesScanned: (n) => ` de los ${n} sitios analizados obtuvo una puntuación más baja.`,
    tieNote: " Los sitios empatados al 100 % no cuentan como más bajos.",
    freeScoreLead: (f, t) => `Puntuación gratuita · ${f} de ${t} comprobaciones.`,
    freeScoreRest: (t) => `Esta puntuación cubre lo básico. El análisis completo de Agent Readiness ejecuta las ${t}.`,
    checksRun: (f, t) => `${f} de ${t} comprobaciones realizadas`,
    moreInFull: (n) => `${n} más en el análisis completo`,
    coreTitle: "Comprobaciones principales ",
    coreSub: "· tu puntuación",
    emergingTitle: "Señales emergentes ",
    emergingSub: "· extra, no cuentan en tu puntuación",
    bonusEarned: (a, p) => `${a} de ${p} puntos extra obtenidos`,
    emergingNote: "Casi ningún sitio las aplica todavía, así que no restan en tu puntuación. Pero adoptarlas es una forma barata de prepararte para el futuro, a medida que más clientes de IA empiecen a usarlas.",
    whatTitle: "Qué es esta puntuación y qué no es",
    whatList: [
      { b: "Son señales de infraestructura", t: "— indican si los agentes de IA pueden acceder a tu sitio, rastrearlo y analizarlo. Son lo mínimo imprescindible, no una garantía de citas." },
      { b: "Es parcial.", t: "5 comprobaciones del total. Una puntuación gratuita alta no significa que las demás comprobaciones (renderizado, datos estructurados, MCP, comercio, elementos visuales) se superen." },
      { b: "Ninguna puntuación compra visibilidad.", t: "Que te citen depende de tu contenido y tu autoridad. Esto arregla la base técnica para que no seas invisible por accidente." },
    ],
    shareTitle: "Compartir este resultado",
    shareNote: "Esto crea una página de informe pública que cualquiera puede abrir. Se vuelve a comprobar en vivo al guardar, así que la puntuación que muestra siempre es real, no un número que puedas editar.",
    creatingLink: "Creando enlace…",
    createLink: "Crear un enlace para compartir",
    shareError: "No se pudo crear el enlace. Inténtalo de nuevo en un momento.",
    copied: "Copiado",
    copy: "Copiar",
    open: "Abrir",
    embedTitle: "Inserta tu puntuación",
    embedNote: "Se vuelve a comprobar en vivo, así que siempre refleja tu puntuación actual.",
    badgeAlt: (h) => `Puntuación AI-Readiness de ${h}`,
    funnelTitle: (f, t, r) => `Tu puntuación cubre ${f} de ${t} comprobaciones. Descubre las otras ${r}.`,
    funnelBody: "El análisis completo de Agent Readiness carga tu sitio en vivo como seis rastreadores de IA, revisa el robots.txt para 34 y añade comprobaciones de renderizado, datos estructurados, MCP, comercio y elementos visuales: lo que un robots.txt no puede decirte.",
    funnelCta: "Ejecutar el análisis completo de Agent Readiness",
  },
  de: {
    errors: {
      invalid_url: "Das sieht nicht nach einer gültigen URL aus. Versuch es mit einer Domain wie example.com.",
      host_not_allowed: "Wir erreichen diesen Host nicht (er ist eventuell intern, privat oder nicht auflösbar).",
      url_required: "Gib eine URL zum Prüfen ein.",
      url_too_long: "Diese URL ist zu lang.",
      fetch_failed: "Wir konnten die Website nicht erreichen. Prüf die Domain und versuch es noch einmal.",
      rate_limited: "Du hast in dieser Stunde viele Checks ausgeführt. Versuch es etwas später noch einmal.",
      daily_limit: "Der kostenlose Checker hat sein Tageslimit erreicht. Versuch es morgen noch einmal.",
      target_throttled: "Diese Domain wurde zuletzt sehr oft geprüft. Versuch es gleich noch einmal.",
      internal_error: "Bei uns ist etwas schiefgelaufen. Versuch es gleich noch einmal.",
    },
    errGeneric: "Etwas ist schiefgelaufen. Versuch es noch einmal.",
    errNetwork: "Zeitüberschreitung oder Netzwerkfehler. Versuch es noch einmal.",
    status: { pass: "OK", warn: "Prüfen", fail: "Beheben", na: "N/A" },
    siteUrl: "Website-URL",
    placeholder: "deinedomain.de",
    scoring: "Wird bewertet…",
    getScore: "Score abrufen",
    tryLabel: "Beispiele:",
    intro: "Wir führen 5 grundlegende Checks serverseitig aus (robots, KI-Crawler-Zugriff, Content-Signale, Sitemap, Markdown). Kostenlos, ohne Anmeldung.",
    loadingNote: "robots.txt und Sitemap werden abgerufen, 5 Checks werden bewertet…",
    readinessFor: (h) => `AI-Readiness von ${h}`,
    corePoints: (a, p, g) => `${a} von ${p} Kernpunkten · Note ${g}`,
    betterThan: "",
    pct: (p) => `${p} %`,
    sitesScanned: (n) => ` von ${n} gescannten Websites erzielten einen niedrigeren Score.`,
    tieNote: " Websites, die ebenfalls 100 % erreichen, zählen nicht als niedriger.",
    freeScoreLead: (f, t) => `Kostenloser Score · ${f} von ${t} Checks.`,
    freeScoreRest: (t) => `Er deckt die Grundlagen ab. Der vollständige Agent-Readiness-Scan führt alle ${t} aus.`,
    checksRun: (f, t) => `${f} von ${t} Checks ausgeführt`,
    moreInFull: (n) => `${n} weitere im vollständigen Scan`,
    coreTitle: "Kern-Checks ",
    coreSub: "· dein Score",
    emergingTitle: "Neue Signale ",
    emergingSub: "· Bonus, nicht im Score",
    bonusEarned: (a, p) => `${a} von ${p} Bonuspunkten erreicht`,
    emergingNote: "Kaum eine Website setzt sie bisher um, deshalb wirken sie sich nicht negativ auf deinen Score aus. Sie jetzt einzuführen ist aber eine günstige Absicherung für die Zukunft, wenn mehr KI-Clients sie nutzen.",
    whatTitle: "Was dieser Score ist – und was nicht",
    whatList: [
      { b: "Das sind Infrastruktur-Signale", t: "– sie zeigen, ob KI-Agenten deine Website erreichen, crawlen und auslesen können. Sie sind Grundvoraussetzung, aber keine Garantie für Zitierungen." },
      { b: "Es ist ein Teilergebnis.", t: "5 Checks aus dem vollständigen Kriterienkatalog. Ein hoher kostenloser Score heißt nicht, dass die übrigen Checks (Rendering, strukturierte Daten, MCP, Commerce, Visuelles) bestanden sind." },
      { b: "Kein Score kauft Sichtbarkeit.", t: "Ob du zitiert wirst, hängt von deinen Inhalten und deiner Autorität ab. Das hier repariert die Technik, damit du nicht versehentlich unsichtbar bist." },
    ],
    shareTitle: "Ergebnis teilen",
    shareNote: "Erstellt eine öffentliche Berichtsseite, die jeder öffnen kann. Beim Speichern wird live neu geprüft, der angezeigte Score ist also immer echt – keine Zahl, die man bearbeiten kann.",
    creatingLink: "Link wird erstellt…",
    createLink: "Freigabelink erstellen",
    shareError: "Link konnte nicht erstellt werden. Versuch es gleich noch einmal.",
    copied: "Kopiert",
    copy: "Kopieren",
    open: "Öffnen",
    embedTitle: "Score einbetten",
    embedNote: "Das Badge prüft live neu und zeigt so immer deinen aktuellen Score.",
    badgeAlt: (h) => `AI-Readiness-Score von ${h}`,
    funnelTitle: (f, t, r) => `Dein Score basiert auf ${f} von ${t} Checks. Sieh dir die übrigen ${r} an.`,
    funnelBody: "Der vollständige Agent-Readiness-Scan ruft deine Website live mit den User-Agents von sechs KI-Crawlern ab, prüft die robots.txt für 34 und ergänzt Checks für Rendering, strukturierte Daten, MCP, Commerce und Visuelles – das, was eine robots.txt dir nicht sagen kann.",
    funnelCta: "Vollständigen Agent-Readiness-Scan starten",
  },
})

const STATUS_META: Record<Status, { dot: string; chip: string }> = {
  pass: { dot: "bg-[color:var(--accent)]", chip: "bg-[color:var(--pass-bg)] text-[color:var(--accent)] border-[color:var(--line-lime)]" },
  warn: { dot: "bg-[color:var(--warn)]", chip: "bg-[color:var(--warn-bg)] text-[color:var(--warn)] border-[color:var(--warn-line)]" },
  fail: { dot: "bg-[color:var(--fail)]", chip: "bg-[color:var(--fail-bg)] text-[color:var(--fail)] border-[color:var(--fail-line)]" },
  na: { dot: "bg-[color:var(--subtle)]", chip: "bg-[color:var(--surface-2)] text-[color:var(--muted)] border-[color:var(--line-strong)]" },
}

function gradeColor(grade?: string): string {
  switch (grade) {
    case "A": return "text-[color:var(--accent)]"
    case "B": return "text-[color:var(--accent)]"
    case "C": return "text-[color:var(--warn)]"
    case "D": return "text-[color:var(--warn-strong)]"
    default: return "text-[color:var(--fail)]"
  }
}

function CheckLi({ ck }: { ck: Check }) {
  const meta = STATUS_META[ck.status]
  const t = COPY[useWidgetLocale()]
  return (
    <li className="rounded-[4px] border border-[color:var(--line)] bg-[color:var(--surface-2)] p-4">
      <div className="flex items-start gap-3">
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${meta.dot}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-[3px] border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.chip}`}>{t.status[ck.status]}</span>
            <span className="text-[15px] font-semibold text-[color:var(--white)]">{ck.label}</span>
            <span className="font-mono text-[11px] tabular-nums text-[color:var(--muted)]">{ck.points}/{ck.max_points}</span>
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-[color:var(--muted)]">{ck.evidence}</p>
        </div>
      </div>
    </li>
  )
}

export function AiReadinessWidget() {
  const [url, setUrl] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ReadinessResult | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const toolPlacement = useToolPlacement()
  const wl = useWidgetLocale()
  const t = COPY[wl]

  async function runCheck(target: string) {
    const value = target.trim()
    if (!value) { setErrorMsg(t.errors.url_required); return }
    setLoading(true); setErrorMsg(null); setResult(null)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 45000)
    try {
      const res = await fetch("/api/ai_readiness.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: value, lang: wl }),
        signal: controller.signal,
      })
      const data: ReadinessResult = await res.json()
      if (!data.success) setErrorMsg((t.errors as Partial<Record<string, string>>)[data.error ?? "internal_error"] ?? t.errGeneric)
      else { setResult(data); trackEvent("free_tool_used", { tool: "ai_readiness", ...toolPlacement }) }
    } catch {
      setErrorMsg(t.errNetwork)
    } finally {
      clearTimeout(timer); setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={(e) => { e.preventDefault(); runCheck(url) }}
        className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-4 shadow-sm sm:p-5"
      >
        <label htmlFor="air-url" className="sr-only">{t.siteUrl}</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="air-url"
            type="text"
            inputMode="url"
            autoComplete="url"
            placeholder={t.placeholder}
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
                {t.scoring}
              </>
            ) : <>{t.getScore}<ToolArrow /></>}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-[color:var(--muted)]">{t.tryLabel}</span>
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
          {t.intro}
        </p>
      </form>

      {loading && <p className="mt-4 text-center text-[13px] text-[color:var(--muted)]">{t.loadingNote}</p>}

      {errorMsg && !loading && (
        <div className="mt-4 rounded-[4px] border border-[color:var(--fail-line)] bg-[color:var(--fail-bg)] px-4 py-3 text-[14px] text-[color:var(--fail)]">{errorMsg}</div>
      )}

      {result && !loading && <ResultCard result={result} copied={copied} setCopied={setCopied} />}
      {result && !loading && (toolPlacement.placement === "article"
        ? result.composite ? <TrialBridge result={{ tool: "ai-readiness", host: result.input?.host ?? "", pct: result.composite.pct }} /> : null
        : <ToolResultCapture slug="ai-readiness" what="readiness score" />)}
    </div>
  )
}

function ResultCard({ result, copied, setCopied }: { result: ReadinessResult; copied: boolean; setCopied: (b: boolean) => void }) {
  const host = result.input?.host ?? ""
  const c = result.composite
  const cov = result.coverage
  const checks = result.checks ?? []
  const wl = useWidgetLocale()
  const t = COPY[wl]
  if (!c || !cov) return null
  const coreChecks = checks.filter((ck) => (ck.tier ?? "core") !== "emerging")
  const emergingChecks = checks.filter((ck) => (ck.tier ?? "core") === "emerging")
  const em = result.emerging

  const badgeUrl = `${siteConfig.url}/tools/ai-readiness/badge?host=${encodeURIComponent(host)}`
  const badgeHref = `${siteConfig.url}/tools/ai-readiness?utm_source=badge&host=${encodeURIComponent(host)}`
  // Preview is drawn from the score in hand. Pointing it at badgeUrl re-ran the whole scan
  // server-side on every result (2026-09-22 double-scan bug); the embed snippet keeps badgeUrl.
  const badgePreview = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(badgeSvg("AI-Readiness", `${c.pct}%`, badgeColor(c.pct)))}`
  const badgeSnippet = `<a href="${badgeHref}"><img src="${badgeUrl}" alt="AI-Readiness score for ${host} — by GEO Toolbox" height="20"></a>`

  function copy() {
    navigator.clipboard?.writeText(badgeSnippet).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600) })
  }

  return (
    <div className="mt-6 space-y-5">
      {/* Verdict header */}
      <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-6 sm:p-7">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">{t.readinessFor(host)}</p>
        <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-end gap-4">
            <div>
              <p className={`text-5xl font-bold tracking-tight tabular-nums ${gradeColor(c.grade)}`}>
                {c.pct}<span className="text-2xl text-[color:var(--muted)]">%</span>
              </p>
              <p className="mt-1 text-[13px] text-[color:var(--muted)]">{t.corePoints(c.points_awarded, c.points_possible, c.grade)}</p>
              {result.percentile && (
                <p className="mt-1 text-[12px] text-[color:var(--muted)]">
                  {t.betterThan}<span className="font-semibold text-[color:var(--text)]">{t.pct(result.percentile.better_than_pct)}</span>{t.sitesScanned((wl === "en" ? result.percentile.sample_size.toLocaleString() : result.percentile.sample_size.toLocaleString(NUMBER_LOCALE[wl])))}{c.pct === 100 && t.tieNote}
                </p>
              )}
            </div>
          </div>
          {/* Honest partial framing */}
          <div className="rounded-[4px] border border-[color:var(--line-lime)] bg-[color:var(--pass-bg)] px-4 py-3 text-[13px] text-[color:var(--accent)] sm:max-w-[16rem]">
            <span className="font-semibold">{t.freeScoreLead(cov.free_checks, cov.total_checks)}</span>{" "}
            {t.freeScoreRest(cov.total_checks)}
          </div>
        </div>

        {/* Coverage bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-[12px] text-[color:var(--muted)]">
            <span>{t.checksRun(cov.free_checks, cov.total_checks)}</span>
            <span>{t.moreInFull(cov.total_checks - cov.free_checks)}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[color:var(--surface-2)]">
            <div className="h-full rounded-[3px] bg-[color:var(--accent)]" style={{ width: `${Math.round((cov.free_checks / cov.total_checks) * 100)}%` }} />
          </div>
        </div>
      </div>

      <CompactDetails tool="ai-readiness">
      {/* Core checks — these make up the score */}
      <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 sm:p-6">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">
          {t.coreTitle}<span className="text-[color:var(--muted)]">{t.coreSub}</span>
        </p>
        <ul className="mt-4 space-y-3">
          {coreChecks.map((ck) => <CheckLi key={ck.id} ck={ck} />)}
        </ul>
      </div>

      {/* Emerging signals — bonus / upside, NOT counted in the score */}
      {emergingChecks.length > 0 && (
        <div className="rounded-[8px] border border-dashed border-[color:var(--line-strong)] bg-[color:var(--surface-2)] p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">
              {t.emergingTitle}<span className="text-[color:var(--muted)]">{t.emergingSub}</span>
            </p>
            {em && (
              <span className="font-mono text-[11px] tabular-nums text-[color:var(--muted)]">{t.bonusEarned(em.points_awarded, em.points_possible || 20)}</span>
            )}
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-[color:var(--muted)]">
            {t.emergingNote}
          </p>
          <ul className="mt-4 space-y-3">
            {emergingChecks.map((ck) => <CheckLi key={ck.id} ck={ck} />)}
          </ul>
        </div>
      )}

      {/* Honest evidence panel */}
      <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface-2)] p-5 text-[13px] leading-relaxed text-[color:var(--text)]">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">{t.whatTitle}</p>
        <ul className="mt-3 space-y-1.5">
          {t.whatList.map((w, i) => (
            <li key={i}>· <strong className="text-[color:var(--white)]">{w.b}</strong> {w.t}</li>
          ))}
        </ul>
      </div>

      {/* Shareable report */}
      <ShareCard origin={result.input?.origin ?? ""} />

      {/* Embeddable badge */}
      <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 sm:p-6">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">{t.embedTitle}</p>
        <p className="mt-2 text-[13px] leading-relaxed text-[color:var(--muted)]">{t.embedNote}</p>
        <div className="mt-3 flex items-start gap-2">
          <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre rounded-[4px] bg-[color:var(--code-bg)] px-3 py-2 font-mono text-[11px] leading-relaxed text-[color:var(--text)] ring-1 ring-[color:var(--line-strong)]">{badgeSnippet}</code>
          <button type="button" onClick={copy} className="shrink-0 rounded-[4px] border border-[color:var(--line-strong)] px-2.5 py-2 text-[11px] font-medium text-[color:var(--muted)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]">
            {copied ? t.copied : t.copy}
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={badgePreview} alt={t.badgeAlt(host)} height={20} className="mt-3 h-5" />
      </div>
      </CompactDetails>

      {/* Funnel CTA */}
      <div className={`rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--code-bg)] p-6 sm:p-7 ${tk.bridgeIn}`}>
        <h3 className="text-lg font-bold tracking-tight text-white">
          {t.funnelTitle(cov.free_checks, cov.total_checks, cov.total_checks - cov.free_checks)}
        </h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--muted)]">
          {t.funnelBody}
        </p>
        <div className="mt-5">
          <Link
            href="/features/agent-readiness?utm_source=ai-readiness"
            className="inline-flex items-center gap-2 rounded-[3px] bg-[color:var(--accent)] px-6 py-3 text-[15px] font-semibold text-[color:var(--accent-ink)] transition-colors hover:bg-[color:var(--accent-hover)]"
          >
            {t.funnelCta}
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 10h12m0 0-4-4m4 4-4 4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </Link>
        </div>
      </div>
    </div>
  )
}

/**
 * "Share this result" — POSTs the scanned origin to api/ai_readiness_share.php, which
 * RE-RUNS the scan server-side (authentic, non-spoofable) and persists it under a
 * non-guessable id, then surfaces a public geotoolbox.ai/r/<id> link + copy.
 */
function ShareCard({ origin }: { origin: string }) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle")
  const [id, setId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const shareUrl = id ? `${siteConfig.url}/r/${id}` : ""
  const t = COPY[useWidgetLocale()]

  async function createShare() {
    if (!origin) return
    setState("loading")
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 45000)
    try {
      const res = await fetch("/api/ai_readiness_share.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: origin }),
        signal: controller.signal,
      })
      const data = await res.json()
      if (data?.success && data?.id) { setId(data.id); setState("done") }
      else setState("error")
    } catch {
      setState("error")
    } finally {
      clearTimeout(timer)
    }
  }

  function copy() {
    if (!shareUrl) return
    navigator.clipboard?.writeText(shareUrl).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600) })
  }

  return (
    <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 sm:p-6">
      <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">{t.shareTitle}</p>
      <p className="mt-2 text-[13px] leading-relaxed text-[color:var(--muted)]">
        {t.shareNote}
      </p>

      {state !== "done" && (
        <div className="mt-3">
          <button
            type="button"
            onClick={createShare}
            disabled={state === "loading" || !origin}
            className="inline-flex items-center gap-2 rounded-[4px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] px-4 py-2.5 text-[14px] font-semibold text-[color:var(--white)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {state === "loading" ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
                </svg>
                {t.creatingLink}
              </>
            ) : t.createLink}
          </button>
          {state === "error" && (
            <p className="mt-2 text-[13px] text-[color:var(--fail)]">{t.shareError}</p>
          )}
        </div>
      )}

      {state === "done" && id && (
        <div className="mt-3 flex items-start gap-2">
          <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre rounded-[4px] bg-[color:var(--code-bg)] px-3 py-2 font-mono text-[12px] leading-relaxed text-[color:var(--text)] ring-1 ring-[color:var(--line-strong)]">{shareUrl}</code>
          <button type="button" onClick={copy} className="shrink-0 rounded-[4px] border border-[color:var(--line-strong)] px-2.5 py-2 text-[11px] font-medium text-[color:var(--muted)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]">
            {copied ? t.copied : t.copy}
          </button>
          <a href={shareUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-[40px] shrink-0 items-center rounded-[4px] border border-[color:var(--line-strong)] px-2.5 py-2 text-[11px] font-medium text-[color:var(--muted)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]">
            {t.open}
          </a>
        </div>
      )}
    </div>
  )
}

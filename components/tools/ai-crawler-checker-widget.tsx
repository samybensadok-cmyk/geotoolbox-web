"use client"

import { useState } from "react"

import { trackEvent } from "@/lib/analytics"
import { useToolPlacement } from "@/components/tools/tool-placement"
import { TrialBridge } from "@/components/tools/trial-bridge"
import { CompactDetails } from "@/components/tools/compact-details"
import Link from "next/link"
import { siteConfig } from "@/lib/config"
import { ToolResultCapture } from "@/components/tools/tool-result-capture"
import tk from "./tools-dark.module.css"
import { ToolArrow } from "./tool-arrow"
import { l10n, useWidgetLocale, type L10n } from "./widget-i18n"

/**
 * Free AI Crawler Access Checker — the interactive widget. POSTs the user's URL
 * to the Replit endpoint (api/ai_crawler_check.php, same-origin via the /api/*
 * rewrite, so no CORS — the bug that breaks client-side incumbents) and renders
 * which of 34 known AI crawlers the site's robots.txt allows or blocks for the
 * homepage path, with the exact blocking rule + line for each blocked bot.
 *
 * This is a robots.txt PERMISSION check, never a visibility/citation claim. The
 * named sub-score is "Crawler Access: N/34" — NOT the paid "/100 AI-Readiness".
 */

type BotType = "search" | "training" | "userQuery" | "other"

interface Bot {
  ua: string
  platform: string
  bot_type: BotType
  label: string
  allowed: boolean
  blocked_by: string | null
  note: string | null
}

interface CheckResult {
  success: boolean
  error?: string
  detail?: string
  input?: { url: string; origin: string; host: string }
  summary?: {
    total: number
    allowed: number
    blocked: number
    by_type: Record<BotType, { allowed: number; blocked: number }>
  }
  bots?: Bot[]
  robots?: { present: boolean; fetched_url: string; fetch_status: number }
  sub_score?: { label: string; value: number; max: number }
  ai_impact?: string
}

const EXAMPLES = [
  { label: "nytimes.com", url: "https://www.nytimes.com" },
  { label: "stripe docs", url: "https://docs.stripe.com" },
  { label: "cloudflare", url: "https://developers.cloudflare.com" },
]

type ErrorCode =
  | "invalid_url" | "host_not_allowed" | "url_required" | "url_too_long" | "fetch_failed"
  | "robots_unreachable" | "rate_limited" | "target_throttled" | "registry_unavailable" | "internal_error"

/** A sentence with one inline element (<code>, <strong>, <em>): plain strings, markup stays in JSX. */
type Parts = { pre: string; mid: string; post: string }

type CrawlerCopy = {
  errors: Record<ErrorCode, string>
  errorFallback: string
  timeout: string
  types: Record<BotType, string>
  siteUrl: string
  placeholder: string
  checking: string
  submit: string
  tryLabel: string
  introPre: string
  introPost: string
  loadingText: string
  reportFor: (host: string) => string
  crawlerAccess: string
  crawlerAccessSub: string
  blockedTile: string
  blockedSub: string
  noneBlocked: string
  whatMeans: string
  reachability: string
  reachabilitySub: string
  robotsFound: string
  robotsNotFound: string
  homepagePath: string
  noRobots: (total: number) => string
  blockedHeading: (n: number) => string
  blockedIntro: Parts
  byPurpose: string
  rowAllowed: (n: number) => string
  rowBlocked: (n: number) => string
  allowedSummary: (n: number) => string
  ok: string
  mayIgnore: string
  proveTitle: string
  proof: { strong: string; rest: string }[]
  embedTitle: string
  embedText: string
  copied: string
  copy: string
  badgeAlt: (host: string) => string
  bridgeTitle: Parts
  bridgeText: string
  bridgeCta: string
}

const COPY: L10n<CrawlerCopy> = l10n({
  en: {
    errors: {
      invalid_url: "That doesn't look like a valid URL. Try a domain like example.com.",
      host_not_allowed: "We can't reach that host (it may be internal, private, or unresolvable).",
      url_required: "Enter a URL to check.",
      url_too_long: "That URL is too long.",
      fetch_failed: "We couldn't reach that site. Check the domain and try again.",
      robots_unreachable: "We reached that site but its robots.txt returned a server error, so crawler access can't be determined right now. Try again shortly.",
      rate_limited: "You've run a lot of checks — give it a minute and try again.",
      target_throttled: "That domain has been checked a lot recently — try again shortly.",
      registry_unavailable: "Our crawler registry is briefly unavailable. Try again in a moment.",
      internal_error: "Something went wrong on our end. Try again in a moment.",
    },
    errorFallback: "Something went wrong. Try again.",
    timeout: "The check timed out or the network failed. Try again.",
    types: { search: "AI search", training: "Model training", userQuery: "User-prompted fetch", other: "Other" },
    siteUrl: "Site URL",
    placeholder: "yourdomain.com",
    checking: "Checking…",
    submit: "Check AI crawlers",
    tryLabel: "Try:",
    introPre: "We fetch ",
    introPost: " server-side and check it against 34 AI crawler user-agents. This is a permission check, not a visibility check. Free, no sign-up.",
    loadingText: "Fetching robots.txt and evaluating 34 crawler rules…",
    reportFor: (h) => `Report for ${h}`,
    crawlerAccess: "Crawler access",
    crawlerAccessSub: "AI crawlers allowed by robots.txt",
    blockedTile: "Blocked",
    blockedSub: "Disallowed for the homepage",
    noneBlocked: "None blocked by robots.txt",
    whatMeans: "What this means",
    reachability: "Reachability",
    reachabilitySub: "Permission to crawl — not citations or rank",
    robotsFound: "robots.txt found",
    robotsNotFound: "robots.txt not found",
    homepagePath: "· checked the homepage path ",
    noRobots: (t) => `No robots.txt was found, so all ${t} crawlers are allowed by default. That means nothing is blocked — but also that crawler access isn't explicitly managed.`,
    blockedHeading: (n) => `${n} blocked by robots.txt`,
    blockedIntro: { pre: "These AI crawlers are ", mid: "disallowed", post: " from your homepage. If that's not intentional, the exact line to change is shown for each." },
    byPurpose: "Access by crawler purpose",
    rowAllowed: (n) => `${n} allowed`,
    rowBlocked: (n) => ` · ${n} blocked`,
    allowedSummary: (n) => `${n} allowed by robots.txt — show all`,
    ok: "OK",
    mayIgnore: "· may ignore robots",
    proveTitle: "What this does and doesn't prove",
    proof: [
      { strong: "robots.txt is permission, not a guarantee.", rest: " Allowing a crawler doesn't mean an AI engine cites you — that depends on your content, not your robots file." },
      { strong: "Some bots ignore robots.txt entirely.", rest: " A few crawlers may fetch regardless of what robots.txt says; “allowed” here just means nothing disallows them." },
      { strong: "This checks reachability, not rendering.", rest: " robots.txt can permit a bot that a WAF, Cloudflare rule, or 403 still blocks in practice." },
    ],
    embedTitle: "Embed your result",
    embedText: "Drop this badge on your site or docs. It re-checks live, so it always reflects your current robots.txt.",
    copied: "Copied",
    copy: "Copy",
    badgeAlt: (h) => `AI crawler access for ${h} — checked by GEO Toolbox`,
    bridgeTitle: { pre: "robots.txt says these bots ", mid: "may", post: " crawl you. Do they actually get through?" },
    bridgeText: "A robots.txt “allow” is only permission. A WAF, Cloudflare rule, bot-fight mode, or a 403 can still block a crawler that robots.txt permits. Agent Readiness live-fetches your site as six AI crawlers and shows what they really receive.",
    bridgeCta: "Run a free Agent Readiness scan",
  },
  fr: {
    errors: {
      invalid_url: "Cette URL ne semble pas valide. Essayez un domaine comme example.com.",
      host_not_allowed: "Nous ne pouvons pas joindre cet hôte (il est peut-être interne, privé ou introuvable).",
      url_required: "Saisissez une URL à vérifier.",
      url_too_long: "Cette URL est trop longue.",
      fetch_failed: "Nous n'avons pas pu joindre ce site. Vérifiez le domaine et réessayez.",
      robots_unreachable: "Nous avons joint ce site, mais son robots.txt a renvoyé une erreur serveur : impossible de déterminer l'accès des robots IA pour l'instant. Réessayez dans un moment.",
      rate_limited: "Vous avez lancé beaucoup de vérifications : patientez une minute, puis réessayez.",
      target_throttled: "Ce domaine a été vérifié de nombreuses fois récemment : réessayez dans un moment.",
      registry_unavailable: "Notre registre des robots IA est momentanément indisponible. Réessayez dans un instant.",
      internal_error: "Une erreur s'est produite de notre côté. Réessayez dans un instant.",
    },
    errorFallback: "Une erreur s'est produite. Réessayez.",
    timeout: "La vérification a expiré ou la connexion a échoué. Réessayez.",
    types: { search: "Recherche IA", training: "Entraînement de modèles", userQuery: "Requête utilisateur", other: "Autre" },
    siteUrl: "URL du site",
    placeholder: "votredomaine.fr",
    checking: "Vérification…",
    submit: "Vérifier les robots IA",
    tryLabel: "Essayez :",
    introPre: "Nous récupérons ",
    introPost: " côté serveur et le comparons à 34 user-agents de robots IA. C'est une vérification d'autorisation, pas de visibilité. Gratuit, sans inscription.",
    loadingText: "Récupération du robots.txt et analyse des règles de 34 robots IA…",
    reportFor: (h) => `Rapport pour ${h}`,
    crawlerAccess: "Accès des robots IA",
    crawlerAccessSub: "Robots IA autorisés par robots.txt",
    blockedTile: "Bloqués",
    blockedSub: "Interdits sur la page d'accueil",
    noneBlocked: "Aucun bloqué par robots.txt",
    whatMeans: "Ce que cela signifie",
    reachability: "Accessibilité aux robots",
    reachabilitySub: "Autorisation d'explorer — ni citations ni positions",
    robotsFound: "robots.txt trouvé",
    robotsNotFound: "robots.txt introuvable",
    homepagePath: "· chemin de la page d'accueil vérifié ",
    noRobots: (t) => `Aucun robots.txt trouvé : les ${t} robots IA sont donc autorisés par défaut. Rien n'est bloqué, mais l'accès des robots IA n'est pas géré explicitement non plus.`,
    blockedHeading: (n) => `${n} ${n > 1 ? "bloqués" : "bloqué"} par robots.txt`,
    blockedIntro: { pre: "Ces robots IA sont ", mid: "interdits", post: " sur votre page d'accueil. Si ce n'est pas voulu, la ligne exacte à modifier est indiquée pour chacun." },
    byPurpose: "Accès par finalité des robots",
    rowAllowed: (n) => `${n} ${n > 1 ? "autorisés" : "autorisé"}`,
    rowBlocked: (n) => ` · ${n} ${n > 1 ? "bloqués" : "bloqué"}`,
    allowedSummary: (n) => `${n} ${n > 1 ? "autorisés" : "autorisé"} par robots.txt — tout afficher`,
    ok: "OK",
    mayIgnore: "· peut ignorer robots.txt",
    proveTitle: "Ce que cela prouve, et ce que cela ne prouve pas",
    proof: [
      { strong: "Le robots.txt est une autorisation, pas une garantie.", rest: " Autoriser un robot IA ne signifie pas qu'un moteur IA vous cite : cela dépend de votre contenu, pas de votre fichier robots." },
      { strong: "Certains bots ignorent complètement robots.txt.", rest: " Quelques robots peuvent explorer quoi qu'indique le robots.txt ; « autorisé » signifie seulement qu'aucune règle ne les interdit." },
      { strong: "Ce test vérifie l'accessibilité aux robots, pas le rendu.", rest: " Le robots.txt peut autoriser un robot qu'un WAF, une règle Cloudflare ou une erreur 403 bloque quand même en pratique." },
    ],
    embedTitle: "Intégrez votre résultat",
    embedText: "Placez ce badge sur votre site ou votre documentation. Il revérifie en direct et reflète donc toujours votre robots.txt actuel.",
    copied: "Copié",
    copy: "Copier",
    badgeAlt: (h) => `Accès des robots IA pour ${h} — vérifié par GEO Toolbox`,
    bridgeTitle: { pre: "Le robots.txt dit que ces robots ", mid: "peuvent", post: " explorer votre site. Passent-ils vraiment ?" },
    bridgeText: "Un « allow » dans robots.txt n'est qu'une autorisation. Un WAF, une règle Cloudflare, le mode bot-fight ou une erreur 403 peuvent encore bloquer un robot que robots.txt autorise. Agent Readiness récupère votre site en direct en simulant six robots IA et montre ce qu'ils reçoivent vraiment.",
    bridgeCta: "Lancer un scan Agent Readiness gratuit",
  },
  es: {
    errors: {
      invalid_url: "Esa URL no parece válida. Prueba con un dominio como example.com.",
      host_not_allowed: "No podemos acceder a ese host (puede ser interno, privado o imposible de resolver).",
      url_required: "Introduce una URL para comprobarla.",
      url_too_long: "Esa URL es demasiado larga.",
      fetch_failed: "No hemos podido acceder a ese sitio. Revisa el dominio y vuelve a intentarlo.",
      robots_unreachable: "Hemos accedido al sitio, pero su robots.txt devolvió un error del servidor, así que ahora mismo no se puede determinar el acceso de los rastreadores. Vuelve a intentarlo en breve.",
      rate_limited: "Has hecho muchas comprobaciones: espera un minuto y vuelve a intentarlo.",
      target_throttled: "Ese dominio se comprobó muchas veces hace poco: vuelve a intentarlo en breve.",
      registry_unavailable: "Nuestro registro de rastreadores no está disponible por un momento. Vuelve a intentarlo enseguida.",
      internal_error: "Algo ha fallado por nuestra parte. Vuelve a intentarlo enseguida.",
    },
    errorFallback: "Algo ha fallado. Vuelve a intentarlo.",
    timeout: "La comprobación ha tardado demasiado o ha fallado la red. Vuelve a intentarlo.",
    types: { search: "Búsqueda con IA", training: "Entrenamiento de modelos", userQuery: "Consulta del usuario", other: "Otros" },
    siteUrl: "URL del sitio",
    placeholder: "tudominio.com",
    checking: "Comprobando…",
    submit: "Comprobar rastreadores de IA",
    tryLabel: "Prueba:",
    introPre: "Obtenemos ",
    introPost: " desde nuestro servidor y lo comparamos con 34 user-agents de rastreadores de IA. Es una comprobación de permisos, no de visibilidad. Gratis y sin registro.",
    loadingText: "Obteniendo robots.txt y evaluando las reglas de 34 rastreadores…",
    reportFor: (h) => `Informe de ${h}`,
    crawlerAccess: "Acceso de rastreadores",
    crawlerAccessSub: "Rastreadores de IA permitidos por robots.txt",
    blockedTile: "Bloqueados",
    blockedSub: "No permitidos en la página de inicio",
    noneBlocked: "Ninguno bloqueado por robots.txt",
    whatMeans: "Qué significa",
    reachability: "Accesibilidad",
    reachabilitySub: "Permiso para rastrear, no citas ni posiciones",
    robotsFound: "robots.txt encontrado",
    robotsNotFound: "robots.txt no encontrado",
    homepagePath: "· ruta comprobada: página de inicio ",
    noRobots: (t) => `No se encontró ningún robots.txt, así que los ${t} rastreadores están permitidos por defecto. Nada está bloqueado, pero el acceso de los rastreadores tampoco se gestiona de forma explícita.`,
    blockedHeading: (n) => `${n} ${n === 1 ? "bloqueado" : "bloqueados"} por robots.txt`,
    blockedIntro: { pre: "Estos rastreadores de IA están ", mid: "bloqueados", post: " en tu página de inicio. Si no es intencionado, verás la línea exacta que debes cambiar en cada uno." },
    byPurpose: "Acceso según el propósito del rastreador",
    rowAllowed: (n) => `${n} ${n === 1 ? "permitido" : "permitidos"}`,
    rowBlocked: (n) => ` · ${n} ${n === 1 ? "bloqueado" : "bloqueados"}`,
    allowedSummary: (n) => `${n} ${n === 1 ? "permitido" : "permitidos"} por robots.txt — ver todos`,
    ok: "OK",
    mayIgnore: "· puede ignorar robots.txt",
    proveTitle: "Qué demuestra esto y qué no",
    proof: [
      { strong: "robots.txt es un permiso, no una garantía.", rest: " Permitir un rastreador no significa que un motor de IA te cite: eso depende de tu contenido, no de tu archivo robots." },
      { strong: "Algunos bots ignoran robots.txt por completo.", rest: " Algunos rastreadores pueden acceder diga lo que diga robots.txt; «permitido» aquí solo significa que nada los bloquea." },
      { strong: "Esto comprueba la accesibilidad, no el renderizado.", rest: " robots.txt puede permitir un bot que un WAF, una regla de Cloudflare o un 403 siguen bloqueando en la práctica." },
    ],
    embedTitle: "Inserta tu resultado",
    embedText: "Pon esta insignia en tu sitio o en tu documentación. Se vuelve a comprobar en tiempo real, así que siempre refleja tu robots.txt actual.",
    copied: "Copiado",
    copy: "Copiar",
    badgeAlt: (h) => `Acceso de rastreadores de IA a ${h} — comprobado por GEO Toolbox`,
    bridgeTitle: { pre: "robots.txt dice que estos bots ", mid: "pueden", post: " rastrear tu sitio. ¿De verdad consiguen pasar?" },
    bridgeText: "Un «allow» en robots.txt es solo un permiso. Un WAF, una regla de Cloudflare, el modo bot-fight o un 403 pueden seguir bloqueando un rastreador que robots.txt permite. Agent Readiness accede a tu sitio en tiempo real con los User-Agent de seis rastreadores de IA y muestra lo que reciben de verdad.",
    bridgeCta: "Haz un análisis gratuito con Agent Readiness",
  },
  de: {
    errors: {
      invalid_url: "Das sieht nicht nach einer gültigen URL aus. Versuch es mit einer Domain wie example.com.",
      host_not_allowed: "Wir erreichen diesen Host nicht (er ist eventuell intern, privat oder nicht auflösbar).",
      url_required: "Gib eine URL zum Prüfen ein.",
      url_too_long: "Diese URL ist zu lang.",
      fetch_failed: "Wir konnten die Website nicht erreichen. Prüf die Domain und versuch es erneut.",
      robots_unreachable: "Die Website ist erreichbar, aber ihre robots.txt lieferte einen Serverfehler. Der Crawler-Zugriff lässt sich gerade nicht bestimmen. Versuch es gleich noch einmal.",
      rate_limited: "Du hast viele Prüfungen gestartet. Warte eine Minute und versuch es erneut.",
      target_throttled: "Diese Domain wurde zuletzt sehr oft geprüft. Versuch es gleich noch einmal.",
      registry_unavailable: "Unser Crawler-Verzeichnis ist kurz nicht verfügbar. Versuch es gleich noch einmal.",
      internal_error: "Bei uns ist etwas schiefgelaufen. Versuch es gleich noch einmal.",
    },
    errorFallback: "Etwas ist schiefgelaufen. Versuch es erneut.",
    timeout: "Zeitüberschreitung oder Netzwerkfehler. Versuch es erneut.",
    types: { search: "KI-Suche", training: "Modelltraining", userQuery: "Nutzeranfrage", other: "Sonstige" },
    siteUrl: "Website-URL",
    placeholder: "deinedomain.de",
    checking: "Wird geprüft…",
    submit: "KI-Crawler prüfen",
    tryLabel: "Beispiele:",
    introPre: "Wir rufen ",
    introPost: " serverseitig ab und gleichen sie mit 34 User-Agents von KI-Crawlern ab. Das prüft die Crawling-Erlaubnis, nicht die KI-Sichtbarkeit. Kostenlos, ohne Anmeldung.",
    loadingText: "robots.txt wird abgerufen, Regeln für 34 Crawler werden geprüft…",
    reportFor: (h) => `Bericht für ${h}`,
    crawlerAccess: "Crawler-Zugriff",
    crawlerAccessSub: "KI-Crawler, die robots.txt zulässt",
    blockedTile: "Blockiert",
    blockedSub: "Für die Startseite gesperrt",
    noneBlocked: "Keiner per robots.txt blockiert",
    whatMeans: "Was das bedeutet",
    reachability: "Erreichbarkeit",
    reachabilitySub: "Erlaubnis zum Crawlen — keine Zitate oder Rankings",
    robotsFound: "robots.txt gefunden",
    robotsNotFound: "robots.txt nicht gefunden",
    homepagePath: "· geprüfter Pfad: Startseite ",
    noRobots: (t) => `Keine robots.txt gefunden, daher sind alle ${t} Crawler standardmäßig zugelassen. Nichts ist blockiert, aber der Crawler-Zugriff wird auch nicht gezielt gesteuert.`,
    blockedHeading: (n) => `${n} per robots.txt blockiert`,
    blockedIntro: { pre: "Diese KI-Crawler sind für deine Startseite ", mid: "gesperrt", post: ". Falls das nicht beabsichtigt ist, siehst du bei jedem die genaue Zeile, die du ändern musst." },
    byPurpose: "Zugriff nach Crawler-Zweck",
    rowAllowed: (n) => `${n} zugelassen`,
    rowBlocked: (n) => ` · ${n} blockiert`,
    allowedSummary: (n) => `${n} per robots.txt zugelassen — alle anzeigen`,
    ok: "OK",
    mayIgnore: "· ignoriert evtl. robots.txt",
    proveTitle: "Was das beweist und was nicht",
    proof: [
      { strong: "robots.txt ist eine Erlaubnis, keine Garantie.", rest: " Dass du einen Crawler zulässt, heißt nicht, dass eine KI-Engine dich zitiert. Das hängt von deinen Inhalten ab, nicht von deiner robots.txt." },
      { strong: "Manche Bots ignorieren robots.txt komplett.", rest: " Einige Crawler rufen Seiten ab, egal was in der robots.txt steht. „Zugelassen“ heißt hier nur, dass nichts sie sperrt." },
      { strong: "Geprüft wird die Erreichbarkeit, nicht das Rendering.", rest: " robots.txt kann einen Bot zulassen, den eine WAF, eine Cloudflare-Regel oder ein 403 in der Praxis trotzdem blockiert." },
    ],
    embedTitle: "Ergebnis einbetten",
    embedText: "Bau dieses Badge in deine Website oder Doku ein. Es prüft live neu und zeigt so immer deine aktuelle robots.txt.",
    copied: "Kopiert",
    copy: "Kopieren",
    badgeAlt: (h) => `KI-Crawler-Zugriff für ${h} — geprüft von GEO Toolbox`,
    bridgeTitle: { pre: "Laut robots.txt ", mid: "dürfen", post: " diese Bots deine Website crawlen. Kommen sie wirklich durch?" },
    bridgeText: "Ein „allow“ in der robots.txt ist nur eine Erlaubnis. Eine WAF, eine Cloudflare-Regel, der Bot-Fight-Modus oder ein 403 können einen Crawler, den robots.txt zulässt, trotzdem blockieren. Agent Readiness ruft deine Website live mit den User-Agents von sechs KI-Crawlern ab und zeigt, was sie wirklich erhalten.",
    bridgeCta: "Kostenlosen Scan mit Agent Readiness starten",
  },
})

const TYPE_ORDER: BotType[] = ["search", "userQuery", "training", "other"]

function accessTone(allowed: number, total: number): { text: string; ring: string; bg: string } {
  if (total > 0 && allowed === total) return { text: "text-[color:var(--tk-accent,#0f766e)]", ring: "border-[color:var(--tk-line-lime,#99f6e4)]", bg: "bg-[color:var(--tk-pass-bg,#f0fdfa)]" }
  if (allowed === 0) return { text: "text-[color:var(--tk-fail,#bf000f)]", ring: "border-[color:var(--tk-fail-line,#ffcaca)]", bg: "bg-[color:var(--tk-fail-bg,#fef2f2)]" }
  return { text: "text-[color:var(--tk-warn,#953d00)]", ring: "border-[color:var(--tk-warn-line,#fee685)]", bg: "bg-[color:var(--tk-warn-bg,#fffbeb)]" }
}

export function AiCrawlerCheckerWidget() {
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
    const timer = setTimeout(() => controller.abort(), 45000)
    try {
      const res = await fetch("/api/ai_crawler_check.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: value, lang: locale }),
        signal: controller.signal,
      })
      const data: CheckResult = await res.json()
      if (!data.success) {
        const errors: Record<string, string | undefined> = c.errors
        setErrorMsg(errors[data.error ?? "internal_error"] ?? c.errorFallback)
      } else {
        // SG_GA4_EVENTS_V1: tracked, NOT a key event — free-tool usage is
        // engagement, not a conversion; counting it would swamp the ROI number.
        trackEvent("free_tool_used", { tool: "ai_crawler_checker", ...toolPlacement })
        setResult(data)
      }
    } catch {
      setErrorMsg(c.timeout)
    } finally {
      clearTimeout(timer)
      setLoading(false)
    }
  }

  function copy(text: string, id: string) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(id)
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 1600)
    })
  }

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={(e) => { e.preventDefault(); runCheck(url) }}
        className="rounded-[var(--tool-r-card,1rem)] border border-[color:var(--tk-line-strong,#e5e7eb)] bg-[color:var(--tk-surface,#fff)] p-4 shadow-sm sm:p-5"
      >
        <label htmlFor="acc-url" className="sr-only">{c.siteUrl}</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="acc-url"
            type="text"
            inputMode="url"
            autoComplete="url"
            placeholder={c.placeholder}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={loading}
            className="min-w-0 flex-1 rounded-[var(--tool-r-panel,0.75rem)] border border-[color:var(--tk-line-strong,#d1d5db)] bg-[color:var(--tk-bg,#fff)] px-4 py-3 text-[15px] text-[color:var(--tk-white,#111827)] outline-none transition-colors placeholder:text-[color:var(--tk-subtle,#9ca3af)] focus:border-[color:var(--tk-accent,#14b8a6)] focus:ring-2 focus:ring-[color:var(--tk-focus-ring,#99f6e4)] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[var(--tool-r-btn,0.75rem)] bg-[color:var(--tk-accent,#134e4a)] px-6 py-3 text-[15px] font-semibold text-[color:var(--tk-accent-ink,#fff)] transition-all hover:bg-[color:var(--tk-accent-hover,#115e59)] active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
                </svg>
                {c.checking}
              </>
            ) : <>{c.submit}<ToolArrow /></>}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-[color:var(--tk-muted,#9ca3af)]">{c.tryLabel}</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex.url}
              type="button"
              disabled={loading}
              onClick={() => { setUrl(ex.url); runCheck(ex.url) }}
              className={`rounded-[var(--tool-r-btn,9999px)] border border-[color:var(--tk-line-strong,#e5e7eb)] px-3 py-1 font-mono text-[12px] text-[color:var(--tk-muted,#4b5563)] transition-colors hover:border-[color:var(--tk-accent,#5eead4)] hover:text-[color:var(--tk-accent,#0f766e)] disabled:opacity-50 ${tk.chip}`}
            >
              {ex.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-[color:var(--tk-muted,#9ca3af)]">
          {c.introPre}<code className="rounded bg-[color:var(--tk-surface-2,#f3f4f6)] px-1 py-0.5 text-[color:var(--tk-muted,#4b5563)]">/robots.txt</code>{c.introPost}
        </p>
      </form>

      {loading && (
        <p className="mt-4 text-center text-[13px] text-[color:var(--tk-muted,#6b7280)]">{c.loadingText}</p>
      )}

      {errorMsg && !loading && (
        <div className="mt-4 rounded-[var(--tool-r-panel,0.75rem)] border border-[color:var(--tk-fail-line,#ffcaca)] bg-[color:var(--tk-fail-bg,#fef2f2)] px-4 py-3 text-[14px] text-[color:var(--tk-fail,#bf000f)]">{errorMsg}</div>
      )}

      {result && !loading && <ResultCard result={result} copy={copy} copied={copied} />}
      {result && !loading && (toolPlacement.placement === "article"
        ? result.summary ? <TrialBridge result={{ tool: "ai-crawler-checker", host: result.input?.host ?? "", blocked: result.summary.blocked, allowed: result.summary.allowed, total: result.summary.total }} /> : null
        : <ToolResultCapture slug="ai-crawler-checker" what="crawler report" />)}
    </div>
  )
}

function ResultCard({
  result,
  copy,
  copied,
}: {
  result: CheckResult
  copy: (text: string, id: string) => void
  copied: string | null
}) {
  const c = COPY[useWidgetLocale()]
  const host = result.input?.host ?? ""
  const summary = result.summary
  const bots = result.bots ?? []
  const blocked = bots.filter((b) => !b.allowed)
  const allowed = bots.filter((b) => b.allowed)
  const total = summary?.total ?? bots.length
  const allowedCount = summary?.allowed ?? allowed.length
  const tone = accessTone(allowedCount, total)
  const robotsPresent = result.robots?.present ?? false

  // Badge snippet (the link engine). Points at production regardless of env.
  const badgeUrl = `${siteConfig.url}/tools/ai-crawler-checker/badge?host=${encodeURIComponent(host)}`
  const badgeHref = `${siteConfig.url}/tools/ai-crawler-checker?utm_source=badge&host=${encodeURIComponent(host)}`
  const badgeSnippet = `<a href="${badgeHref}"><img src="${badgeUrl}" alt="${c.badgeAlt(host)}" height="20"></a>`

  return (
    <div className="mt-6 space-y-5">
      {/* Verdict header */}
      <div className="rounded-[var(--tool-r-card,1rem)] border border-[color:var(--tk-line-strong,#e5e7eb)] bg-[color:var(--tk-surface,#fff)] p-6 sm:p-7">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--tk-muted,#9ca3af)]">{c.reportFor(host)}</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Named sub-score — Crawler Access N/34 (NOT the paid /100) */}
          <div className={`rounded-[var(--tool-r-panel,0.75rem)] border p-4 ${tone.ring} ${tone.bg}`}>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[color:var(--tk-muted,#6b7280)]">{c.crawlerAccess}</p>
            <p className={`mt-1 text-2xl font-bold tracking-tight tabular-nums ${tone.text}`}>
              {allowedCount}<span className="text-base font-semibold text-[color:var(--tk-muted,#9ca3af)]">/{total}</span>
            </p>
            <p className="mt-1 text-[12px] text-[color:var(--tk-muted,#6b7280)]">{c.crawlerAccessSub}</p>
          </div>
          {/* Blocked count */}
          <div className="rounded-[var(--tool-r-panel,0.75rem)] border border-[color:var(--tk-line-strong,#e5e7eb)] bg-[color:var(--tk-surface,#fff)] p-4">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[color:var(--tk-muted,#6b7280)]">{c.blockedTile}</p>
            <p className={`mt-1 text-2xl font-bold tracking-tight tabular-nums ${blocked.length > 0 ? "text-[color:var(--tk-fail,#bf000f)]" : "text-[color:var(--tk-muted,#9ca3af)]"}`}>
              {summary?.blocked ?? blocked.length}
            </p>
            <p className="mt-1 text-[12px] text-[color:var(--tk-muted,#6b7280)]">{blocked.length > 0 ? c.blockedSub : c.noneBlocked}</p>
          </div>
          {/* AI impact — the honest line */}
          <div className="rounded-[var(--tool-r-panel,0.75rem)] border border-[color:var(--tk-line-strong,#e2e8f0)] bg-[color:var(--tk-surface-2,#f8fafc)] p-4">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[color:var(--tk-muted,#6b7280)]">{c.whatMeans}</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-[color:var(--tk-muted,#45556c)]">{c.reachability}</p>
            <p className="mt-1 text-[12px] text-[color:var(--tk-muted,#6b7280)]">{c.reachabilitySub}</p>
          </div>
        </div>

        {/* robots facts */}
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-[color:var(--tk-muted,#6b7280)]">
          <span>{robotsPresent ? c.robotsFound : c.robotsNotFound}</span>
          <span>· HTTP {result.robots?.fetch_status}</span>
          <span>{c.homepagePath}<code className="rounded bg-[color:var(--tk-surface-2,#f3f4f6)] px-1 text-[color:var(--tk-muted,#4b5563)]">/</code></span>
        </div>

        {!robotsPresent && (
          <p className="mt-3 rounded-[var(--tool-r-panel,0.5rem)] border border-[color:var(--tk-line,#f3f4f6)] bg-[color:var(--tk-surface-2,#f9fafb)] px-3 py-2 text-[13px] text-[color:var(--tk-muted,#4b5563)]">
            {c.noRobots(total)}
          </p>
        )}
      </div>

      <CompactDetails tool="ai-crawler-checker">
      {/* Blocked bots — surfaced FIRST, red, with the blocking rule */}
      {blocked.length > 0 && (
        <div className="rounded-[var(--tool-r-card,1rem)] border border-[color:var(--tk-fail-line,#ffcaca)] bg-[color:var(--tk-surface,#fff)] p-5 sm:p-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--tk-fail,#e40014)]">
            {c.blockedHeading(blocked.length)}
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-[color:var(--tk-muted,#4b5563)]">
            {c.blockedIntro.pre}<strong className="text-[color:var(--tk-white,#111827)]">{c.blockedIntro.mid}</strong>{c.blockedIntro.post}
          </p>
          <ul className="mt-4 space-y-2.5">
            {blocked.map((b) => (
              <li key={b.ua} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--tool-r-panel,0.75rem)] border border-[color:var(--tk-fail-line,#ffe2e2)] bg-[color:var(--tk-fail-bg,#fef2f280)] px-4 py-2.5">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[color:var(--tk-fail,#fb2c36)]" aria-hidden="true" />
                <span className="text-[14px] font-semibold text-[color:var(--tk-white,#111827)]">{b.label}</span>
                <span className="text-[12px] text-[color:var(--tk-muted,#6b7280)]">{b.platform} · {c.types[b.bot_type]}</span>
                {b.blocked_by && (
                  <code className="rounded bg-[color:var(--tk-surface,#fff)] px-2 py-0.5 font-mono text-[11px] text-[color:var(--tk-fail,#bf000f)] ring-1 ring-[color:var(--tk-fail-line,#ffcaca)]">{b.blocked_by}</code>
                )}
                {b.note && <span className="text-[11px] italic text-[color:var(--tk-warn,#b75000)]">{b.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* By-type summary */}
      {summary && (
        <div className="rounded-[var(--tool-r-card,1rem)] border border-[color:var(--tk-line-strong,#e5e7eb)] bg-[color:var(--tk-surface,#fff)] p-5 sm:p-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--tk-muted,#9ca3af)]">{c.byPurpose}</p>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {TYPE_ORDER.map((t) => {
              const row = summary.by_type[t]
              const tot = row ? row.allowed + row.blocked : 0
              if (tot === 0) return null
              return (
                <div key={t} className="rounded-[var(--tool-r-panel,0.75rem)] border border-[color:var(--tk-line,#f3f4f6)] bg-[color:var(--tk-surface-2,#f9fafb99)] p-3">
                  <p className="text-[12px] font-semibold text-[color:var(--tk-text,#374151)]">{c.types[t]}</p>
                  <p className="mt-1 font-mono text-[13px] tabular-nums text-[color:var(--tk-muted,#6b7280)]">
                    <span className="text-[color:var(--tk-accent,#0f766e)]">{c.rowAllowed(row.allowed)}</span>
                    {row.blocked > 0 && <span className="text-[color:var(--tk-fail,#e40014)]">{c.rowBlocked(row.blocked)}</span>}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Allowed bots — collapsed */}
      {allowed.length > 0 && (
        <details className="rounded-[var(--tool-r-card,1rem)] border border-[color:var(--tk-line-strong,#e5e7eb)] bg-[color:var(--tk-surface,#fff)] p-5 sm:p-6">
          <summary className="cursor-pointer font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--tk-muted,#9ca3af)]">
            {c.allowedSummary(allowed.length)}
          </summary>
          <div className="mt-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {allowed.map((b) => (
              <div key={b.ua} className="flex items-center gap-2.5 text-[13px]">
                <span className="font-mono text-[11px] font-semibold text-[color:var(--tk-accent,#0f766e)]">{c.ok}</span>
                <span className="text-[color:var(--tk-text,#374151)]">{b.label}</span>
                <span className="text-[11px] text-[color:var(--tk-muted,#9ca3af)]">{b.platform}</span>
                {b.note && <span className="text-[11px] italic text-[color:var(--tk-warn,#b75000)]" title={b.note}>{c.mayIgnore}</span>}
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Honest evidence panel */}
      <div className="rounded-[var(--tool-r-card,1rem)] border border-[color:var(--tk-line-strong,#e2e8f0)] bg-[color:var(--tk-surface-2,#f8fafc)] p-5 text-[13px] leading-relaxed text-[color:var(--tk-text,#314158)]">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--tk-muted,#62748e)]">{c.proveTitle}</p>
        <ul className="mt-3 space-y-1.5">
          {c.proof.map((p) => (
            <li key={p.strong}>· <strong className="text-[color:var(--tk-white,#0f172b)]">{p.strong}</strong>{p.rest}</li>
          ))}
        </ul>
      </div>

      {/* Embeddable badge — the link engine */}
      <div className="rounded-[var(--tool-r-card,1rem)] border border-[color:var(--tk-line-strong,#e5e7eb)] bg-[color:var(--tk-surface,#fff)] p-5 sm:p-6">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--tk-muted,#9ca3af)]">{c.embedTitle}</p>
        <p className="mt-2 text-[13px] leading-relaxed text-[color:var(--tk-muted,#4b5563)]">
          {c.embedText}
        </p>
        <div className="mt-3 flex items-start gap-2">
          <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre rounded-[var(--tool-r-panel,0.5rem)] bg-[color:var(--tk-code-bg,#f9fafb)] px-3 py-2 font-mono text-[11px] leading-relaxed text-[color:var(--tk-text,#374151)] ring-1 ring-[color:var(--tk-line-strong,#e5e7eb)]">{badgeSnippet}</code>
          <button
            type="button"
            onClick={() => copy(badgeSnippet, "badge")}
            className="shrink-0 rounded-[var(--tool-r-panel,0.5rem)] border border-[color:var(--tk-line-strong,#e5e7eb)] px-2.5 py-2 text-[11px] font-medium text-[color:var(--tk-muted,#4b5563)] transition-colors hover:border-[color:var(--tk-accent,#5eead4)] hover:text-[color:var(--tk-accent,#0f766e)]"
          >
            {copied === "badge" ? c.copied : c.copy}
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={badgeUrl} alt={c.badgeAlt(host)} height={20} className="mt-3 h-5" />
      </div>

      </CompactDetails>

      {/* Bridge CTA → Agent Readiness (paid live probe) */}
      <div className={`rounded-[var(--tool-r-card,1rem)] border border-[color:var(--tk-line-strong,#111827)] bg-[color:var(--tk-code-bg,#030712)] p-6 sm:p-7 ${tk.bridgeIn}`}>
        <h3 className="text-lg font-bold tracking-tight text-white">
          {c.bridgeTitle.pre}<em className="not-italic text-[color:var(--tk-accent,#5eead4)]">{c.bridgeTitle.mid}</em>{c.bridgeTitle.post}
        </h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--tk-muted,#d1d5db)]">
          {c.bridgeText}
        </p>
        <div className="mt-5">
          <Link
            href="/features/agent-readiness?utm_source=ai-crawler-checker"
            className="inline-flex items-center gap-2 rounded-[var(--tool-r-btn,9999px)] bg-[color:var(--tk-accent,#fff)] px-6 py-3 text-[15px] font-semibold text-[color:var(--tk-accent-ink,#030712)] transition-colors hover:bg-[color:var(--tk-accent-hover,#f3f4f6)]"
          >
            {c.bridgeCta}
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 10h12m0 0-4-4m4 4-4 4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </Link>
        </div>
      </div>
    </div>
  )
}

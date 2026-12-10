"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"

import {
  clampPct,
  isObj,
  num,
  scoreBand,
  topFixes,
  validateCrawlers,
  validateScan,
  type BotType,
  type CheckState,
  type CrawlerData,
  type ScanData,
  type Tone,
} from "@/lib/agent-readiness-scan"
import { trackEvent } from "@/lib/analytics"
import { useToolPlacement } from "@/components/tools/tool-placement"
import { TrialBridge } from "@/components/tools/trial-bridge"
import { CompactDetails } from "@/components/tools/compact-details"
import { ToolResultCapture } from "@/components/tools/tool-result-capture"
import tk from "./tools-dark.module.css"
import { ToolArrow } from "./tool-arrow"
import { l10n, NUMBER_LOCALE, useWidgetLocale, type L10n, type WidgetLocale } from "./widget-i18n"

/**
 * Agent Readiness Scanner — the public widget for the FULL v2 scan.
 *
 * Two same-origin, form-encoded POSTs fire in parallel (both hairpin to the PHP
 * app through the Vercel rewrites, so the Replit rate limiter keys on the
 * VISITOR IP rather than a single Vercel egress IP):
 *
 *   a) /index.php?action=agent_readiness_scan_v2   slow (30-90s), the /100 scan
 *   b) /api/ai_crawler_check.php                   fast, the 34-bot robots view
 *
 * Both endpoints read PHP $_POST, so bodies are URLSearchParams. A JSON body is
 * NOT supported by the v2 action — the sibling ai-readiness widget's JSON POST
 * must not be copied here.
 *
 * The crawler result renders as soon as it lands so the page is never blank
 * while the long scan runs.
 *
 * Every rendered string is a text node. Nothing from the scanned site reaches
 * an href, a style value, or dangerouslySetInnerHTML.
 */

/* ─────────────────────────── static maps ─────────────────────────── */

type ErrorCode =
  | "invalid_url"
  | "url_required"
  | "url_too_long"
  | "host_not_allowed"
  | "ssrf_blocked"
  | "fetch_failed"
  | "robots_unreachable"
  | "target_throttled"
  | "registry_unavailable"
  | "internal_error"
  | "proxy_error"
  | "malformed"
  | "network"
  | "timeout"

type Duo = { b: string; t: string }

/**
 * UI copy (2026-12-10, widget i18n wave 3). EN is byte-identical to the pre-i18n literals; FR/ES/DE
 * render inside localized posts. Server prose (check labels, evidence, fixes, pillar labels, level
 * name, next-level lines, bot labels/notes) is NOT translated here: the request sends `lang` and
 * the backend localizes it.
 */
type ScannerCopy = {
  errors: Record<ErrorCode, string>
  state: Record<CheckState, string>
  types: Record<BotType, string>
  band: Record<Tone, string>
  staged: [string, string, string, string, string]
  num: (n: number) => string
  siteUrl: string
  placeholder: string
  scanning: string
  tryAgainIn: (n: number) => string
  runFull: string
  tryLabel: string
  formNote: string
  cooldownTitle: string
  cooldownBody: (n: number) => string
  secs: (n: number) => string
  crawlerBelow: string
  crawlerFailed: string
  timeoutTitle: string
  timeoutBody: string
  crawlerAccess: string
  robotsNotFound: string
  robotsChecked: string
  crawlerClean: string
  crawlerSome: (n: number) => string
  nAllowed: (n: number) => string
  nBlocked: (n: number) => string
  showAllowed: (n: number) => string
  ok: string
  mayIgnore: string
  robotsNote: string
  robotsLink: string
  accessBlocked: string
  blockedTitle: string
  blockedBody: string
  levelKicker: string
  levelOf: (n: number) => string
  levelAria: (n: number | null) => string
  levelCapped: string
  levelProvisional: string
  nextLevel: string
  scoreKicker: string
  grade: (g: string) => string
  scoredChecks: (n: number) => string
  notRateable: string
  notRateableBody: string
  bandNote: string
  lowConfidence: (pct: number) => string
  pillarsKicker: string
  liveProbe: string
  probeNote: string
  fixFirst: string
  pts: (n: number) => string
  fixLabel: string
  noFixes: string
  surfacesTitle: string
  surfacesSub: string
  surfacesBody: string
  honestyTitle: string
  honesty: [Duo, Duo, Duo]
  midBlocked: (n: number) => string
  midGaps: string
  midBody: string
  midCta: string
}

const nf = (l: WidgetLocale) => (n: number) => n.toLocaleString(NUMBER_LOCALE[l])
const frN = nf("fr")
const esN = nf("es")
const deN = nf("de")

const COPY: L10n<ScannerCopy> = l10n({
  en: {
    errors: {
      invalid_url: "That does not look like a valid URL. Try a domain like example.com.",
      url_required: "Enter a URL to scan.",
      url_too_long: "That URL is too long.",
      host_not_allowed: "We cannot reach that host. It may be internal, private, or unresolvable.",
      ssrf_blocked: "We cannot scan that address. Public http and https URLs only.",
      fetch_failed: "We could not reach that site. Check the domain and try again.",
      robots_unreachable: "We reached the site but its robots.txt returned a server error, so crawler access cannot be read right now.",
      target_throttled: "That domain has been scanned a lot recently. Try again shortly.",
      registry_unavailable: "Our crawler registry is briefly unavailable. Try again in a moment.",
      internal_error: "Something went wrong on our end. Try again in a moment.",
      proxy_error: "The scanner returned an unexpected response. Try again in a moment.",
      malformed: "The scanner returned a result we could not read. Try again in a moment.",
      network: "The network dropped before the result came back. Try again.",
      // The scan's own timeout has a dedicated panel; this covers the crawler call,
      // which would otherwise fall through to the generic internal_error copy.
      timeout: "The crawler check took too long to answer. It may still be completing on our side; try again in a minute.",
    },
    state: { pass: "Pass", warn: "Warn", fail: "Fix", info: "Info", not_applicable: "N/A", unverifiable: "Couldn't verify" },
    types: { search: "AI search", training: "Model training", userQuery: "User-prompted fetch", other: "Other" },
    // Same strings as scoreBand() in lib/agent-readiness-scan.ts, keyed by its tone.
    band: { bad: "Mostly invisible to AI", mid: "Inconsistent", good: "Dominant in AI answers" },
    staged: [
      "Fetching robots.txt, sitemap and the raw HTML.",
      "Re-fetching the page as six AI crawler user agents, from our server.",
      "Rendering the page in a real browser, the way a headless agent would.",
      "Scoring structured data, entity clarity and citability signals.",
      "Still working. Deep scans on large or slow sites can take up to 90 seconds.",
    ],
    num: (n) => String(n),
    siteUrl: "Site URL",
    placeholder: "yourdomain.com",
    scanning: "Scanning",
    tryAgainIn: (n) => `Try again in ${n}s`,
    runFull: "Run the full scan",
    tryLabel: "Try:",
    formNote:
      "The full scan runs server-side and takes 30 to 90 seconds: it fetches your site as six AI crawlers, renders it in a real browser, and checks robots against 34 known AI bots. Free, no sign-up.",
    cooldownTitle: "You have hit the free scan limit.",
    cooldownBody: (n) =>
      `The scanner allows a burst of scans per IP so one visitor cannot monopolise it. Your URL is still in the box. Try again in ${n} seconds.`,
    secs: (n) => `${n}s`,
    crawlerBelow: "Crawler access is below already. The scored report follows when the deep scan finishes.",
    crawlerFailed: "Crawler access could not be checked:",
    timeoutTitle: "We stopped waiting after 100 seconds.",
    timeoutBody:
      "The scan may still be completing on our side. Give it a minute before you run it again, so you are not queueing a second scan on top of the first.",
    crawlerAccess: "Crawler access",
    robotsNotFound: "robots.txt not found",
    robotsChecked: "robots.txt checked",
    crawlerClean: "AI crawlers allowed by robots.txt. Nothing is blocked at the robots layer.",
    crawlerSome: (n) => `AI crawlers allowed by robots.txt. ${n} are disallowed for your homepage.`,
    nAllowed: (n) => `${n} allowed`,
    nBlocked: (n) => `${n} blocked`,
    showAllowed: (n) => `${n} allowed by robots.txt, show all`,
    ok: "OK",
    mayIgnore: "may ignore robots",
    robotsNote:
      "robots.txt is permission, not proof. A crawler it allows can still be stopped by a WAF or a 403, which is why the scored report below fetches your page as each crawler for real.",
    robotsLink: "See the full 34-bot breakdown",
    accessBlocked: "Access blocked",
    blockedTitle: "Your site blocked our scanner, so it very likely blocks AI crawlers too.",
    blockedBody:
      "We could not fetch enough of the site to score it honestly, so we are not going to invent a number. A bot-protection rule, a WAF, or a 403 on non-browser user agents is the usual cause. Fix the access layer first, then re-run this scan.",
    levelKicker: "Agent readiness level",
    levelOf: (n) => `Level ${n} of 4`,
    levelAria: (n) => `Readiness level ${n} of 4`,
    levelCapped: "This level is capped: a failing prerequisite holds it below what the rest of your signals would earn.",
    levelProvisional: "Treat this level as provisional. Part of the scan could not be verified on this run.",
    nextLevel: "Next level",
    scoreKicker: "Readiness score",
    grade: (g) => `Grade ${g}`,
    scoredChecks: (n) => `${n} scored checks`,
    notRateable: "Not rateable",
    notRateableBody:
      "Too little of the site could be verified to publish a score. That is a real finding, not a zero: an unscoreable site is usually one AI crawlers cannot read either.",
    bandNote: "Bands are the same ones the paid tracker uses, so this number is comparable to your scans there.",
    lowConfidence: (p) =>
      `Low confidence: only ${p}% of the applicable checks could be verified on this run, so read the score as indicative and re-run it later.`,
    pillarsKicker: "Where the points came from",
    liveProbe: "live probe",
    probeNote:
      "This is an actual request sent from our server with each bot user agent, so it catches WAF and 403 blocks that a robots.txt reading cannot see.",
    fixFirst: "Fix these first",
    pts: (n) => `${n} pts`,
    fixLabel: "Fix:",
    noFixes:
      "Nothing failed or warned with a fix attached. The plumbing is not what is holding this site back, which means any visibility gap is a content and authority problem.",
    surfacesTitle: "Agent surfaces",
    surfacesSub: "· detected, not scored",
    surfacesBody:
      "Emerging conventions that let agents call you rather than just read you. Almost no site implements them yet, so they never move your score.",
    honestyTitle: "What this proves, and what it does not",
    honesty: [
      { b: "It measures readability, not citations.", t: "A perfect score says agents can read you. Whether they quote you is a content and authority question." },
      { b: "It is a point-in-time result.", t: "Robots rules, WAF rules and rendering all change. Re-run it after any infrastructure change." },
      { b: "The probe comes from our IP.", t: "Sites that allowlist crawlers by IP rather than user agent may behave differently for the real bots." },
    ],
    midBlocked: (n) => `${n} AI crawlers cannot read your site. See what AI actually says about you.`,
    midGaps: "You have gaps agents can feel. See what AI actually says about you.",
    midBody:
      "This scan tells you whether AI can read your site. It cannot tell you whether ChatGPT, Perplexity, Gemini, Claude, AI Overviews or Bing mention you when a buyer asks. That takes running the prompts.",
    midCta: "Get your AI Visibility Snapshot",
  },
  fr: {
    errors: {
      invalid_url: "Cette URL ne semble pas valide. Essayez un domaine comme example.com.",
      url_required: "Saisissez une URL à analyser.",
      url_too_long: "Cette URL est trop longue.",
      host_not_allowed: "Impossible de joindre cet hôte. Il est peut-être interne, privé ou introuvable.",
      ssrf_blocked: "Impossible d'analyser cette adresse. Uniquement des URL publiques en http et https.",
      fetch_failed: "Impossible de joindre ce site. Vérifiez le domaine et réessayez.",
      robots_unreachable: "Le site répond, mais son robots.txt renvoie une erreur serveur : l'accès des robots IA ne peut pas être lu pour l'instant.",
      target_throttled: "Ce domaine a été analysé très souvent ces derniers temps. Réessayez dans quelques instants.",
      registry_unavailable: "Notre registre de robots IA est momentanément indisponible. Réessayez dans un instant.",
      internal_error: "Une erreur s'est produite de notre côté. Réessayez dans un instant.",
      proxy_error: "Le scanner a renvoyé une réponse inattendue. Réessayez dans un instant.",
      malformed: "Le scanner a renvoyé un résultat illisible. Réessayez dans un instant.",
      network: "La connexion a été coupée avant l'arrivée du résultat. Réessayez.",
      timeout: "La vérification des robots IA a pris trop de temps. Elle est peut-être encore en cours de notre côté ; réessayez dans une minute.",
    },
    state: { pass: "Validé", warn: "À surveiller", fail: "À corriger", info: "Info", not_applicable: "Non applicable", unverifiable: "Non vérifié" },
    types: { search: "Recherche IA", training: "Entraînement de modèles", userQuery: "Récupération à la demande", other: "Autre" },
    band: { bad: "Quasi invisible pour l'IA", mid: "Irrégulier", good: "Dominant dans les réponses IA" },
    staged: [
      "Récupération du robots.txt, du sitemap et du HTML brut.",
      "Nouvelle récupération de la page avec six user agents de robots IA, depuis notre serveur.",
      "Rendu de la page dans un vrai navigateur, comme le ferait un agent headless.",
      "Notation des données structurées, de la clarté des entités et des signaux de citabilité.",
      "Toujours en cours. L'analyse approfondie d'un site volumineux ou lent peut prendre jusqu'à 90 secondes.",
    ],
    num: frN,
    siteUrl: "URL du site",
    placeholder: "votredomaine.com",
    scanning: "Analyse en cours",
    tryAgainIn: (n) => `Réessayez dans ${frN(n)} s`,
    runFull: "Lancer l'analyse complète",
    tryLabel: "Essayez :",
    formNote:
      "L'analyse complète tourne côté serveur et prend de 30 à 90 secondes : elle récupère votre site en simulant six robots IA, l'affiche dans un vrai navigateur et confronte le robots.txt à 34 robots IA connus. Gratuit, sans inscription.",
    cooldownTitle: "Vous avez atteint la limite d'analyses gratuites.",
    cooldownBody: (n) =>
      `Le scanner autorise une série limitée d'analyses par IP pour qu'aucun visiteur ne le monopolise. Votre URL est toujours dans le champ. Réessayez dans ${frN(n)} ${n > 1 ? "secondes" : "seconde"}.`,
    secs: (n) => `${frN(n)} s`,
    crawlerBelow: "L'accès des robots IA s'affiche déjà ci-dessous. Le rapport noté suivra à la fin de l'analyse approfondie.",
    crawlerFailed: "Impossible de vérifier l'accès des robots IA :",
    timeoutTitle: "Nous avons cessé d'attendre au bout de 100 secondes.",
    timeoutBody:
      "L'analyse est peut-être encore en cours de notre côté. Attendez une minute avant de la relancer, pour ne pas empiler une deuxième analyse sur la première.",
    crawlerAccess: "Accès des robots IA",
    robotsNotFound: "robots.txt introuvable",
    robotsChecked: "robots.txt vérifié",
    crawlerClean: "Robots IA autorisés par le robots.txt. Aucun blocage au niveau du robots.txt.",
    crawlerSome: (n) => `Robots IA autorisés par le robots.txt. ${frN(n)} ${n > 1 ? "sont interdits" : "est interdit"} sur votre page d'accueil.`,
    nAllowed: (n) => `${frN(n)} ${n > 1 ? "autorisés" : "autorisé"}`,
    nBlocked: (n) => `${frN(n)} ${n > 1 ? "bloqués" : "bloqué"}`,
    showAllowed: (n) => `${frN(n)} ${n > 1 ? "autorisés" : "autorisé"} par le robots.txt, tout afficher`,
    ok: "OK",
    mayIgnore: "peut ignorer le robots.txt",
    robotsNote:
      "Le robots.txt est une autorisation, pas une preuve. Un robot qu'il autorise peut encore être arrêté par un WAF ou un 403 : c'est pourquoi le rapport noté ci-dessous récupère réellement votre page avec chaque robot.",
    robotsLink: "Voir le détail des 34 robots",
    accessBlocked: "Accès bloqué",
    blockedTitle: "Votre site a bloqué notre scanner : il bloque donc très probablement aussi les robots IA.",
    blockedBody:
      "Nous n'avons pas pu récupérer assez de contenu du site pour le noter honnêtement, et nous n'allons pas inventer un chiffre. La cause habituelle : une règle anti-bots, un WAF ou un 403 sur les user agents autres que les navigateurs. Corrigez d'abord la couche d'accès, puis relancez l'analyse.",
    levelKicker: "Niveau de préparation aux agents IA",
    levelOf: (n) => `Niveau ${n} sur 4`,
    levelAria: (n) => `Niveau de préparation ${n} sur 4`,
    levelCapped: "Ce niveau est plafonné : un prérequis en échec le maintient sous ce que vos autres signaux lui vaudraient.",
    levelProvisional: "Considérez ce niveau comme provisoire. Une partie de l'analyse n'a pas pu être vérifiée lors de ce passage.",
    nextLevel: "Niveau suivant",
    scoreKicker: "Score de préparation",
    grade: (g) => `Note ${g}`,
    scoredChecks: (n) => `${frN(n)} ${n > 1 ? "contrôles notés" : "contrôle noté"}`,
    notRateable: "Non évaluable",
    notRateableBody:
      "Une trop faible part du site a pu être vérifiée pour publier un score. C'est un vrai constat, pas un zéro : un site impossible à noter est en général un site que les robots IA ne peuvent pas lire non plus.",
    bandNote: "Ces paliers sont les mêmes que dans l'outil de suivi payant : ce chiffre est donc comparable à vos analyses dans l'outil.",
    lowConfidence: (p) =>
      `Fiabilité faible : seuls ${frN(p)} % des contrôles applicables ont pu être vérifiés lors de ce passage. Prenez ce score comme indicatif et relancez l'analyse plus tard.`,
    pillarsKicker: "D'où viennent les points",
    liveProbe: "test en direct",
    probeNote:
      "Il s'agit d'une vraie requête envoyée depuis notre serveur avec le user agent de chaque bot : elle détecte les blocages WAF et 403 qu'une lecture du robots.txt ne voit pas.",
    fixFirst: "À corriger en priorité",
    pts: (n) => `${frN(n)} pts`,
    fixLabel: "Correctif :",
    noFixes:
      "Aucun contrôle en échec ou à surveiller avec un correctif associé. Ce n'est pas la technique qui freine ce site : tout déficit de visibilité est un problème de contenu et d'autorité.",
    surfacesTitle: "Interfaces pour agents",
    surfacesSub: "· détectées, non notées",
    surfacesBody:
      "Des conventions émergentes qui permettent aux agents d'interagir avec vous, pas seulement de vous lire. Presque aucun site ne les applique encore : elles ne changent donc jamais votre score.",
    honestyTitle: "Ce que ce résultat prouve, et ce qu'il ne prouve pas",
    honesty: [
      { b: "Il mesure la lisibilité, pas les citations.", t: "Un score parfait indique que les agents peuvent vous lire. Qu'ils vous citent est une question de contenu et d'autorité." },
      { b: "C'est un instantané.", t: "Règles robots, règles WAF et rendu évoluent. Relancez l'analyse après tout changement d'infrastructure." },
      { b: "Le test part de notre IP.", t: "Les sites qui autorisent les robots par IP plutôt que par user agent peuvent réagir autrement face aux vrais bots." },
    ],
    midBlocked: (n) =>
      `${frN(n)} ${n > 1 ? "robots IA ne peuvent pas" : "robot IA ne peut pas"} lire votre site. Découvrez ce que l'IA dit vraiment de vous.`,
    midGaps: "Votre site a des lacunes que les agents remarquent. Découvrez ce que l'IA dit vraiment de vous.",
    midBody:
      "Cette analyse vous dit si l'IA peut lire votre site. Elle ne vous dit pas si ChatGPT, Perplexity, Gemini, Claude, les Aperçus IA ou Bing vous mentionnent quand un acheteur pose une question. Pour cela, il faut exécuter les prompts.",
    midCta: "Obtenez votre AI Visibility Snapshot",
  },
  es: {
    errors: {
      invalid_url: "Esa URL no parece válida. Prueba con un dominio como example.com.",
      url_required: "Escribe una URL para analizar.",
      url_too_long: "Esa URL es demasiado larga.",
      host_not_allowed: "No podemos acceder a ese host. Puede ser interno, privado o imposible de resolver.",
      ssrf_blocked: "No podemos analizar esa dirección. Solo URL públicas http y https.",
      fetch_failed: "No pudimos acceder a ese sitio. Revisa el dominio e inténtalo de nuevo.",
      robots_unreachable: "Accedimos al sitio, pero su robots.txt devolvió un error del servidor, así que ahora mismo no se puede leer el acceso de los rastreadores.",
      target_throttled: "Ese dominio se analizó muchas veces hace poco. Inténtalo de nuevo en breve.",
      registry_unavailable: "Nuestro registro de rastreadores no está disponible por un momento. Inténtalo de nuevo en unos instantes.",
      internal_error: "Algo falló por nuestra parte. Inténtalo de nuevo en unos instantes.",
      proxy_error: "El escáner devolvió una respuesta inesperada. Inténtalo de nuevo en unos instantes.",
      malformed: "El escáner devolvió un resultado que no pudimos leer. Inténtalo de nuevo en unos instantes.",
      network: "La conexión se cortó antes de recibir el resultado. Inténtalo de nuevo.",
      timeout: "La comprobación de rastreadores tardó demasiado en responder. Puede que siga en curso por nuestra parte; inténtalo de nuevo en un minuto.",
    },
    state: { pass: "Correcto", warn: "Aviso", fail: "Corregir", info: "Info", not_applicable: "No aplica", unverifiable: "Sin verificar" },
    types: { search: "Búsqueda con IA", training: "Entrenamiento de modelos", userQuery: "Acceso a petición del usuario", other: "Otros" },
    band: { bad: "Casi invisible para la IA", mid: "Irregular", good: "Dominante en las respuestas de IA" },
    staged: [
      "Obteniendo el robots.txt, el sitemap y el HTML sin procesar.",
      "Volviendo a solicitar la página con los User-Agent de seis rastreadores de IA, desde nuestro servidor.",
      "Renderizando la página en un navegador real, como lo haría un agente headless.",
      "Puntuando datos estructurados, claridad de entidades y señales de citabilidad.",
      "Seguimos trabajando. El análisis profundo de sitios grandes o lentos puede tardar hasta 90 segundos.",
    ],
    num: esN,
    siteUrl: "URL del sitio",
    placeholder: "tudominio.com",
    scanning: "Analizando",
    tryAgainIn: (n) => `Reintenta en ${esN(n)} s`,
    runFull: "Ejecutar el análisis completo",
    tryLabel: "Prueba:",
    formNote:
      "El análisis completo se ejecuta en el servidor y tarda de 30 a 90 segundos: obtiene tu sitio como seis rastreadores de IA, lo renderiza en un navegador real y contrasta el robots.txt con 34 bots de IA conocidos. Gratis, sin registro.",
    cooldownTitle: "Alcanzaste el límite de análisis gratuitos.",
    cooldownBody: (n) =>
      `El escáner permite una serie limitada de análisis por IP para que ningún visitante lo acapare. Tu URL sigue en el campo. Inténtalo de nuevo en ${esN(n)} ${n === 1 ? "segundo" : "segundos"}.`,
    secs: (n) => `${esN(n)} s`,
    crawlerBelow: "El acceso de los rastreadores ya aparece abajo. El informe con puntuación llegará cuando termine el análisis profundo.",
    crawlerFailed: "No se pudo comprobar el acceso de los rastreadores:",
    timeoutTitle: "Dejamos de esperar a los 100 segundos.",
    timeoutBody:
      "Puede que el análisis siga en curso por nuestra parte. Espera un minuto antes de volver a ejecutarlo, para no poner en cola un segundo análisis encima del primero.",
    crawlerAccess: "Acceso de los rastreadores",
    robotsNotFound: "robots.txt no encontrado",
    robotsChecked: "robots.txt revisado",
    crawlerClean: "Rastreadores de IA permitidos por robots.txt. No hay nada bloqueado en robots.txt.",
    crawlerSome: (n) =>
      `Rastreadores de IA permitidos por robots.txt. ${esN(n)} ${n === 1 ? "tiene" : "tienen"} prohibida tu página de inicio.`,
    nAllowed: (n) => `${esN(n)} ${n === 1 ? "permitido" : "permitidos"}`,
    nBlocked: (n) => `${esN(n)} ${n === 1 ? "bloqueado" : "bloqueados"}`,
    showAllowed: (n) => `${esN(n)} ${n === 1 ? "permitido" : "permitidos"} por robots.txt, ver todos`,
    ok: "OK",
    mayIgnore: "puede ignorar robots.txt",
    robotsNote:
      "robots.txt es un permiso, no una prueba. Un rastreador permitido aún puede quedar frenado por un WAF o un 403; por eso el informe con puntuación de abajo accede realmente a tu página como cada rastreador.",
    robotsLink: "Ver el desglose de los 34 bots",
    accessBlocked: "Acceso bloqueado",
    blockedTitle: "Tu sitio bloqueó nuestro escáner, así que muy probablemente también bloquea a los rastreadores de IA.",
    blockedBody:
      "No pudimos obtener lo suficiente del sitio para puntuarlo con honestidad, así que no vamos a inventar una cifra. La causa habitual es una regla de protección contra bots, un WAF o un 403 para user agents que no son navegadores. Corrige primero la capa de acceso y vuelve a ejecutar este análisis.",
    levelKicker: "Nivel de preparación para agentes de IA",
    levelOf: (n) => `Nivel ${n} de 4`,
    levelAria: (n) => `Nivel de preparación ${n} de 4`,
    levelCapped: "Este nivel está limitado: un requisito previo que falla lo mantiene por debajo de lo que te darían el resto de tus señales.",
    levelProvisional: "Toma este nivel como provisional. Parte del análisis no se pudo verificar en esta ejecución.",
    nextLevel: "Siguiente nivel",
    scoreKicker: "Puntuación de preparación",
    grade: (g) => `Calificación ${g}`,
    scoredChecks: (n) => `${esN(n)} ${n === 1 ? "comprobación puntuada" : "comprobaciones puntuadas"}`,
    notRateable: "No evaluable",
    notRateableBody:
      "Se pudo verificar demasiado poco del sitio para publicar una puntuación. Es un hallazgo real, no un cero: un sitio que no se puede puntuar suele ser uno que los rastreadores de IA tampoco pueden leer.",
    bandNote: "Los rangos son los mismos que usa la herramienta de seguimiento de pago, así que esta cifra es comparable con tus análisis allí.",
    lowConfidence: (p) =>
      `Confianza baja: solo se pudo verificar el ${esN(p)} % de las comprobaciones aplicables en esta ejecución, así que toma la puntuación como orientativa y vuelve a ejecutar el análisis más tarde.`,
    pillarsKicker: "De dónde salen los puntos",
    liveProbe: "prueba en vivo",
    probeNote:
      "Es una solicitud real enviada desde nuestro servidor con el user agent de cada bot, así que detecta bloqueos de WAF y 403 que la lectura del robots.txt no puede ver.",
    fixFirst: "Corrige esto primero",
    pts: (n) => `${esN(n)} pts`,
    fixLabel: "Solución:",
    noFixes:
      "Nada ha fallado ni ha dado aviso con una solución asociada. Lo técnico no es lo que frena a este sitio, así que cualquier carencia de visibilidad es un problema de contenido y autoridad.",
    surfacesTitle: "Interfaces para agentes",
    surfacesSub: "· detectadas, sin puntuar",
    surfacesBody:
      "Convenciones emergentes que permiten a los agentes interactuar contigo en lugar de solo leerte. Casi ningún sitio las implementa todavía, así que nunca cambian tu puntuación.",
    honestyTitle: "Qué demuestra esto y qué no",
    honesty: [
      { b: "Mide la legibilidad, no las citas.", t: "Una puntuación perfecta indica que los agentes pueden leerte. Que te citen es una cuestión de contenido y autoridad." },
      { b: "Es un resultado puntual.", t: "Las reglas de robots, las del WAF y el renderizado cambian. Vuelve a ejecutarlo tras cualquier cambio de infraestructura." },
      { b: "La prueba sale de nuestra IP.", t: "Los sitios que permiten rastreadores por IP en lugar de por user agent pueden comportarse distinto con los bots reales." },
    ],
    midBlocked: (n) =>
      `${esN(n)} ${n === 1 ? "rastreador de IA no puede" : "rastreadores de IA no pueden"} leer tu sitio. Mira lo que la IA dice realmente de ti.`,
    midGaps: "Tu sitio tiene carencias que los agentes notan. Mira lo que la IA dice realmente de ti.",
    midBody:
      "Este análisis te dice si la IA puede leer tu sitio. No te dice si ChatGPT, Perplexity, Gemini, Claude, AI Overviews o Bing te mencionan cuando un comprador pregunta. Para eso hay que ejecutar los prompts.",
    midCta: "Consigue tu AI Visibility Snapshot",
  },
  de: {
    errors: {
      invalid_url: "Das sieht nicht nach einer gültigen URL aus. Versuch es mit einer Domain wie example.com.",
      url_required: "Gib eine URL zum Scannen ein.",
      url_too_long: "Diese URL ist zu lang.",
      host_not_allowed: "Wir erreichen diesen Host nicht. Er ist vielleicht intern, privat oder nicht auflösbar.",
      ssrf_blocked: "Diese Adresse können wir nicht scannen. Nur öffentliche http- und https-URLs.",
      fetch_failed: "Wir konnten die Website nicht erreichen. Prüfe die Domain und versuch es noch einmal.",
      robots_unreachable: "Die Website ist erreichbar, aber ihre robots.txt liefert einen Serverfehler. Der Crawler-Zugriff lässt sich gerade nicht auslesen.",
      target_throttled: "Diese Domain wurde zuletzt sehr oft gescannt. Versuch es gleich noch einmal.",
      registry_unavailable: "Unser Crawler-Verzeichnis ist kurz nicht verfügbar. Versuch es gleich noch einmal.",
      internal_error: "Bei uns ist etwas schiefgelaufen. Versuch es gleich noch einmal.",
      proxy_error: "Der Scanner hat eine unerwartete Antwort geliefert. Versuch es gleich noch einmal.",
      malformed: "Der Scanner hat ein Ergebnis geliefert, das wir nicht lesen konnten. Versuch es gleich noch einmal.",
      network: "Die Verbindung ist abgebrochen, bevor das Ergebnis ankam. Versuch es noch einmal.",
      timeout: "Der Crawler-Check hat zu lange gebraucht. Vielleicht läuft er bei uns noch; versuch es in einer Minute noch einmal.",
    },
    state: { pass: "Bestanden", warn: "Warnung", fail: "Beheben", info: "Info", not_applicable: "Entfällt", unverifiable: "Nicht verifiziert" },
    types: { search: "KI-Suche", training: "Modelltraining", userQuery: "Abruf auf Nutzeranfrage", other: "Sonstige" },
    band: { bad: "Für KI kaum sichtbar", mid: "Uneinheitlich", good: "Dominant in KI-Antworten" },
    staged: [
      "robots.txt, Sitemap und rohes HTML werden abgerufen.",
      "Die Seite wird von unserem Server erneut mit den User-Agents von sechs KI-Crawlern abgerufen.",
      "Die Seite wird in einem echten Browser gerendert, wie es ein Headless-Agent tun würde.",
      "Strukturierte Daten, Entitätsklarheit und Zitierbarkeits-Signale werden bewertet.",
      "Läuft noch. Tiefe Scans großer oder langsamer Websites können bis zu 90 Sekunden dauern.",
    ],
    num: deN,
    siteUrl: "Website-URL",
    placeholder: "deinedomain.de",
    scanning: "Scan läuft",
    tryAgainIn: (n) => `Erneut in ${deN(n)} s`,
    runFull: "Vollständigen Scan starten",
    tryLabel: "Beispiele:",
    formNote:
      "Der vollständige Scan läuft serverseitig und dauert 30 bis 90 Sekunden: Er ruft deine Website mit den User-Agents von sechs KI-Crawlern ab, rendert sie in einem echten Browser und prüft die robots.txt gegen 34 bekannte KI-Bots. Kostenlos, ohne Anmeldung.",
    cooldownTitle: "Du hast das Limit für kostenlose Scans erreicht.",
    cooldownBody: (n) =>
      `Der Scanner erlaubt pro IP nur eine begrenzte Zahl von Scans am Stück, damit niemand ihn blockiert. Deine URL steht noch im Feld. Versuch es in ${deN(n)} ${n === 1 ? "Sekunde" : "Sekunden"} noch einmal.`,
    secs: (n) => `${deN(n)} s`,
    crawlerBelow: "Der Crawler-Zugriff steht bereits unten. Der bewertete Bericht folgt, sobald der Tiefenscan fertig ist.",
    crawlerFailed: "Der Crawler-Zugriff konnte nicht geprüft werden:",
    timeoutTitle: "Nach 100 Sekunden haben wir aufgehört zu warten.",
    timeoutBody:
      "Der Scan läuft bei uns vielleicht noch. Warte eine Minute, bevor du ihn erneut startest, damit sich kein zweiter Scan hinter den ersten reiht.",
    crawlerAccess: "Crawler-Zugriff",
    robotsNotFound: "robots.txt nicht gefunden",
    robotsChecked: "robots.txt geprüft",
    crawlerClean: "KI-Crawler laut robots.txt zugelassen. Auf robots.txt-Ebene ist nichts blockiert.",
    crawlerSome: (n) => `KI-Crawler laut robots.txt zugelassen. ${deN(n)} ${n === 1 ? "ist" : "sind"} für deine Startseite gesperrt.`,
    nAllowed: (n) => `${deN(n)} zugelassen`,
    nBlocked: (n) => `${deN(n)} blockiert`,
    showAllowed: (n) => `${deN(n)} von der robots.txt zugelassen, alle anzeigen`,
    ok: "OK",
    mayIgnore: "ignoriert robots.txt ggf.",
    robotsNote:
      "Die robots.txt ist eine Erlaubnis, kein Beweis. Ein zugelassener Crawler kann trotzdem an einer WAF oder einem 403 scheitern. Deshalb ruft der bewertete Bericht unten deine Seite tatsächlich als jeder einzelne Crawler ab.",
    robotsLink: "Alle 34 Bots im Detail",
    accessBlocked: "Zugriff blockiert",
    blockedTitle: "Deine Website hat unseren Scanner blockiert, also blockiert sie sehr wahrscheinlich auch KI-Crawler.",
    blockedBody:
      "Wir konnten nicht genug von der Website abrufen, um sie ehrlich zu bewerten, also erfinden wir keine Zahl. Meist steckt eine Bot-Schutzregel, eine WAF oder ein 403 für Nicht-Browser-User-Agents dahinter. Behebe zuerst die Zugriffsprobleme und starte den Scan dann neu.",
    levelKicker: "Agent-Readiness-Stufe",
    levelOf: (n) => `Stufe ${n} von 4`,
    levelAria: (n) => `Readiness-Stufe ${n} von 4`,
    levelCapped: "Diese Stufe ist gedeckelt: Eine nicht erfüllte Voraussetzung hält sie unter dem, was deine übrigen Signale erreichen würden.",
    levelProvisional: "Betrachte diese Stufe als vorläufig. Ein Teil des Scans ließ sich in diesem Durchlauf nicht verifizieren.",
    nextLevel: "Nächste Stufe",
    scoreKicker: "Readiness-Score",
    grade: (g) => `Note ${g}`,
    scoredChecks: (n) => `${deN(n)} ${n === 1 ? "bewerteter Check" : "bewertete Checks"}`,
    notRateable: "Nicht bewertbar",
    notRateableBody:
      "Zu wenig von der Website ließ sich verifizieren, um einen Score zu veröffentlichen. Das ist ein echter Befund, keine Null: Eine Website, die sich nicht bewerten lässt, können meist auch KI-Crawler nicht lesen.",
    bandNote: "Die Bereiche sind dieselben wie im kostenpflichtigen Tracker, die Zahl ist also mit deinen Scans dort vergleichbar.",
    lowConfidence: (p) =>
      `Geringe Aussagekraft: Nur ${deN(p)} % der relevanten Checks ließen sich in diesem Durchlauf verifizieren. Lies den Score als Richtwert und starte den Scan später erneut.`,
    pillarsKicker: "Woher die Punkte kommen",
    liveProbe: "Live-Test",
    probeNote:
      "Das ist eine echte Anfrage von unserem Server mit dem User-Agent jedes Bots. So fallen WAF- und 403-Sperren auf, die ein Blick in die robots.txt nicht zeigt.",
    fixFirst: "Das zuerst beheben",
    pts: (n) => `${deN(n)} Pkt.`,
    fixLabel: "Lösung:",
    noFixes:
      "Kein Check hat einen Fehler oder eine Warnung mit Lösung ausgelöst. Die Technik bremst diese Website nicht aus: Fehlt es an KI-Sichtbarkeit, liegt das an Inhalten und Autorität.",
    surfacesTitle: "Agent-Schnittstellen",
    surfacesSub: "· erkannt, nicht bewertet",
    surfacesBody:
      "Neue Konventionen, mit denen Agenten dich aufrufen statt dich nur zu lesen. Kaum eine Website setzt sie bisher um, deshalb beeinflussen sie deinen Score nie.",
    honestyTitle: "Was das beweist und was nicht",
    honesty: [
      { b: "Der Scan misst Lesbarkeit, keine Zitate.", t: "Ein perfekter Score heißt: Agenten können dich lesen. Ob sie dich zitieren, ist eine Frage von Inhalt und Autorität." },
      { b: "Es ist eine Momentaufnahme.", t: "Robots-Regeln, WAF-Regeln und Rendering ändern sich. Starte den Scan nach jeder Infrastrukturänderung neu." },
      { b: "Der Test kommt von unserer IP.", t: "Websites, die Crawler per IP statt per User-Agent freigeben, verhalten sich bei den echten Bots womöglich anders." },
    ],
    midBlocked: (n) =>
      `${deN(n)} KI-Crawler ${n === 1 ? "kann" : "können"} deine Website nicht lesen. Sieh dir an, was KI wirklich über dich sagt.`,
    midGaps: "Deine Website hat Lücken, die Agenten bemerken. Sieh dir an, was KI wirklich über dich sagt.",
    midBody:
      "Dieser Scan zeigt dir, ob KI deine Website lesen kann. Er zeigt nicht, ob ChatGPT, Perplexity, Gemini, Claude, AI Overviews oder Bing dich erwähnen, wenn ein Käufer fragt. Dafür musst du die Prompts tatsächlich ausführen.",
    midCta: "Hol dir deinen AI Visibility Snapshot",
  },
})

/** Same lookup + fallback as the pre-i18n ERROR_COPY[code] ?? ERROR_COPY.internal_error. */
function errorText(c: ScannerCopy, code: string | null): string {
  return (c.errors as Record<string, string>)[code ?? "internal_error"] ?? c.errors.internal_error
}

const STATE_META: Record<CheckState, { dot: string; chip: string }> = {
  pass: { dot: "bg-[color:var(--accent)]", chip: "bg-[color:var(--pass-bg)] text-[color:var(--accent)] border-[color:var(--line-lime)]" },
  warn: { dot: "bg-[color:var(--warn)]", chip: "bg-[color:var(--warn-bg)] text-[color:var(--warn)] border-[color:var(--warn-line)]" },
  fail: { dot: "bg-[color:var(--fail)]", chip: "bg-[color:var(--fail-bg)] text-[color:var(--fail)] border-[color:var(--fail-line)]" },
  info: { dot: "bg-[color:var(--subtle)]", chip: "bg-[color:var(--surface-2)] text-[color:var(--muted)] border-[color:var(--line-strong)]" },
  not_applicable: { dot: "bg-[color:var(--subtle)]", chip: "bg-[color:var(--surface-2)] text-[color:var(--muted)] border-[color:var(--line-strong)]" },
  // Deliberately distinct from N/A: the check applies here, we just could not
  // confirm it on this run. Gray-amber reads as "unresolved", not "excused".
  unverifiable: {
    dot: "bg-[color:var(--subtle)]",
    chip: "bg-[color:var(--surface-2)] text-[color:var(--text)] border-[color:var(--line-strong)]",
  },
}

const TYPE_ORDER: BotType[] = ["search", "userQuery", "training", "other"]

const TONE_TEXT: Record<Tone, string> = {
  bad: "text-[color:var(--fail)]",
  mid: "text-[color:var(--warn)]",
  good: "text-[color:var(--accent)]",
}

const TONE_BAR: Record<Tone, string> = {
  bad: "bg-[color:var(--fail)]",
  mid: "bg-[color:var(--warn)]",
  good: "bg-[color:var(--accent)]",
}

const TONE_PANEL: Record<Tone, string> = {
  bad: "border-[color:var(--fail-line)] bg-[color:var(--fail-bg)]",
  mid: "border-[color:var(--warn-line)] bg-[color:var(--warn-bg)]",
  good: "border-[color:var(--line-lime)] bg-[color:var(--pass-bg)]",
}

const LEVEL_STEPS = [0, 1, 2, 3, 4]

const EXAMPLES = [
  { label: "stripe docs", url: "https://docs.stripe.com" },
  { label: "cloudflare", url: "https://developers.cloudflare.com" },
  { label: "nytimes.com", url: "https://www.nytimes.com" },
]

const SCAN_TIMEOUT_MS = 100_000
const CRAWLER_TIMEOUT_MS = 45_000

function stagedCopy(c: ScannerCopy, elapsed: number): string {
  if (elapsed < 10) return c.staged[0]
  if (elapsed < 25) return c.staged[1]
  if (elapsed < 45) return c.staged[2]
  if (elapsed < 70) return c.staged[3]
  return c.staged[4]
}

/* ─────────────────────────── widget ─────────────────────────── */

type Phase = "idle" | "running" | "settled"
type Slot<T> = { status: "pending" | "ok" | "error" | "timeout"; data: T | null; error: string | null }

const PENDING = { status: "pending", data: null, error: null } as const

export function AgentReadinessScannerWidget() {
  const toolPlacement = useToolPlacement()
  const wl = useWidgetLocale()
  const c = COPY[wl]
  const [url, setUrl] = useState("")
  const [phase, setPhase] = useState<Phase>("idle")
  const [scan, setScan] = useState<Slot<ScanData>>({ ...PENDING })
  const [crawlers, setCrawlers] = useState<Slot<CrawlerData>>({ ...PENDING })
  const [formError, setFormError] = useState<string | null>(null)
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [nowTs, setNowTs] = useState<number>(() => Date.now())

  const reqIdRef = useRef(0)
  const [lastTarget, setLastTarget] = useState("")
  const controllersRef = useRef<AbortController[]>([])

  // One ticker drives both the staged elapsed copy and the 429 cooldown counter.
  useEffect(() => {
    if (phase !== "running" && cooldownUntil === null) return
    const id = setInterval(() => setNowTs(Date.now()), 1000)
    return () => clearInterval(id)
  }, [phase, cooldownUntil])

  useEffect(() => {
    if (cooldownUntil !== null && nowTs >= cooldownUntil) setCooldownUntil(null)
  }, [nowTs, cooldownUntil])

  // Abort anything still in flight if the visitor navigates away mid-scan.
  useEffect(() => () => controllersRef.current.forEach((c) => c.abort()), [])

  const elapsed = startedAt === null ? 0 : Math.max(0, Math.floor((nowTs - startedAt) / 1000))
  const cooldownLeft = cooldownUntil === null ? 0 : Math.max(0, Math.ceil((cooldownUntil - nowTs) / 1000))
  const running = phase === "running"
  const submitDisabled = running || cooldownLeft > 0

  const runScan = useCallback(
    async (target: string) => {
      const value = target.trim()
      if (!value) {
        setFormError(c.errors.url_required)
        return
      }
      if (running || cooldownLeft > 0) return

      // New run: abandon the previous one and invalidate its responses.
      controllersRef.current.forEach((ctl) => ctl.abort())
      const myId = ++reqIdRef.current
      const scanCtl = new AbortController()
      const crawlCtl = new AbortController()
      controllersRef.current = [scanCtl, crawlCtl]

      setFormError(null)
      setScan({ ...PENDING })
      setCrawlers({ ...PENDING })
      setPhase("running")
      setStartedAt(Date.now())
      setNowTs(Date.now())

      const fresh = () => reqIdRef.current === myId

      /** Shared transport: form-encoded POST, JSON parse guarded, 429 branched. */
      async function post(
        path: string,
        ctl: AbortController,
        timeoutMs: number,
      ): Promise<{ ok: true; json: unknown } | { ok: false; code: string; retryAfter?: number }> {
        const timer = setTimeout(() => ctl.abort(), timeoutMs)
        try {
          const res = await fetch(path, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ url: value, lang: wl }).toString(),
            signal: ctl.signal,
          })
          let json: unknown = null
          let parsed = true
          try {
            json = await res.json()
          } catch {
            parsed = false
          }
          const errCode = isObj(json) && typeof json.error === "string" ? json.error : null

          if (res.status === 429 || errCode === "rate_limited") {
            const header = Number(res.headers.get("Retry-After"))
            const fromBody = isObj(json) ? num(json.retry_after, 0) : 0
            const retryAfter = Number.isFinite(header) && header > 0 ? header : fromBody
            return { ok: false, code: "rate_limited", retryAfter: retryAfter > 0 ? Math.min(retryAfter, 3600) : 60 }
          }
          if (!parsed) return { ok: false, code: "proxy_error" }
          if (errCode) return { ok: false, code: errCode }
          if (!res.ok) return { ok: false, code: "internal_error" }
          return { ok: true, json }
        } catch (e) {
          const aborted = e instanceof DOMException && e.name === "AbortError"
          return { ok: false, code: aborted ? "timeout" : "network" }
        } finally {
          clearTimeout(timer)
        }
      }

      function applyRateLimit(retryAfter: number | undefined) {
        setCooldownUntil(Date.now() + (retryAfter && retryAfter > 0 ? retryAfter : 60) * 1000)
      }

      const crawlerRun = post("/api/ai_crawler_check.php", crawlCtl, CRAWLER_TIMEOUT_MS).then((r) => {
        if (!fresh()) return
        if (!r.ok) {
          if (r.code === "rate_limited") applyRateLimit(r.retryAfter)
          setCrawlers({ status: "error", data: null, error: r.code })
          return
        }
        const data = validateCrawlers(r.json)
        if (!data) {
          setCrawlers({ status: "error", data: null, error: "malformed" })
          return
        }
        setCrawlers({ status: "ok", data, error: null })
      })

      const scanRun = post("/index.php?action=agent_readiness_scan_v2", scanCtl, SCAN_TIMEOUT_MS).then((r) => {
        if (!fresh()) return
        if (!r.ok) {
          if (r.code === "rate_limited") applyRateLimit(r.retryAfter)
          setScan({ status: r.code === "timeout" ? "timeout" : "error", data: null, error: r.code })
          return
        }
        const data = validateScan(r.json)
        if (!data) {
          setScan({ status: "error", data: null, error: "malformed" })
          return
        }
        trackEvent("free_tool_used", { tool: "agent_readiness_scanner", ...toolPlacement })
        setScan({ status: "ok", data, error: null })
        setLastTarget(value) // the domain this result belongs to (Gemini r1: never set it before the result)
      })

      await Promise.allSettled([crawlerRun, scanRun])
      if (!fresh()) return
      setPhase("settled")
    },
    [running, cooldownLeft, toolPlacement, wl, c],
  )

  const scanData = scan.data
  const crawlerData = crawlers.data
  const showCta =
    (crawlerData !== null && crawlerData.blocked > 0) ||
    (scanData !== null && (scanData.overallScore < 71 || scanData.reportState === "access_blocked"))

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void runScan(url)
        }}
        className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-4 shadow-sm sm:p-5"
      >
        <label htmlFor="ars-url" className="sr-only">
          {c.siteUrl}
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="ars-url"
            type="text"
            inputMode="url"
            autoComplete="url"
            placeholder={c.placeholder}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={running}
            className="min-w-0 flex-1 rounded-[4px] border border-[color:var(--line-strong)] bg-[color:var(--bg)] px-4 py-3 text-[15px] text-[color:var(--white)] outline-none transition-colors placeholder:text-[color:var(--subtle)] focus:border-[color:var(--accent)] focus:ring-2 focus:ring-[color:var(--focus-ring)] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={submitDisabled}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[3px] bg-[color:var(--accent)] px-6 py-3 text-[15px] font-semibold text-[color:var(--accent-ink)] transition-all hover:bg-[color:var(--accent-hover)] active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {running ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
                </svg>
                {c.scanning}
              </>
            ) : cooldownLeft > 0 ? (
              c.tryAgainIn(cooldownLeft)
            ) : (
              <>{c.runFull}<ToolArrow /></>
            )}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-[color:var(--muted)]">{c.tryLabel}</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex.url}
              type="button"
              disabled={submitDisabled}
              onClick={() => {
                setUrl(ex.url)
                void runScan(ex.url)
              }}
              className={`rounded-[3px] border border-[color:var(--line-strong)] px-3 py-1 font-mono text-[12px] text-[color:var(--muted)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] disabled:opacity-50 ${tk.chip}`}
            >
              {ex.label}
            </button>
          ))}
        </div>

        <p className="mt-3 text-[12px] leading-relaxed text-[color:var(--muted)]">
          {c.formNote}
        </p>
      </form>

      {formError && (
        <div className="mt-4 rounded-[4px] border border-[color:var(--fail-line)] bg-[color:var(--fail-bg)] px-4 py-3 text-[14px] text-[color:var(--fail)]">{formError}</div>
      )}

      {cooldownLeft > 0 && (
        <div className="mt-4 rounded-[4px] border border-[color:var(--warn-line)] bg-[color:var(--warn-bg)] px-4 py-3 text-[14px] text-[color:var(--warn)]">
          <span className="font-semibold">{c.cooldownTitle}</span> {c.cooldownBody(cooldownLeft)}
        </div>
      )}

      {/* Progress: staged copy while the long scan runs. */}
      {running && (
        <div className="mt-4 rounded-[4px] border border-[color:var(--line-strong)] bg-[color:var(--surface-2)] px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <p className="text-[13px] text-[color:var(--muted)]">{stagedCopy(c, elapsed)}</p>
            <span className="shrink-0 font-mono text-[12px] tabular-nums text-[color:var(--muted)]">{c.secs(elapsed)}</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-[color:var(--line-strong)]">
            <div
              className="h-full rounded-[3px] bg-[color:var(--accent)] transition-[width] duration-1000 ease-linear"
              style={{ width: `${clampPct((elapsed / 90) * 100)}%` }}
            />
          </div>
          {crawlers.status === "ok" && scan.status === "pending" && (
            <p className="mt-2 text-[12px] text-[color:var(--muted)]">
              {c.crawlerBelow}
            </p>
          )}
        </div>
      )}

      {/* Crawler access renders first, as soon as it lands. */}
      {crawlerData && <CrawlerCard data={crawlerData} />}

      {crawlers.status === "error" && (
        <div className="mt-4 rounded-[4px] border border-[color:var(--line-strong)] bg-[color:var(--surface-2)] px-4 py-3 text-[13px] text-[color:var(--muted)]">
          {c.crawlerFailed} {errorText(c, crawlers.error)}
        </div>
      )}

      {/* The scored report. */}
      {scanData && <ScanReport data={scanData} />}
      {scanData && (toolPlacement.placement === "article"
        ? <TrialBridge result={{ tool: "agent-readiness-scanner", host: lastTarget, score: scanData.overallScore }} />
        : <ToolResultCapture slug="agent-readiness-scanner" what="agent readiness report" />)}

      {scan.status === "timeout" && (
        <div className="mt-4 rounded-[4px] border border-[color:var(--warn-line)] bg-[color:var(--warn-bg)] px-4 py-3 text-[14px] leading-relaxed text-[color:var(--warn)]">
          <span className="font-semibold">{c.timeoutTitle}</span> {c.timeoutBody}
        </div>
      )}

      {scan.status === "error" && scan.error !== "rate_limited" && (
        <div className="mt-4 rounded-[4px] border border-[color:var(--fail-line)] bg-[color:var(--fail-bg)] px-4 py-3 text-[14px] text-[color:var(--fail)]">
          {errorText(c, scan.error)}
        </div>
      )}

      {showCta && phase === "settled" && <MidCta blocked={crawlerData?.blocked ?? 0} />}
    </div>
  )
}

/* ─────────────────────────── crawler card ─────────────────────────── */

function CrawlerCard({ data }: { data: CrawlerData }) {
  const blocked = data.bots.filter((b) => !b.allowed)
  const allowed = data.bots.filter((b) => b.allowed)
  const clean = data.blocked === 0
  const tone: Tone = clean ? "good" : data.allowed === 0 ? "bad" : "mid"
  const c = COPY[useWidgetLocale()]

  return (
    <div className="mt-6 space-y-4">
      <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">{c.crawlerAccess}</p>
          <span className="font-mono text-[11px] text-[color:var(--muted)]">{data.robotsPresent === false ? c.robotsNotFound : c.robotsChecked}</span>
        </div>
        <p className={`mt-2 text-3xl font-bold tracking-tight tabular-nums ${TONE_TEXT[tone]}`}>
          {data.allowed}
          <span className="text-lg font-semibold text-[color:var(--muted)]">/{data.total}</span>
        </p>
        <p className="mt-1 text-[13px] text-[color:var(--muted)]">
          {clean ? c.crawlerClean : c.crawlerSome(data.blocked)}
        </p>

        {blocked.length > 0 && (
          <ul className="mt-4 space-y-2.5">
            {blocked.map((b) => (
              <li
                key={b.ua}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[4px] border border-[color:var(--fail-line)] bg-[color:var(--fail-bg)] px-4 py-2.5"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-[color:var(--fail)]" aria-hidden="true" />
                <span className="text-[14px] font-semibold text-[color:var(--white)]">{b.label}</span>
                <span className="text-[12px] text-[color:var(--muted)]">
                  {b.platform} · {c.types[b.botType]}
                </span>
                {b.blockedBy && (
                  <code className="rounded bg-[color:var(--surface)] px-2 py-0.5 font-mono text-[11px] text-[color:var(--fail)] ring-1 ring-[color:var(--fail-line)]">
                    {b.blockedBy}
                  </code>
                )}
                {b.note && <span className="text-[11px] italic text-[color:var(--warn)]">{b.note}</span>}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TYPE_ORDER.map((t) => {
            const row = data.byType[t]
            if (!row || row.allowed + row.blocked === 0) return null
            return (
              <div key={t} className="rounded-[4px] border border-[color:var(--line)] bg-[color:var(--surface-2)] p-3">
                <p className="text-[12px] font-semibold text-[color:var(--text)]">{c.types[t]}</p>
                <p className="mt-1 font-mono text-[13px] tabular-nums text-[color:var(--muted)]">
                  <span className="text-[color:var(--accent)]">{c.nAllowed(row.allowed)}</span>
                  {row.blocked > 0 && <span className="text-[color:var(--fail)]"> · {c.nBlocked(row.blocked)}</span>}
                </p>
              </div>
            )
          })}
        </div>

        {allowed.length > 0 && (
          <details className="mt-4 rounded-[4px] border border-[color:var(--line)] bg-[color:var(--surface-2)] p-4">
            <summary className="cursor-pointer font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">
              {c.showAllowed(allowed.length)}
            </summary>
            <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {allowed.map((b) => (
                <div key={b.ua} className="flex items-center gap-2.5 text-[13px]">
                  <span className="font-mono text-[11px] font-semibold text-[color:var(--accent)]">{c.ok}</span>
                  <span className="text-[color:var(--text)]">{b.label}</span>
                  <span className="text-[11px] text-[color:var(--muted)]">{b.platform}</span>
                  {b.note && <span className="text-[11px] italic text-[color:var(--warn)]">· {c.mayIgnore}</span>}
                </div>
              ))}
            </div>
          </details>
        )}

        <p className="mt-4 text-[12px] leading-relaxed text-[color:var(--muted)]">
          {c.robotsNote}{" "}
          <Link href="/tools/ai-crawler-checker" className="font-semibold text-[color:var(--accent)] underline-offset-2 hover:underline">
            {c.robotsLink}
          </Link>
          .
        </p>
      </div>
    </div>
  )
}

/* ─────────────────────────── scored report ─────────────────────────── */

function ScanReport({ data }: { data: ScanData }) {
  const rateable = data.grade !== "NR" && data.reportState !== "access_blocked"
  const band = scoreBand(data.overallScore)
  const lowConfidence = data.reportState === "low_confidence" || data.confidence === "low"

  const fixes = topFixes(data.checks, 3)

  const crawlerCheck = data.checks.find((c) => c.id === "ai_crawler_access") ?? null
  const advancedChips = data.advanced.slice(0, 8)
  const c = COPY[useWidgetLocale()]

  return (
    <div className="mt-6 space-y-5">
      {data.reportState === "access_blocked" && (
        <div className="rounded-[8px] border border-[color:var(--fail-line)] bg-[color:var(--fail-bg)] p-5 sm:p-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--fail)]">{c.accessBlocked}</p>
          <h3 className="mt-2 text-lg font-bold tracking-tight text-[color:var(--white)]">
            {c.blockedTitle}
          </h3>
          <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--text)]">
            {c.blockedBody}
          </p>
        </div>
      )}

      {/* Hero: the readiness level is the headline, the score supports it. */}
      <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-6 sm:p-7">
        {data.readinessLevel !== null && data.readinessLevelName && (
          <>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--accent)]">{c.levelKicker}</p>
            <h3 className="mt-2 text-[clamp(1.4rem,3vw,2rem)] font-bold leading-tight tracking-tight text-[color:var(--white)]">
              {c.levelOf(data.readinessLevel)} · {data.readinessLevelName}
            </h3>
            <ol className="mt-4 flex items-center gap-1.5" aria-label={c.levelAria(data.readinessLevel)}>
              {LEVEL_STEPS.map((step) => {
                const reached = data.readinessLevel !== null && step <= data.readinessLevel
                return (
                  <li key={step} className="flex flex-1 flex-col items-center gap-1.5">
                    <span
                      className={`h-1.5 w-full rounded-full ${reached ? "bg-[color:var(--accent)]" : "bg-[color:var(--line-strong)]"}`}
                      aria-hidden="true"
                    />
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        step === data.readinessLevel ? "font-bold text-[color:var(--accent)]" : "text-[color:var(--muted)]"
                      }`}
                    >
                      {step}
                    </span>
                  </li>
                )
              })}
            </ol>
            {(data.readinessLevelCapped || !data.readinessLevelReliable) && (
              <p className="mt-3 rounded-[4px] border border-[color:var(--warn-line)] bg-[color:var(--warn-bg)] px-3 py-2 text-[12.5px] leading-relaxed text-[color:var(--warn)]">
                {data.readinessLevelCapped ? c.levelCapped : c.levelProvisional}
              </p>
            )}
            {data.nextLevelLines.length > 0 && (
              <div className="mt-4 rounded-[4px] border border-[color:var(--line)] bg-[color:var(--surface-2)] px-4 py-3">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">{c.nextLevel}</p>
                <ul className="mt-2 space-y-1.5">
                  {data.nextLevelLines.map((line, i) => (
                    <li key={i} className="text-[13px] leading-relaxed text-[color:var(--text)]">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="my-6 h-px bg-[color:var(--line-strong)]" />
          </>
        )}

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">{c.scoreKicker}</p>
            {rateable ? (
              <>
                <p className={`mt-2 text-5xl font-bold tracking-tight tabular-nums ${TONE_TEXT[band.tone]}`}>
                  {data.overallScore}
                  <span className="text-2xl text-[color:var(--muted)]">/100</span>
                </p>
                <p className="mt-1 text-[13px] text-[color:var(--muted)]">
                  {c.grade(data.grade)} · {c.band[band.tone]}
                  {data.scoredCheckCount > 0 && <> · {c.scoredChecks(data.scoredCheckCount)}</>}
                </p>
              </>
            ) : (
              <>
                <p className="mt-2 text-3xl font-bold tracking-tight text-[color:var(--muted)]">{c.notRateable}</p>
                <p className="mt-1 max-w-md text-[13px] leading-relaxed text-[color:var(--muted)]">
                  {c.notRateableBody}
                </p>
              </>
            )}
          </div>
          {rateable && (
            <div className={`rounded-[4px] border px-4 py-3 text-[13px] sm:max-w-[16rem] ${TONE_PANEL[band.tone]}`}>
              <span className="font-semibold">{c.band[band.tone]}.</span> {c.bandNote}
            </div>
          )}
        </div>

        {rateable && lowConfidence && (
          <p className="mt-4 rounded-[4px] border border-[color:var(--warn-line)] bg-[color:var(--warn-bg)] px-3 py-2 text-[12.5px] leading-relaxed text-[color:var(--warn)]">
            {c.lowConfidence(clampPct(data.coverageRatio * 100))}
          </p>
        )}
      </div>

      <CompactDetails tool="agent-readiness-scanner">
      {/* Pillars */}
      {data.pillars.length > 0 && (
        <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 sm:p-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">{c.pillarsKicker}</p>
          <ul className="mt-4 space-y-3.5">
            {data.pillars.map((p) => {
              const pct = p.max > 0 ? clampPct((p.score / p.max) * 100) : 0
              const tone: Tone = pct >= 80 ? "good" : pct >= 50 ? "mid" : "bad"
              return (
                <li key={p.id}>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[14px] font-semibold text-[color:var(--white)]">{p.label}</span>
                    <span className="font-mono text-[12px] tabular-nums text-[color:var(--muted)]">
                      {c.num(p.score)}/{c.num(p.max)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[color:var(--surface-2)]">
                    <div className={`h-full rounded-[3px] ${TONE_BAR[tone]}`} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* Live-probe evidence */}
      {crawlerCheck && (
        <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-[3px] border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                STATE_META[crawlerCheck.state].chip
              }`}
            >
              {c.state[crawlerCheck.state]}
            </span>
            <span className="text-[15px] font-semibold text-[color:var(--white)]">{crawlerCheck.label}</span>
            <span className="font-mono text-[11px] text-[color:var(--muted)]">{c.liveProbe}</span>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[color:var(--muted)]">{crawlerCheck.evidence}</p>
          {crawlerCheck.why && <p className="mt-1 text-[13px] leading-relaxed text-[color:var(--muted)]">{crawlerCheck.why}</p>}
          <p className="mt-2 text-[12px] leading-relaxed text-[color:var(--muted)]">
            {c.probeNote}
          </p>
        </div>
      )}

      {/* Top fixes */}
      {fixes.length > 0 ? (
        <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 sm:p-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">
            {c.fixFirst}
          </p>
          <ul className="mt-4 space-y-3">
            {fixes.map((f) => (
              <li key={f.id} className="rounded-[4px] border border-[color:var(--line)] bg-[color:var(--surface-2)] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-[3px] border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      STATE_META[f.state].chip
                    }`}
                  >
                    {c.state[f.state]}
                  </span>
                  <span className="text-[15px] font-semibold text-[color:var(--white)]">{f.label}</span>
                  <span className="font-mono text-[11px] tabular-nums text-[color:var(--muted)]">{c.pts(f.weight)}</span>
                </div>
                {f.evidence && <p className="mt-1.5 text-[13px] leading-relaxed text-[color:var(--muted)]">{f.evidence}</p>}
                <p className="mt-1.5 text-[13px] leading-relaxed text-[color:var(--white)]">
                  <span className="font-semibold">{c.fixLabel}</span> {f.fix}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        rateable && (
          <div className="rounded-[8px] border border-[color:var(--line-lime)] bg-[color:var(--pass-bg)] p-5 text-[13px] leading-relaxed text-[color:var(--accent)] sm:p-6">
            {c.noFixes}
          </div>
        )
      )}

      {/* Advanced, unscored */}
      {advancedChips.length > 0 && (
        <div className="rounded-[8px] border border-dashed border-[color:var(--line-strong)] bg-[color:var(--surface-2)] p-5 sm:p-6">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">
            {c.surfacesTitle} <span className="text-[color:var(--muted)]">{c.surfacesSub}</span>
          </p>
          <p className="mt-2 text-[12.5px] leading-relaxed text-[color:var(--muted)]">
            {c.surfacesBody}
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {advancedChips.map((a) => (
              <li
                key={a.id}
                className={`rounded-[3px] border px-3 py-1 text-[12px] ${STATE_META[a.state].chip}`}
                title={a.evidence}
              >
                <span className="font-semibold">{a.label}</span>
                <span className="opacity-70"> · {c.state[a.state]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Honesty panel */}
      <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface-2)] p-5 text-[13px] leading-relaxed text-[color:var(--text)]">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">
          {c.honestyTitle}
        </p>
        <ul className="mt-3 space-y-1.5">
          {c.honesty.map((h) => (
            <li key={h.b}>
              · <strong className="text-[color:var(--white)]">{h.b}</strong> {h.t}
            </li>
          ))}
        </ul>
      </div>
      </CompactDetails>
    </div>
  )
}

/* ─────────────────────────── contextual CTA ─────────────────────────── */

function MidCta({ blocked }: { blocked: number }) {
  const c = COPY[useWidgetLocale()]
  return (
    <div className={`mt-5 rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--code-bg)] p-6 sm:p-7 ${tk.bridgeIn}`}>
      <h3 className="text-lg font-bold tracking-tight text-white">
        {blocked > 0 ? c.midBlocked(blocked) : c.midGaps}
      </h3>
      <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--muted)]">
        {c.midBody}
      </p>
      <div className="mt-5">
        <Link
          href="/services/ai-seo-agency?utm_source=agent-readiness-scanner"
          prefetch={false}
          className="inline-flex items-center gap-2 rounded-[3px] bg-[color:var(--accent)] px-6 py-3 text-[15px] font-semibold text-[color:var(--accent-ink)] transition-colors hover:bg-[color:var(--accent-hover)]"
        >
          {c.midCta}
          <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 10h12m0 0-4-4m4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>
    </div>
  )
}

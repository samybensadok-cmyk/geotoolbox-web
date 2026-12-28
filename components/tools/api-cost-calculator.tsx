"use client"

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react"
import { bridgeBeacon } from "@/components/tools/bridge-beacon"
import { l10n, type L10n, type WidgetLocale } from "@/components/tools/widget-i18n"
import { trackEvent } from "@/lib/analytics"
import { siteConfig } from "@/lib/config"
import {
  API_COST_PRESETS,
  API_MODELS,
  UNPRICED_MODELS,
  WORKLOADS,
  type ApiCostPresetId,
  type ApiModel,
  type Workload,
  type WorkloadId,
} from "@/lib/api-cost-data"
import {
  LIMITS,
  cleanApiCostHost,
  costRow,
  parseWholeStrict,
  rankRows,
  vsBaseline,
  type BaselineDiff,
  type CostRow,
  type Exclusion,
} from "@/lib/api-cost-math"
import { apiCostAttributionRef } from "@/lib/api-cost-placements"
import s from "./api-cost-calculator.module.css"

const NUMBER_LOCALE: Record<WidgetLocale, string> = {
  en: "en-US",
  fr: "fr-FR",
  es: "es-ES",
  de: "de-DE",
}

type Copy = {
  exampleLabel: string
  support: string
  rag: string
  coding: string
  batch: string
  custom: string
  requests: string
  inTok: string
  outTok: string
  cache: string
  batchOn: string
  noStack: string
  invalid: string
  tooHigh: (max: string) => string
  showingLastValid: string
  estimateHeading: (oldestDate: string) => string
  zeroRequests: string
  zeroTokens: string
  noRanked: string
  cheapestOne: (m: string, c: string) => string
  cheapestTie: (ms: string, c: string) => string
  cheapestPeakNamed: (ms: string) => string
  monthly: string
  per1k: (c: string) => string
  per1kHypothetical: (c: string) => string
  offPeakSuffix: string
  less: (p: number, m: string) => string
  under1Less: (m: string) => string
  under1More: (m: string) => string
  over99Less: (m: string) => string
  more: (p: number, m: string) => string
  same: (m: string) => string
  baseline: string
  articleModel: string
  peakRange: (lo: string, hi: string) => string
  peakHint: (hi: string) => string
  rises: (i: string, o: string, d: string) => string
  longTier: string
  cacheNv: string
  batchRefTitle: string
  batchNv: string
  unpricedNotAnnounced: (m: string, sib: string) => string
  unpricedReview: (m: string, sib: string) => string
  exOld: (d: string) => string
  exDrift: string
  exInvalid: string
  exContextIn: (max: string) => string
  exContextOut: (max: string) => string
  exContextCombined: (max: string) => string
  exLong: string
  excludedHeading: string
  showPresetAll: (n: number) => string
  showCatalogAll: (n: number) => string
  showLess: string
  rates: string
  colModel: string
  colIn: string
  colCached: string
  colOut: string
  colNotes: string
  colChecked: string
  checked: (d: string) => string
  underReview: string
  confirmVendor: string
  flatLong: string
  longAbove: (at: string) => string
  longFrom: (at: string) => string
  batchOff: (pct: number) => string
  noBatch: string
  offPeakNote: string
  alibabaIntl: string
  unconfirmed: string
  subMill: string
  foot: string
  openNote: string
  bridgeTitleGeneral: string
  bridgeTitleDirect: string
  bridgeBody: string
  bridgeLabel: string
  bridgePlaceholder: string
  bridgeCta: string
  bridgeNote: string
  bridgeLang: string
  bridgeInvalid: string
  bridgeContinueNoSite: string
}

const COPY: L10n<Copy> = l10n({
  en: {
    exampleLabel: "Example workload",
    support: "Support chatbot",
    rag: "Document search (RAG)",
    coding: "Coding agent",
    batch: "Batch pipeline",
    custom: "Custom",
    requests: "Requests per month",
    inTok: "Input tokens per request",
    outTok: "Output tokens per request (thinking included)",
    cache: "Input read from cache (%)",
    batchOn: "Use Batch API",
    noStack: "Not combined with Batch",
    invalid: "Enter a whole number.",
    tooHigh: (max) => `Maximum allowed is ${max}.`,
    showingLastValid: "Results below reflect your last valid numbers.",
    estimateHeading: (d) => `Estimated monthly token cost (USD · oldest listed rate checked ${d})`,
    zeroRequests: "0 requests per month — estimated monthly spend is $0.",
    zeroTokens: "Enter at least 1 input or output token per request to compare models.",
    noRanked: "No models can be ranked for this workload. Check the notes and vendor links below.",
    cheapestOne: (m, c) => `Lowest estimated cost here: ${m} at ${c}/mo`,
    cheapestTie: (ms, c) => `Joint lowest estimated cost here: ${ms} at ${c}/mo`,
    cheapestPeakNamed: (ms) => ` (${ms} doubles during peak UTC hours)`,
    monthly: "/mo",
    per1k: (c) => `${c} / 1,000 req`,
    per1kHypothetical: (c) => `${c} / 1,000 req (unit rate)`,
    offPeakSuffix: " (off-peak)",
    less: (p, m) => `${p}% less than ${m}`,
    under1Less: (m) => `<1% less than ${m}`,
    under1More: (m) => `<1% more than ${m}`,
    over99Less: (m) => `>99% less than ${m}`,
    more: (p, m) => `${p}% more than ${m}`,
    same: (m) => `Same as ${m}`,
    baseline: "Baseline",
    articleModel: "This guide",
    peakRange: (lo, hi) => `${lo}–${hi}`,
    peakHint: (hi) => `Up to ${hi}/mo if all traffic runs in peak UTC hours`,
    rises: (i, o, d) => `Rises to ${i} / ${o} on ${d}`,
    longTier: "Long-prompt rate applied",
    cacheNv: "Cached rate unconfirmed: full input rate used",
    batchRefTitle: "Standard-rate reference (no confirmed Batch discount)",
    batchNv: "No Batch discount confirmed in our sources — shown at standard rate",
    unpricedNotAnnounced: (m, sib) => `${m}: API pricing not announced yet. ${sib} is the current live model below.`,
    unpricedReview: (m, sib) => `${m}: pricing under review. ${sib} is the verified live model below.`,
    exOld: (d) => `Not ranked: price last checked ${d}`,
    exDrift: "Not ranked: price under review",
    exInvalid: "Not ranked: pricing schedule unavailable",
    exContextIn: (max) => `Not ranked: exceeds ${max} input-token limit`,
    exContextOut: (max) => `Not ranked: exceeds ${max} output-token limit`,
    exContextCombined: (max) => `Not ranked: exceeds ${max} combined context window`,
    exLong: "Not ranked: long-prompt rate (>100K input) unconfirmed",
    excludedHeading: "Excluded from this ranking",
    showPresetAll: (n) => `Show all ${n} compared models`,
    showCatalogAll: (n) => `Compare all ${n} models`,
    showLess: "Show fewer models",
    rates: "Rates, assumptions, and check dates",
    colModel: "Model",
    colIn: "Input / 1M",
    colCached: "Cached / 1M",
    colOut: "Output / 1M",
    colNotes: "Notes",
    colChecked: "Verified",
    checked: (d) => `Checked ${d}`,
    underReview: "Under review",
    confirmVendor: "Confirm on vendor page",
    flatLong: "Flat up to 1M",
    longAbove: (at) => `Long tier > ${at}`,
    longFrom: (at) => `Long tier ≥ ${at}`,
    batchOff: (pct) => `Batch -${pct}%`,
    noBatch: "Batch unconfirmed",
    offPeakNote: "Off-peak rate (×2 peak UTC)",
    alibabaIntl: "International endpoint",
    unconfirmed: "Unconfirmed",
    subMill: "< $0.001",
    foot: "Estimated token costs in USD per 1M tokens from each maker's own standard API list price. Assumes identical token counts across models; real tokenization varies. Cache writes/storage, web search, tool fees, and taxes are excluded.",
    openNote: "Hosted prices on each maker's own API, not the cost of self-hosting GPUs.",
    bridgeTitleGeneral: "When buyers ask AI for recommendations, does your product come up?",
    bridgeTitleDirect: "You're comparing AI costs. Now see who AI recommends to your buyers.",
    bridgeBody: "Check whether ChatGPT, Google AI Overviews, and Gemini mention your business or your competitors across up to 5 buyer questions.",
    bridgeLabel: "Your website (optional)",
    bridgePlaceholder: "example.com",
    bridgeCta: "Start my free scan",
    bridgeNote: "Free · No card · Account required to see results",
    bridgeLang: "",
    bridgeInvalid: "Enter a domain like example.com, or continue without a website.",
    bridgeContinueNoSite: "Continue without a website →",
  },
  fr: {
    exampleLabel: "Exemple d'usage",
    support: "Chatbot de support",
    rag: "Recherche documentaire (RAG)",
    coding: "Agent de code",
    batch: "Traitement par lots",
    custom: "Personnalisé",
    requests: "Requêtes par mois",
    inTok: "Tokens d'entrée par requête",
    outTok: "Tokens de sortie par requête (réflexion comprise)",
    cache: "Entrée lue depuis le cache (%)",
    batchOn: "Utiliser l'API Batch",
    noStack: "Non cumulé avec Batch",
    invalid: "Saisissez un nombre entier.",
    tooHigh: (max) => `Le maximum autorisé est ${max}.`,
    showingLastValid: "Les résultats ci-dessous gardent vos derniers chiffres valides.",
    estimateHeading: (d) => `Coût mensuel estimé des tokens (USD · tarif le plus ancien vérifié le ${d})`,
    zeroRequests: "0 requête par mois — coût mensuel estimé : 0 $.",
    zeroTokens: "Indiquez au moins 1 token d'entrée ou de sortie par requête.",
    noRanked: "Aucun modèle ne peut être classé pour ce volume. Voir les notes et liens éditeurs ci-dessous.",
    cheapestOne: (m, c) => `Coût estimé le plus bas ici : ${m} à ${c}/mois`,
    cheapestTie: (ms, c) => `Coût estimé le plus bas ex æquo : ${ms} à ${c}/mois`,
    cheapestPeakNamed: (ms) => ` (${ms} double en heures pleines UTC)`,
    monthly: "/mois",
    per1k: (c) => `${c} / 1 000 req`,
    per1kHypothetical: (c) => `${c} / 1 000 req (tarif unitaire)`,
    offPeakSuffix: " (heures creuses)",
    less: (p, m) => `${p} % de moins que ${m}`,
    under1Less: (m) => `< 1 % de moins que ${m}`,
    under1More: (m) => `< 1 % de plus que ${m}`,
    over99Less: (m) => `> 99 % de moins que ${m}`,
    more: (p, m) => `${p} % de plus que ${m}`,
    same: (m) => `Identique à ${m}`,
    baseline: "Référence",
    articleModel: "Ce guide",
    peakRange: (lo, hi) => `${lo} – ${hi}`,
    peakHint: (hi) => `Jusqu'à ${hi}/mois si tout tourne en heures pleines UTC`,
    rises: (i, o, d) => `Passe à ${i} / ${o} le ${d}`,
    longTier: "Tarif prompts longs appliqué",
    cacheNv: "Tarif cache non confirmé : plein tarif d'entrée appliqué",
    batchRefTitle: "Référence au tarif standard (remise Batch non confirmée)",
    batchNv: "Aucune remise Batch confirmée dans nos sources — tarif standard affiché",
    unpricedNotAnnounced: (m, sib) => `${m} : tarif API non annoncé. ${sib} est le modèle disponible ci-dessous.`,
    unpricedReview: (m, sib) => `${m} : tarif en cours de vérification. ${sib} est le modèle vérifié ci-dessous.`,
    exOld: (d) => `Hors classement : dernière vérification le ${d}`,
    exDrift: "Hors classement : prix en cours de vérification",
    exInvalid: "Hors classement : grille tarifaire indisponible",
    exContextIn: (max) => `Hors classement : dépasse la limite de ${max} tokens d'entrée`,
    exContextOut: (max) => `Hors classement : dépasse la limite de ${max} tokens de sortie`,
    exContextCombined: (max) => `Hors classement : dépasse la fenêtre de ${max} tokens`,
    exLong: "Hors classement : tarif prompts longs (> 100K entrée) non confirmé",
    excludedHeading: "Hors de ce classement",
    showPresetAll: (n) => `Afficher les ${n} modèles comparés`,
    showCatalogAll: (n) => `Comparer les ${n} modèles`,
    showLess: "Afficher moins de modèles",
    rates: "Tarifs, hypothèses et dates de vérification",
    colModel: "Modèle",
    colIn: "Entrée / 1M",
    colCached: "Cache / 1M",
    colOut: "Sortie / 1M",
    colNotes: "Notes",
    colChecked: "Vérifié",
    checked: (d) => `Vérifié le ${d}`,
    underReview: "En vérification",
    confirmVendor: "Confirmer chez l'éditeur",
    flatLong: "Unique jusqu'à 1M",
    longAbove: (at) => `Palier long > ${at}`,
    longFrom: (at) => `Palier long ≥ ${at}`,
    batchOff: (pct) => `Batch -${pct} %`,
    noBatch: "Batch non confirmé",
    offPeakNote: "Tarif heures creuses (×2 heures pleines UTC)",
    alibabaIntl: "Point de terminaison international",
    unconfirmed: "Non confirmé",
    subMill: "< 0,001 $",
    foot: "Coûts estimés en USD par million de tokens selon les tarifs publics standard de chaque éditeur. Même volume de tokens pour chaque modèle ; la tokenisation réelle varie. Écriture et stockage du cache, recherche web, outils et taxes exclus.",
    openNote: "Tarifs sur l'API hébergée de chaque éditeur, hors coût d'auto-hébergement GPU.",
    bridgeTitleGeneral: "Quand vos acheteurs demandent conseil à l'IA, votre produit apparaît-il ?",
    bridgeTitleDirect: "Vous comparez les coûts d'API. Voyez maintenant qui l'IA recommande à vos acheteurs.",
    bridgeBody: "Vérifiez si ChatGPT, Google AI Overviews et Gemini citent votre entreprise ou vos concurrents sur 5 questions d'acheteurs maximum.",
    bridgeLabel: "Votre site web (facultatif)",
    bridgePlaceholder: "votre-site.fr",
    bridgeCta: "Lancer mon scan gratuit",
    bridgeNote: "Gratuit · Sans carte · Compte requis pour voir les résultats",
    bridgeLang: "La page du scan est en anglais.",
    bridgeInvalid: "Indiquez un domaine comme votre-site.fr, ou continuez sans site.",
    bridgeContinueNoSite: "Continuer sans site web →",
  },
  es: {
    exampleLabel: "Ejemplo de uso",
    support: "Chatbot de soporte",
    rag: "Búsqueda en documentos (RAG)",
    coding: "Agente de código",
    batch: "Procesamiento por lotes",
    custom: "Personalizado",
    requests: "Solicitudes al mes",
    inTok: "Tokens de entrada por solicitud",
    outTok: "Tokens de salida por solicitud (razonamiento incluido)",
    cache: "Entrada leída de caché (%)",
    batchOn: "Usar la API Batch",
    noStack: "No se combina con Batch",
    invalid: "Introduce un número entero.",
    tooHigh: (max) => `El máximo permitido es ${max}.`,
    showingLastValid: "Los resultados siguientes muestran tus últimas cifras válidas.",
    estimateHeading: (d) => `Coste mensual estimado de tokens (USD · tarifa más antigua revisada el ${d})`,
    zeroRequests: "0 solicitudes al mes — gasto mensual estimado: 0 $.",
    zeroTokens: "Introduce al menos 1 token de entrada o salida por solicitud.",
    noRanked: "No hay modelos clasificables para este volumen. Revisa las notas y enlaces oficiales abajo.",
    cheapestOne: (m, c) => `Coste estimado más bajo aquí: ${m} por ${c}/mes`,
    cheapestTie: (ms, c) => `Coste estimado más bajo empatado: ${ms} por ${c}/mes`,
    cheapestPeakNamed: (ms) => ` (${ms} duplica en horas punta UTC)`,
    monthly: "/mes",
    per1k: (c) => `${c} / 1000 sol.`,
    per1kHypothetical: (c) => `${c} / 1000 sol. (tarifa unitaria)`,
    offPeakSuffix: " (horas valle)",
    less: (p, m) => `${p} % menos que ${m}`,
    under1Less: (m) => `< 1 % menos que ${m}`,
    under1More: (m) => `< 1 % más que ${m}`,
    over99Less: (m) => `> 99 % menos que ${m}`,
    more: (p, m) => `${p} % más que ${m}`,
    same: (m) => `Igual que ${m}`,
    baseline: "Referencia",
    articleModel: "Esta guía",
    peakRange: (lo, hi) => `${lo} – ${hi}`,
    peakHint: (hi) => `Hasta ${hi}/mes si todo se ejecuta en horas punta UTC`,
    rises: (i, o, d) => `Sube a ${i} / ${o} el ${d}`,
    longTier: "Tarifa de prompts largos aplicada",
    cacheNv: "Precio de caché sin confirmar: se aplica la tarifa completa",
    batchRefTitle: "Referencia a tarifa estándar (sin descuento Batch confirmado)",
    batchNv: "Sin descuento Batch confirmado en nuestras fuentes — mostrado a tarifa estándar",
    unpricedNotAnnounced: (m, sib) => `${m}: precio de API aún no anunciado. ${sib} es el modelo activo abajo.`,
    unpricedReview: (m, sib) => `${m}: precio en revisión. ${sib} es el modelo verificado abajo.`,
    exOld: (d) => `Fuera del ranking: última revisión el ${d}`,
    exDrift: "Fuera del ranking: precio en revisión",
    exInvalid: "Fuera del ranking: tarifa no disponible",
    exContextIn: (max) => `Fuera del ranking: supera el límite de ${max} tokens de entrada`,
    exContextOut: (max) => `Fuera del ranking: supera el límite de ${max} tokens de salida`,
    exContextCombined: (max) => `Fuera del ranking: supera la ventana de ${max} tokens`,
    exLong: "Fuera del ranking: tarifa de prompts largos (>100K entrada) sin confirmar",
    excludedHeading: "Fuera de este ranking",
    showPresetAll: (n) => `Ver los ${n} modelos comparados`,
    showCatalogAll: (n) => `Comparar los ${n} modelos`,
    showLess: "Ver menos modelos",
    rates: "Tarifas, supuestos y fechas de revisión",
    colModel: "Modelo",
    colIn: "Entrada / 1M",
    colCached: "Caché / 1M",
    colOut: "Salida / 1M",
    colNotes: "Notas",
    colChecked: "Revisado",
    checked: (d) => `Revisado el ${d}`,
    underReview: "En revisión",
    confirmVendor: "Confirmar en el proveedor",
    flatLong: "Única hasta 1M",
    longAbove: (at) => `Tramo largo > ${at}`,
    longFrom: (at) => `Tramo largo ≥ ${at}`,
    batchOff: (pct) => `Batch -${pct} %`,
    noBatch: "Batch sin confirmar",
    offPeakNote: "Tarifa horas valle (×2 punta UTC)",
    alibabaIntl: "Endpoint internacional",
    unconfirmed: "Sin confirmar",
    subMill: "< 0,001 $",
    foot: "Costes estimados en USD por millón de tokens según la lista estándar de cada fabricante. Asume el mismo número de tokens en todos los modelos; el recuento real varía. No incluye escritura ni almacenamiento de caché, búsqueda web, herramientas ni impuestos.",
    openNote: "Tarifa en la API del fabricante, no el coste de ejecutar el modelo en GPUs propias.",
    bridgeTitleGeneral: "Cuando tus compradores piden recomendaciones a la IA, ¿aparece tu producto?",
    bridgeTitleDirect: "Estás comparando costes de API. Ahora mira a quién recomienda la IA a tus compradores.",
    bridgeBody: "Comprueba si ChatGPT, Google AI Overviews y Gemini mencionan tu negocio o a tus competidores en hasta 5 preguntas de compradores.",
    bridgeLabel: "Tu sitio web (opcional)",
    bridgePlaceholder: "tu-sitio.com",
    bridgeCta: "Iniciar mi escaneo gratis",
    bridgeNote: "Gratis · Sin tarjeta · Requiere cuenta para ver los resultados",
    bridgeLang: "La página del escaneo está en inglés.",
    bridgeInvalid: "Escribe un dominio como tu-sitio.com o continúa sin sitio web.",
    bridgeContinueNoSite: "Continuar sin sitio web →",
  },
  de: {
    exampleLabel: "Beispielszenario",
    support: "Support-Chatbot",
    rag: "Dokumentensuche (RAG)",
    coding: "Coding-Agent",
    batch: "Stapelverarbeitung",
    custom: "Eigene Werte",
    requests: "Anfragen pro Monat",
    inTok: "Input-Tokens pro Anfrage",
    outTok: "Output-Tokens pro Anfrage (inkl. Denkschritte)",
    cache: "Input aus dem Cache (%)",
    batchOn: "Batch-API nutzen",
    noStack: "Nicht mit Batch kombiniert",
    invalid: "Gib eine ganze Zahl ein.",
    tooHigh: (max) => `Maximal zulässig sind ${max}.`,
    showingLastValid: "Die Ergebnisse unten nutzen deine letzten gültigen Zahlen.",
    estimateHeading: (d) => `Geschätzte monatliche Token-Kosten (USD · ältester Prüfstand ${d})`,
    zeroRequests: "0 Anfragen pro Monat – geschätzte Monatskosten: 0 $.",
    zeroTokens: "Gib mindestens 1 Input- oder Output-Token pro Anfrage ein.",
    noRanked: "Für diese Eingabe kann kein Modell gewertet werden. Hinweise und Anbieter-Links stehen unten.",
    cheapestOne: (m, c) => `Niedrigste geschätzte Kosten hier: ${m} mit ${c}/Monat`,
    cheapestTie: (ms, c) => `Gleichauf am günstigsten hier: ${ms} mit ${c}/Monat`,
    cheapestPeakNamed: (ms) => ` (${ms} verdoppelt sich zu Spitzenzeiten UTC)`,
    monthly: "/Monat",
    per1k: (c) => `${c} / 1.000 Anfr.`,
    per1kHypothetical: (c) => `${c} / 1.000 Anfr. (Einheitspreis)`,
    offPeakSuffix: " (Nebenzeit)",
    less: (p, m) => `${p} % weniger als ${m}`,
    under1Less: (m) => `< 1 % weniger als ${m}`,
    under1More: (m) => `< 1 % mehr als ${m}`,
    over99Less: (m) => `> 99 % weniger als ${m}`,
    more: (p, m) => `${p} % mehr als ${m}`,
    same: (m) => `Gleich wie ${m}`,
    baseline: "Vergleichsbasis",
    articleModel: "Dieser Ratgeber",
    peakRange: (lo, hi) => `${lo} – ${hi}`,
    peakHint: (hi) => `Bis zu ${hi}/Monat bei reinem Spitzenzeit-Betrieb (UTC)`,
    rises: (i, o, d) => `Steigt am ${d} auf ${i} / ${o}`,
    longTier: "Tarif für lange Prompts aktiv",
    cacheNv: "Cache-Preis unbestätigt: voller Input-Preis angesetzt",
    batchRefTitle: "Referenz zum Standardpreis (kein bestätigter Batch-Rabatt)",
    batchNv: "Kein Batch-Rabatt in unseren Quellen bestätigt – Standardpreis angezeigt",
    unpricedNotAnnounced: (m, sib) => `${m}: API-Preise noch nicht angekündigt. ${sib} ist das aktuelle Live-Modell unten.`,
    unpricedReview: (m, sib) => `${m}: Preise in Prüfung. ${sib} ist das geprüfte Live-Modell unten.`,
    exOld: (d) => `Nicht gewertet: Preis zuletzt am ${d} geprüft`,
    exDrift: "Nicht gewertet: Preis in Prüfung",
    exInvalid: "Nicht gewertet: Preisplan nicht verfügbar",
    exContextIn: (max) => `Nicht gewertet: überschreitet ${max} Input-Tokens`,
    exContextOut: (max) => `Nicht gewertet: überschreitet ${max} Output-Tokens`,
    exContextCombined: (max) => `Nicht gewertet: überschreitet ${max} Gesamt-Kontext`,
    exLong: "Nicht gewertet: Preis für lange Prompts (> 100K Input) unbestätigt",
    excludedHeading: "Von diesem Ranking ausgeschlossen",
    showPresetAll: (n) => `Alle ${n} verglichenen Modelle anzeigen`,
    showCatalogAll: (n) => `Alle ${n} Modelle vergleichen`,
    showLess: "Weniger Modelle anzeigen",
    rates: "Preise, Annahmen und Prüfdaten",
    colModel: "Modell",
    colIn: "Input / 1M",
    colCached: "Cache / 1M",
    colOut: "Output / 1M",
    colNotes: "Hinweise",
    colChecked: "Geprüft",
    checked: (d) => `Geprüft am ${d}`,
    underReview: "In Prüfung",
    confirmVendor: "Beim Anbieter prüfen",
    flatLong: "Einheitlich bis 1M",
    longAbove: (at) => `Lang-Tarif über ${at}`,
    longFrom: (at) => `Lang-Tarif ab ${at}`,
    batchOff: (pct) => `Batch -${pct} %`,
    noBatch: "Batch unbestätigt",
    offPeakNote: "Nebenzeit-Tarif (×2 Spitzenzeit UTC)",
    alibabaIntl: "Internationaler Endpunkt",
    unconfirmed: "Unbestätigt",
    subMill: "< 0,001 $",
    foot: "Geschätzte Token-Kosten in USD pro 1 Mio. Tokens aus der Standard-API-Preisliste des Herstellers. Gleiche Tokenzahl je Modell angenommen; reale Tokenisierung weicht ab. Cache-Schreiben/-Speicher, Websuche, Tool-Gebühren und Steuern nicht enthalten.",
    openNote: "Gehostete API-Preise des Herstellers, nicht die Kosten für eigene GPUs.",
    bridgeTitleGeneral: "Wenn Käufer KI nach Empfehlungen fragen – taucht dein Produkt auf?",
    bridgeTitleDirect: "Du vergleichst KI-Kosten. Sieh jetzt, wen KI deinen Käufern empfiehlt.",
    bridgeBody: "Prüfe, ob ChatGPT, Google AI Overviews und Gemini dein Unternehmen oder Wettbewerber bei bis zu 5 Käuferfragen nennen.",
    bridgeLabel: "Deine Website (optional)",
    bridgePlaceholder: "deine-website.de",
    bridgeCta: "Kostenlosen Scan starten",
    bridgeNote: "Kostenlos · Ohne Karte · Konto für das Ergebnis nötig",
    bridgeLang: "Die Scan-Seite ist auf Englisch.",
    bridgeInvalid: "Gib eine Domain wie deine-website.de ein oder fahre ohne Website fort.",
    bridgeContinueNoSite: "Ohne Website fortfahren →",
  },
})

function fmtInt(n: number, locale: WidgetLocale): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[locale], { maximumFractionDigits: 0 }).format(n)
}

function fmtUsd(amount: number, locale: WidgetLocale, subMill: string): string {
  if (amount === 0) {
    return new Intl.NumberFormat(NUMBER_LOCALE[locale], {
      style: "currency",
      currency: "USD",
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: 0,
    }).format(0)
  }
  if (amount > 0 && amount < 0.001) return subMill
  const decimals = amount >= 100 ? 0 : amount >= 1 ? 2 : 3
  return new Intl.NumberFormat(NUMBER_LOCALE[locale], {
    style: "currency",
    currency: "USD",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount)
}

function fmtRate(rate: number, locale: WidgetLocale): string {
  const decimals = rate >= 1 ? 2 : rate >= 0.1 ? (Math.round(rate * 100) === rate * 100 ? 2 : 3) : 3
  return new Intl.NumberFormat(NUMBER_LOCALE[locale], {
    style: "currency",
    currency: "USD",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(rate)
}

function fmtDateUtc(iso: string, locale: WidgetLocale): string {
  const ms = Date.parse(`${iso}T00:00:00Z`)
  if (!Number.isFinite(ms)) return iso
  return new Intl.DateTimeFormat(NUMBER_LOCALE[locale], {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(ms))
}

export function buildFreeScanHref(locale: WidgetLocale, slug: string, rawSite: string): string {
  const host = cleanApiCostHost(rawSite)
  const ref = apiCostAttributionRef(locale, slug)
  const u = new URL(siteConfig.appFreeScanUrl, siteConfig.url)
  if (host) u.searchParams.set("site", host)
  u.searchParams.set("ref", ref)
  return `${u.pathname}${u.search}`
}

export type ApiCostCalculatorProps = {
  preset: ApiCostPresetId
  highlight?: string
  locale: WidgetLocale
  slug: string
  asOf: string
  drifted: readonly string[]
  unpricedMissing: readonly string[]
}

const CHIPS: readonly WorkloadId[] = ["support", "rag", "coding", "batch"]

export function ApiCostCalculator({
  preset,
  highlight,
  locale,
  slug,
  asOf,
  drifted,
  unpricedMissing,
}: ApiCostCalculatorProps) {
  const c = COPY[locale]
  const p = API_COST_PRESETS[preset]
  const idBase = useId()
  const modelById = useMemo(() => new Map<string, ApiModel>(API_MODELS.map((m) => [m.id, m])), [])

  const initialWorkload = WORKLOADS[p.workload]
  const [chip, setChip] = useState<WorkloadId | "custom">(p.workload)
  const [workload, setWorkload] = useState<Workload>(initialWorkload)
  const [rawReq, setRawReq] = useState(() => fmtInt(initialWorkload.requests, locale))
  const [rawIn, setRawIn] = useState(() => fmtInt(initialWorkload.inTok, locale))
  const [rawOut, setRawOut] = useState(() => fmtInt(initialWorkload.outTok, locale))
  const [rawCache, setRawCache] = useState(() => fmtInt(initialWorkload.cachePct, locale))
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<"requests" | "inTok" | "outTok" | "cachePct", string>>>({})
  const [expandedPreset, setExpandedPreset] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [today, setToday] = useState(asOf)
  const [liveSummary, setLiveSummary] = useState("")
  const [siteInput, setSiteInput] = useState("")
  const [siteError, setSiteError] = useState(false)

  const startedRef = useRef(false)
  const resultSentRef = useRef(false)
  const bridgeViewSentRef = useRef(false)
  const bridgeRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<number | null>(null)
  const userInteractedRef = useRef(false)

  // Keep UTC date fresh past midnight, on tab return, and on bfcache restore without SSR mismatch.
  useEffect(() => {
    let timer: number | null = null
    const syncDate = () => {
      const nowIso = new Date().toISOString().slice(0, 10)
      setToday((prev) => (nowIso > prev ? nowIso : prev))
      const now = Date.now()
      const nextUtcMidnight = Date.UTC(
        new Date(now).getUTCFullYear(),
        new Date(now).getUTCMonth(),
        new Date(now).getUTCDate() + 1,
        0,
        0,
        5
      )
      const waitMs = Math.max(5_000, nextUtcMidnight - now)
      if (timer !== null) window.clearTimeout(timer)
      timer = window.setTimeout(syncDate, waitMs)
    }
    syncDate()
    const onVis = () => {
      if (document.visibilityState === "visible") syncDate()
    }
    const onShow = () => syncDate()
    document.addEventListener("visibilitychange", onVis)
    window.addEventListener("pageshow", onShow)
    return () => {
      if (timer !== null) window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", onVis)
      window.removeEventListener("pageshow", onShow)
    }
  }, [asOf])

  // Bridge viewport beacon (`view`, once per mount).
  useEffect(() => {
    const el = bridgeRef.current
    if (!el || bridgeViewSentRef.current || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((x) => x.isIntersecting && x.intersectionRatio >= 0.45) && !bridgeViewSentRef.current) {
          bridgeViewSentRef.current = true
          bridgeBeacon("view", "api-cost-calculator", { locale, slug })
          io.disconnect()
        }
      },
      { threshold: [0.45] }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [locale, slug])

  const shownModels = useMemo(
    () => (showAll ? API_MODELS : API_MODELS.filter((m) => p.models.includes(m.id))),
    [showAll, p.models]
  )

  const oldestCheckedAt = useMemo(() => {
    const activeDates = shownModels.filter((m) => !drifted.includes(m.id)).map((m) => m.checkedAt).sort()
    return activeDates[0] ?? today
  }, [shownModels, drifted, today])

  const rows = useMemo(
    () => shownModels.map((m) => costRow(m, workload, today, drifted)),
    [shownModels, workload, today, drifted]
  )

  const { ranked, batchReferences, excluded, cheapestIds, cheapestPeakIds } = useMemo(
    () => rankRows(rows),
    [rows]
  )

  const baseRow = useMemo(() => rows.find((r) => r.id === p.baseline), [rows, p.baseline])
  const baseModel = modelById.get(p.baseline)
  const zeroRequests = workload.requests === 0
  const zeroTokens = workload.inTok === 0 && workload.outTok === 0
  const comparable = !zeroRequests && !zeroTokens && ranked.length >= 3
  const maxVisibleMonthly = useMemo(
    () => Math.max(0, ...ranked.map((r) => r.peakMonthly ?? r.monthly), ...batchReferences.map((r) => r.peakMonthly ?? r.monthly)),
    [ranked, batchReferences]
  )

  const summaryText = useMemo(() => {
    if (zeroRequests) return c.zeroRequests
    if (zeroTokens) return c.zeroTokens
    if (ranked.length === 0) return c.noRanked
    const names = cheapestIds.map((id) => modelById.get(id)?.name ?? id)
    const minStr = fmtUsd(ranked[0].monthly, locale, c.subMill)
    const baseText = names.length > 1 ? c.cheapestTie(names.join(" & "), minStr) : c.cheapestOne(names[0], minStr)
    if (cheapestPeakIds.length > 0) {
      const peakNames = cheapestPeakIds.map((id) => modelById.get(id)?.name ?? id).join(" & ")
      return `${baseText}${c.cheapestPeakNamed(peakNames)}`
    }
    return baseText
  }, [zeroRequests, zeroTokens, ranked, cheapestIds, cheapestPeakIds, modelById, locale, c])

  const activeErrorKeys = useMemo(
    () => Object.keys(fieldErrors).filter((k) => !(workload.batch && k === "cachePct")),
    [fieldErrors, workload.batch]
  )

  // Debounced aria-live summary + first user-triggered `result` beacon/GA4 event.
  useEffect(() => {
    if (!userInteractedRef.current) return
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current)
    debounceRef.current = window.setTimeout(() => {
      setLiveSummary(summaryText)
      if (!resultSentRef.current && activeErrorKeys.length === 0) {
        resultSentRef.current = true
        bridgeBeacon("result", "api-cost-calculator", { locale, slug })
        trackEvent("free_tool_used", {
          tool: "api_cost_calculator",
          placement: "article",
          article: slug,
          locale,
        })
      }
    }, 600)
    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current)
    }
  }, [summaryText, activeErrorKeys, locale, slug])

  function markStarted() {
    userInteractedRef.current = true
    if (!startedRef.current) {
      startedRef.current = true
      bridgeBeacon("start", "api-cost-calculator", { locale, slug })
    }
  }

  function selectChip(id: WorkloadId) {
    markStarted()
    const w = WORKLOADS[id]
    setChip(id)
    setWorkload(w)
    setRawReq(fmtInt(w.requests, locale))
    setRawIn(fmtInt(w.inTok, locale))
    setRawOut(fmtInt(w.outTok, locale))
    setRawCache(fmtInt(w.cachePct, locale))
    setFieldErrors({})
  }

  function handleNumericFocus(field: "requests" | "inTok" | "outTok" | "cachePct", raw: string, setter: (s: string) => void) {
    // Ungroup valid formatted numbers on focus so adding or deleting one digit never fails grouping rules.
    const parsed = parseWholeStrict(raw, LIMITS[field])
    if (parsed.ok) setter(String(parsed.value))
  }

  function handleNumericChange(
    field: "requests" | "inTok" | "outTok" | "cachePct",
    val: string,
    setter: (s: string) => void
  ) {
    markStarted()
    setChip("custom")
    setter(val)
    const max = LIMITS[field]
    const parsed = parseWholeStrict(val, max)
    if (parsed.ok) {
      setWorkload((prev) => ({ ...prev, [field]: parsed.value }))
      setFieldErrors((prev) => {
        if (!prev[field]) return prev
        const next = { ...prev }
        delete next[field]
        return next
      })
    } else {
      const msg = parsed.reason === "max" ? c.tooHigh(fmtInt(max, locale)) : c.invalid
      setFieldErrors((prev) => ({ ...prev, [field]: msg }))
    }
  }

  function handleNumericBlur(field: "requests" | "inTok" | "outTok" | "cachePct", raw: string, setter: (s: string) => void) {
    const parsed = parseWholeStrict(raw, LIMITS[field])
    if (parsed.ok) setter(fmtInt(parsed.value, locale))
  }

  function toggleBatch() {
    markStarted()
    setChip("custom")
    setWorkload((prev) => {
      const nextBatch = !prev.batch
      if (nextBatch) {
        // Clear any stale cache error when Batch disables the cache field.
        setFieldErrors((errs) => {
          if (!errs.cachePct) return errs
          const copy = { ...errs }
          delete copy.cachePct
          return copy
        })
      }
      return { ...prev, batch: nextBatch }
    })
  }

  function handleBridgeSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = siteInput.trim()
    if (trimmed.length > 0 && !cleanApiCostHost(trimmed)) {
      setSiteError(true)
      return
    }
    setSiteError(false)
    bridgeBeacon("click", "api-cost-calculator", { locale, slug })
    trackEvent("blog_cta_click", {
      placement: "api_cost_calculator",
      cta_target: "free-scan",
      article: slug,
      locale,
    })
    window.location.assign(buildFreeScanHref(locale, slug, trimmed))
  }

  function formatDiff(diff: BaselineDiff, baseName: string, isPeakVariable: boolean): string | null {
    let text: string | null = null
    if (diff.kind === "none") return null
    if (diff.kind === "same") text = c.same(baseName)
    else if (diff.kind === "under1") text = diff.dir === "less" ? c.under1Less(baseName) : c.under1More(baseName)
    else if (diff.kind === "over99less") text = c.over99Less(baseName)
    else text = diff.pct < 0 ? c.less(Math.abs(diff.pct), baseName) : c.more(diff.pct, baseName)
    return isPeakVariable ? `${text}${c.offPeakSuffix}` : text
  }

  function exclusionReason(row: CostRow, m: ApiModel): string {
    const ex: Exclusion | null = row.excluded
    if (ex === "drifted") return c.exDrift
    if (ex === "old") return c.exOld(fmtDateUtc(m.checkedAt, locale))
    if (ex === "invalidDate" || ex === "noStep") return c.exInvalid
    if (ex === "contextInput") return c.exContextIn(fmtInt(m.limits.maxInput ?? 0, locale))
    if (ex === "contextOutput") return c.exContextOut(fmtInt(m.limits.maxOutput ?? 0, locale))
    if (ex === "contextCombined") return c.exContextCombined(fmtInt(m.limits.maxCombined ?? 0, locale))
    return c.exLong
  }

  const unpricedEntry = p.unpriced ? UNPRICED_MODELS.find((u) => u.id === p.unpriced) : undefined
  const hasErrors = activeErrorKeys.length > 0

  const compactPriorityIds = useMemo(() => {
    const set = new Set(ranked.slice(0, 3).map((r) => r.id))
    if (highlight) set.add(highlight)
    return set
  }, [ranked, highlight])

  const hiddenOnCompactCount = useMemo(
    () => (showAll || expandedPreset ? 0 : ranked.filter((r) => !compactPriorityIds.has(r.id)).length),
    [showAll, expandedPreset, ranked, compactPriorityIds]
  )

  return (
    <div className={s.body}>
      {/* Workload preset chips */}
      <div className={s.chipsRow} role="group" aria-label={c.exampleLabel}>
        {CHIPS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={chip === id}
            className={`${s.chip} ${chip === id ? s.chipActive : ""}`}
            onClick={() => selectChip(id)}
          >
            {c[id]}
          </button>
        ))}
        {chip === "custom" && <span className={s.customTag}>{c.custom}</span>}
      </div>

      {/* Numeric inputs + Batch toggle */}
      <div className={s.inputsGrid}>
        <div className={s.field}>
          <label htmlFor={`${idBase}-req`} className={s.label}>
            {c.requests}
          </label>
          <input
            id={`${idBase}-req`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={rawReq}
            aria-invalid={Boolean(fieldErrors.requests) || undefined}
            aria-describedby={fieldErrors.requests ? `${idBase}-req-err` : undefined}
            className={`${s.input} ${fieldErrors.requests ? s.inputErr : ""}`}
            onFocus={() => handleNumericFocus("requests", rawReq, setRawReq)}
            onChange={(e) => handleNumericChange("requests", e.target.value, setRawReq)}
            onBlur={() => handleNumericBlur("requests", rawReq, setRawReq)}
          />
          <p id={`${idBase}-req-err`} className={s.fieldMsg} role={fieldErrors.requests ? "alert" : undefined}>
            {fieldErrors.requests ?? ""}
          </p>
        </div>

        <div className={s.field}>
          <label htmlFor={`${idBase}-in`} className={s.label}>
            {c.inTok}
          </label>
          <input
            id={`${idBase}-in`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={rawIn}
            aria-invalid={Boolean(fieldErrors.inTok) || undefined}
            aria-describedby={fieldErrors.inTok ? `${idBase}-in-err` : undefined}
            className={`${s.input} ${fieldErrors.inTok ? s.inputErr : ""}`}
            onFocus={() => handleNumericFocus("inTok", rawIn, setRawIn)}
            onChange={(e) => handleNumericChange("inTok", e.target.value, setRawIn)}
            onBlur={() => handleNumericBlur("inTok", rawIn, setRawIn)}
          />
          <p id={`${idBase}-in-err`} className={s.fieldMsg} role={fieldErrors.inTok ? "alert" : undefined}>
            {fieldErrors.inTok ?? ""}
          </p>
        </div>

        <div className={s.field}>
          <label htmlFor={`${idBase}-out`} className={s.label}>
            {c.outTok}
          </label>
          <input
            id={`${idBase}-out`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={rawOut}
            aria-invalid={Boolean(fieldErrors.outTok) || undefined}
            aria-describedby={fieldErrors.outTok ? `${idBase}-out-err` : undefined}
            className={`${s.input} ${fieldErrors.outTok ? s.inputErr : ""}`}
            onFocus={() => handleNumericFocus("outTok", rawOut, setRawOut)}
            onChange={(e) => handleNumericChange("outTok", e.target.value, setRawOut)}
            onBlur={() => handleNumericBlur("outTok", rawOut, setRawOut)}
          />
          <p id={`${idBase}-out-err`} className={s.fieldMsg} role={fieldErrors.outTok ? "alert" : undefined}>
            {fieldErrors.outTok ?? ""}
          </p>
        </div>

        <div className={s.field}>
          <label htmlFor={`${idBase}-cache`} className={s.label}>
            {c.cache}
          </label>
          <input
            id={`${idBase}-cache`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            disabled={workload.batch}
            value={rawCache}
            aria-invalid={(!workload.batch && Boolean(fieldErrors.cachePct)) || undefined}
            aria-describedby={workload.batch ? `${idBase}-cache-note` : fieldErrors.cachePct ? `${idBase}-cache-err` : undefined}
            className={`${s.input} ${!workload.batch && fieldErrors.cachePct ? s.inputErr : ""} ${workload.batch ? s.inputDisabled : ""}`}
            onFocus={() => handleNumericFocus("cachePct", rawCache, setRawCache)}
            onChange={(e) => handleNumericChange("cachePct", e.target.value, setRawCache)}
            onBlur={() => handleNumericBlur("cachePct", rawCache, setRawCache)}
          />
          <p
            id={workload.batch ? `${idBase}-cache-note` : `${idBase}-cache-err`}
            className={workload.batch ? s.fieldMuted : s.fieldMsg}
            role={!workload.batch && fieldErrors.cachePct ? "alert" : undefined}
          >
            {workload.batch ? c.noStack : (fieldErrors.cachePct ?? "")}
          </p>
        </div>
      </div>

      {/* Batch toggle + invalid-fallback notice */}
      <div className={s.controlsBar}>
        <label className={s.toggleLabel}>
          <input
            type="checkbox"
            checked={workload.batch}
            onChange={toggleBatch}
            className={s.checkbox}
          />
          <span>{c.batchOn}</span>
        </label>
        {hasErrors && <p className={s.lastValidNote}>{c.showingLastValid}</p>}
      </div>

      {/* Unpriced model notice (e.g., Grok 5 — shown prominently above live Grok 4.7 prices) */}
      {unpricedEntry && (
        <div className={s.unpricedBanner} data-unpriced={unpricedEntry.id}>
          <strong>{unpricedEntry.name}</strong>
          <span>
            {unpricedMissing.includes(unpricedEntry.id)
              ? c.unpricedReview(unpricedEntry.name, unpricedEntry.siblingName)
              : c.unpricedNotAnnounced(unpricedEntry.name, unpricedEntry.siblingName)}
          </span>
        </div>
      )}

      {/* Results summary */}
      <div className={s.resultsHead}>
        <p className={s.estimateKicker}>{c.estimateHeading(fmtDateUtc(oldestCheckedAt, locale))}</p>
        <p className={s.summaryLine} data-api-cost-summary>
          {summaryText}
        </p>
        <p className={s.srOnly} aria-live="polite" role="status">
          {liveSummary}
        </p>
      </div>

      {/* Ranked rows */}
      {!zeroTokens && ranked.length > 0 && (
        <ul className={s.rowsList} data-api-cost-ranked>
          {ranked.map((row) => {
            const m = modelById.get(row.id)
            if (!m) return null
            const isHighlight = highlight === row.id
            const isBase = row.id === p.baseline
            const hasPeak = !zeroRequests && row.peakMonthly !== null
            const diff = comparable && !isBase && baseModel ? formatDiff(vsBaseline(row, baseRow), baseModel.name, hasPeak) : null
            const widthPct =
              !zeroRequests && maxVisibleMonthly > 0
                ? Math.max(2, Math.min(100, (row.monthly / maxVisibleMonthly) * 100))
                : 0
            const compactHidden = !showAll && !expandedPreset && !compactPriorityIds.has(row.id)
            const monthlyDisplay =
              hasPeak && row.peakMonthly !== null
                ? c.peakRange(fmtUsd(row.monthly, locale, c.subMill), fmtUsd(row.peakMonthly, locale, c.subMill))
                : fmtUsd(row.monthly, locale, c.subMill)
            const per1kDisplay =
              row.peakMonthly !== null && m.peakMultiplier
                ? c.peakRange(
                    fmtUsd(row.per1k, locale, c.subMill),
                    fmtUsd(row.per1k * m.peakMultiplier, locale, c.subMill)
                  )
                : fmtUsd(row.per1k, locale, c.subMill)
            const nextMult = workload.batch && m.batch !== null ? m.batch : 1

            return (
              <li
                key={row.id}
                data-model-id={row.id}
                className={`${s.row} ${isHighlight ? s.rowHighlight : ""} ${compactHidden ? s.rowCompactHidden : ""}`}
              >
                <div className={s.rowMain}>
                  <div className={s.rowNameWrap}>
                    <span className={s.rowName}>{m.name}</span>
                    {isHighlight && <span className={s.badgeLime}>{c.articleModel}</span>}
                    {isBase && <span className={s.badgeNeutral}>{c.baseline}</span>}
                    {row.age === "aging" && (
                      <a
                        href={m.vendorUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={s.badgeAmber}
                      >
                        {c.confirmVendor}
                      </a>
                    )}
                  </div>

                  <div className={s.barTrack} aria-hidden="true">
                    <div
                      className={`${s.barFill} ${isHighlight ? s.barFillLime : ""}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>

                  <div className={s.rowCostWrap}>
                    <strong className={s.rowMonthly}>
                      {monthlyDisplay}
                      <span className={s.rowPerMo}>{c.monthly}</span>
                    </strong>
                  </div>
                </div>

                <div className={s.rowMeta}>
                  <span>{zeroRequests ? c.per1kHypothetical(per1kDisplay) : c.per1k(per1kDisplay)}</span>
                  {diff && <span className={s.rowDiff}>{diff}</span>}
                  {row.longTier && <span className={s.rowFlag}>{c.longTier}</span>}
                  {row.cacheUnstated && <span className={s.rowFlagAmber}>{c.cacheNv}</span>}
                  {hasPeak && row.peakMonthly !== null && (
                    <span className={s.rowFlag}>{c.peakHint(fmtUsd(row.peakMonthly, locale, c.subMill))}</span>
                  )}
                  {row.next && (
                    <span className={s.rowFlagAmber}>
                      {c.rises(
                        fmtRate(row.next.in * nextMult, locale),
                        fmtRate(row.next.out * nextMult, locale),
                        fmtDateUtc(row.next.from, locale)
                      )}
                    </span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {/* Mobile compact expand button (shows remaining preset rows on narrow screens) */}
      {!zeroTokens && hiddenOnCompactCount > 0 && (
        <button
          type="button"
          className={s.compactToggle}
          onClick={() => setExpandedPreset(true)}
        >
          {c.showPresetAll(ranked.length)}
        </button>
      )}

      {/* Separate standard-rate reference bucket in Batch mode */}
      {!zeroTokens && batchReferences.length > 0 && (
        <div className={s.refSection}>
          <p className={s.subHeading}>{c.batchRefTitle}</p>
          <ul className={s.refList}>
            {batchReferences.map((row) => {
              const m = modelById.get(row.id)
              if (!m) return null
              const refPrice =
                !zeroRequests && row.peakMonthly !== null
                  ? c.peakRange(fmtUsd(row.monthly, locale, c.subMill), fmtUsd(row.peakMonthly, locale, c.subMill))
                  : fmtUsd(row.monthly, locale, c.subMill)
              return (
                <li key={row.id} className={s.refRow} data-model-id={row.id}>
                  <span className={s.refName}>{m.name}</span>
                  <span className={s.refPrice}>
                    {refPrice}
                    {c.monthly}
                  </span>
                  <span className={s.refNote}>{c.batchNv}</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* Excluded rows */}
      {excluded.length > 0 && (
        <div className={s.excludedSection}>
          <p className={s.subHeading}>{c.excludedHeading}</p>
          <ul className={s.excludedList}>
            {excluded.map((row) => {
              const m = modelById.get(row.id)
              if (!m) return null
              return (
                <li key={row.id} className={s.excludedRow} data-model-id={row.id}>
                  <span className={s.excludedName}>{m.name}</span>
                  <span className={s.excludedReason}>{exclusionReason(row, m)}</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* Free-scan domain bridge directly below initial results */}
      <div ref={bridgeRef} className={s.bridge} data-api-cost-bridge>
        <div className={s.bridgeCopy}>
          <p className={s.bridgeTitle}>
            {p.directBridgeHook ? c.bridgeTitleDirect : c.bridgeTitleGeneral}
          </p>
          <p className={s.bridgeBody}>{c.bridgeBody}</p>
        </div>

        <form className={s.bridgeForm} onSubmit={handleBridgeSubmit} noValidate>
          <div className={s.bridgeField}>
            <label htmlFor={`${idBase}-site`} className={s.bridgeLabel}>
              {c.bridgeLabel}
            </label>
            <div className={s.bridgeRow}>
              <input
                id={`${idBase}-site`}
                type="text"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="url"
                spellCheck={false}
                data-clarity-mask="true"
                value={siteInput}
                placeholder={c.bridgePlaceholder}
                aria-invalid={siteError || undefined}
                aria-describedby={siteError ? `${idBase}-site-err` : undefined}
                className={`${s.bridgeInput} ${siteError ? s.inputErr : ""}`}
                onChange={(e) => {
                  setSiteInput(e.target.value)
                  if (siteError) setSiteError(false)
                }}
              />
              <button type="submit" className={s.bridgeCta}>
                <span>{c.bridgeCta}</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
            {siteError && (
              <p id={`${idBase}-site-err`} className={s.bridgeError} role="alert">
                {c.bridgeInvalid}{" "}
                <a
                  href={buildFreeScanHref(locale, slug, "")}
                  className={s.bridgeFallbackLink}
                  onClick={() => {
                    bridgeBeacon("click", "api-cost-calculator", { locale, slug })
                    trackEvent("blog_cta_click", {
                      placement: "api_cost_calculator",
                      cta_target: "free-scan",
                      article: slug,
                      locale,
                    })
                  }}
                >
                  {c.bridgeContinueNoSite}
                </a>
              </p>
            )}
          </div>
          <p className={s.bridgeNote}>
            {c.bridgeNote}
            {c.bridgeLang ? ` · ${c.bridgeLang}` : ""}
          </p>
        </form>
      </div>

      {/* Expand full catalog toggle + Rates & check dates drawer */}
      <div className={s.bottomControls}>
        <button
          type="button"
          className={s.secondaryBtn}
          onClick={() => {
            setShowAll((prev) => !prev)
            setExpandedPreset(true)
          }}
        >
          {showAll ? c.showLess : c.showCatalogAll(API_MODELS.length)}
        </button>

        <details className={s.details}>
          <summary className={s.summaryBtn}>{c.rates}</summary>
          <div className={s.ratesTableWrap}>
            <table className={s.ratesTable}>
              <thead>
                <tr>
                  <th scope="col">{c.colModel}</th>
                  <th scope="col">{c.colIn}</th>
                  <th scope="col">{c.colCached}</th>
                  <th scope="col">{c.colOut}</th>
                  <th scope="col">{c.colNotes}</th>
                  <th scope="col">{c.colChecked}</th>
                </tr>
              </thead>
              <tbody>
                {shownModels.map((m) => {
                  const row = rows.find((r) => r.id === m.id)
                  const isDrifted = drifted.includes(m.id)
                  const active = row?.rates ?? m.prices[0]
                  const noteParts: string[] = []
                  if (m.long.kind === "flat") noteParts.push(c.flatLong)
                  else if (m.long.kind === "tier") {
                    const thresh = `${Math.round(m.long.at / 1000)}K`
                    noteParts.push(m.long.inclusive ? c.longFrom(thresh) : c.longAbove(thresh))
                  }
                  if (m.batch !== null) noteParts.push(c.batchOff(Math.round((1 - m.batch) * 100)))
                  else noteParts.push(c.noBatch)
                  if (m.peakMultiplier) noteParts.push(c.offPeakNote)
                  if (m.regionKey === "alibabaIntl") noteParts.push(c.alibabaIntl)

                  return (
                    <tr key={m.id}>
                      <td>
                        <a href={m.vendorUrl} target="_blank" rel="noopener noreferrer" className={s.vendorLink}>
                          {m.name}
                        </a>
                      </td>
                      <td>{isDrifted ? c.underReview : fmtRate(active.in, locale)}</td>
                      <td>{isDrifted ? c.underReview : active.cached !== null ? fmtRate(active.cached, locale) : c.unconfirmed}</td>
                      <td>{isDrifted ? c.underReview : fmtRate(active.out, locale)}</td>
                      <td>{noteParts.join(" · ")}</td>
                      <td>{isDrifted ? c.underReview : c.checked(fmtDateUtc(m.checkedAt, locale))}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </details>
      </div>

      {/* Methodology footnote */}
      <div className={s.foot}>
        {preset === "open" && <p className={s.footStrong}>{c.openNote}</p>}
        <p className={s.footText}>{c.foot}</p>
      </div>
    </div>
  )
}

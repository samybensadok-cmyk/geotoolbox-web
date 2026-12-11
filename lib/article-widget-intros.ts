import type { ArticleWidgetTool } from "@/lib/article-widgets"

/**
 * One line under an in-article widget's title (2026-12-11): the reader's question, then what the tool
 * gives back. The widget's own text under the form already says HOW it works ("We fetch … server-side");
 * this line says WHY run it here, so the two must not repeat each other.
 * Every claim maps to the tool's real output (see each /tools page "what you get" step).
 * One entry per locale the tool is enabled for in WIDGET_LOCALES; `scripts/check-article-widgets.mjs`
 * fails the build when one is missing. Plain spaces in FR: the frame applies French typography.
 */
export type ArticleWidgetIntro = { ask: string; get: string }

export const ARTICLE_WIDGET_INTROS: Record<ArticleWidgetTool, Partial<Record<"en" | "fr" | "es" | "de", ArticleWidgetIntro>>> = {
  "ai-crawler-checker": {
    en: {
      ask: "Is your robots.txt shutting out GPTBot, ClaudeBot or PerplexityBot?",
      get: "See every AI crawler it allows or blocks, with the line to change.",
    },
    fr: {
      ask: "Votre robots.txt bloque-t-il GPTBot, ClaudeBot ou PerplexityBot ?",
      get: "Voyez chaque robot IA qu'il autorise ou bloque, avec la ligne à modifier.",
    },
    es: {
      ask: "¿Tu robots.txt bloquea a GPTBot, ClaudeBot o PerplexityBot?",
      get: "Mira qué rastreadores de IA permite o bloquea, con la línea que hay que cambiar.",
    },
    de: {
      ask: "Sperrt deine robots.txt GPTBot, ClaudeBot oder PerplexityBot aus?",
      get: "Sieh dir an, welche KI-Crawler sie zulässt oder blockiert, samt der Zeile, die du ändern musst.",
    },
  },
  "ai-readiness": {
    en: {
      ask: "How ready is your site for AI crawlers and agents?",
      get: "Get a score and see which checks hold it back.",
    },
    fr: {
      ask: "Votre site est-il prêt pour les robots et agents IA ?",
      get: "Obtenez un score et voyez quels contrôles le font baisser.",
    },
    es: {
      ask: "¿Está tu sitio preparado para los rastreadores y agentes de IA?",
      get: "Obtén una puntuación y mira qué comprobaciones la bajan.",
    },
    de: {
      ask: "Ist deine Website bereit für KI-Crawler und -Agenten?",
      get: "Du bekommst einen Score und siehst, welche Checks ihn drücken.",
    },
  },
  "llms-txt-checker": {
    en: {
      ask: "Does your llms.txt follow the spec?",
      get: "Get a score out of 100 and every link in it that fails to load.",
    },
    fr: {
      ask: "Votre llms.txt respecte-t-il la spécification ?",
      get: "Obtenez un score sur 100 et voyez quels liens du fichier ne répondent pas.",
    },
    es: {
      ask: "¿Tu llms.txt cumple la especificación?",
      get: "Obtén una puntuación sobre 100 y mira qué enlaces del archivo no responden.",
    },
    de: {
      ask: "Entspricht deine llms.txt der Spezifikation?",
      get: "Du bekommst einen Score von 0 bis 100 und siehst jeden Link darin, der nicht lädt.",
    },
  },
  "agent-readiness-scanner": {
    en: {
      ask: "How do AI agents see your site?",
      get: "Get a readiness level, a score and the fixes that matter most.",
    },
    fr: {
      ask: "Comment les agents IA voient-ils votre site ?",
      get: "Obtenez un niveau de préparation, un score et les corrections prioritaires.",
    },
  },
  "sitemap-extractor": {
    en: {
      ask: "What is actually in your sitemap?",
      get: "Pull every URL out of it, then see which ones fail or clash with robots.txt.",
    },
  },
  "keyword-to-prompts": {
    en: {
      ask: "What would people ask AI about your keyword?",
      get: "Turn it into conversational prompts and see which ones an AI would answer by naming brands.",
    },
  },
  "query-fanout": {
    en: {
      ask: "What does Gemini search for behind one question?",
      get: "See the searches it runs, grouped by intent.",
    },
  },
  "plan-picker": {
    en: {
      ask: "Not sure which plan to pay for?",
      get: "Pick the line that sounds like you: you get the plan this article recommends, its price and when we last checked it.",
    },
    fr: {
      ask: "Vous hésitez entre les formules ?",
      get: "Choisissez la phrase qui vous ressemble : vous obtenez la formule que recommande cet article, son prix et la date de notre dernière vérification.",
    },
    es: {
      ask: "¿No sabes qué plan pagar?",
      get: "Elige la frase que más se parezca a ti: verás el plan que recomienda este artículo, su precio y cuándo lo comprobamos por última vez.",
    },
    de: {
      ask: "Unsicher, welchen Tarif du nehmen sollst?",
      get: "Wähl den Satz, der am besten zu dir passt: Du siehst den Tarif, den dieser Artikel empfiehlt, seinen Preis und wann wir ihn zuletzt geprüft haben.",
    },
  },
}

import type { Post } from "./content"

/**
 * In-article tool widgets (2026-12-10). A live free tool embedded in the post at the point where
 * the reader needs it, injected at RENDER time (like lib/inline-cta.ts), never written into the
 * MDX: one place to add, move or remove a placement, no content diff, no `updated:` bump.
 *
 * Placement = the exact text of an H2 in the post; the widget renders directly BEFORE it, i.e. at
 * the end of the previous section. scripts/check-article-widgets.mjs fails the build when a mapped
 * post or heading no longer exists, so a renamed heading cannot silently drop a widget.
 *
 * Locales: a placement renders only in the locales listed for its tool. Twins take the TOOL from the
 * donor (`post.donorSlug`) and the HEADING from TWIN_WIDGET_HEADINGS (wave 3, 2026-12-10). The widget
 * UI is translated per locale (components/tools/widget-i18n.ts).
 */
export type ArticleWidgetTool =
  | "ai-crawler-checker"
  | "llms-txt-checker"
  | "agent-readiness-scanner"
  | "ai-readiness"
  | "sitemap-extractor"
  | "keyword-to-prompts"
  | "query-fanout"

export const WIDGET_LOCALES: Record<ArticleWidgetTool, readonly string[]> = {
  "ai-crawler-checker": ["en", "fr", "es", "de"],
  "llms-txt-checker": ["en", "fr", "es", "de"],
  // es/de server text for the full scan had no native read and no ES/DE article uses this tool.
  "agent-readiness-scanner": ["en", "fr"],
  "ai-readiness": ["en", "fr", "es", "de"],
  "sitemap-extractor": ["en"],
  "keyword-to-prompts": ["en"],
  "query-fanout": ["en"],
}

export type ArticleWidgetPlacement = { tool: ArticleWidgetTool; beforeHeading: string }

/** EN slug -> placement. */
export const ARTICLE_WIDGETS: Record<string, ArticleWidgetPlacement> = {
  "llms-txt": { tool: "llms-txt-checker", beforeHeading: "llms.txt vs robots.txt vs Sitemap" },
  "agent-ready-website": {
    tool: "agent-readiness-scanner",
    beforeHeading: "Agent-Ready Is the New Table Stakes",
  },
  // Wave 2 (2026-12-10): generated from slug tokens + a placement rule (mid-article, or the end of the
  // section about reaching/crawling/scoring a site; crawler checker where that section links it).
  "agentic-commerce": { tool: "agent-readiness-scanner", beforeHeading: "What Agentic Commerce Means for Your SEO and GEO Work" },
  "aeo-best-practices": { tool: "ai-crawler-checker", beforeHeading: "Structure Every Page Answer-First" },
  "ai-brand-sentiment": { tool: "ai-readiness", beforeHeading: "Where Sentiment Fits in Your AI Visibility Stack" },
  "ai-overview-tracker": { tool: "ai-readiness", beforeHeading: "How Often to Track, and What to Alert On" },
  "ai-rank-tracker": { tool: "ai-readiness", beforeHeading: "Track Each Engine Separately" },
  "ai-search-visibility-metrics": { tool: "ai-readiness", beforeHeading: "Your Executive Scorecard: The Core KPIs That Matter" },
  "ai-seo": { tool: "ai-readiness", beforeHeading: "Getting Cited by AI Engines: the Real Work" },
  "ai-share-of-voice": { tool: "ai-readiness", beforeHeading: "How to Grow Your AI Share of Voice" },
  "ai-visibility-audit": { tool: "ai-crawler-checker", beforeHeading: "Step 2: Check Whether AI Engines Cite You" },
  "ai-visibility-score": { tool: "ai-crawler-checker", beforeHeading: "How to Read and Use Your Score" },
  "best-aeo-tools": { tool: "ai-readiness", beforeHeading: "The $0 Starting Point" },
  "best-ai-mode-rank-tracker": { tool: "ai-readiness", beforeHeading: "The Best AI Mode Rank Trackers Compared" },
  "best-ai-search-engines": { tool: "ai-readiness", beforeHeading: "It's the Retrieval, Not the Model Badge" },
  "best-ai-seo-agencies": { tool: "ai-readiness", beforeHeading: "Proving It Actually Drove Pipeline" },
  "best-ai-seo-tools": { tool: "ai-readiness", beforeHeading: "Where the AI Visibility Trackers Are" },
  "best-ai-visibility-tools": { tool: "ai-readiness", beforeHeading: "Which Tools Track Which Engines (Coverage Matrix)" },
  "best-bing-rank-tracker": { tool: "ai-readiness", beforeHeading: "Best Bing Rank Trackers in 2026" },
  "best-chatgpt-rank-tracker": { tool: "ai-crawler-checker", beforeHeading: "Is There a Free Way to Track ChatGPT?" },
  "best-claude-rank-tracker": { tool: "ai-crawler-checker", beforeHeading: "The Best Claude Rank Trackers, Compared" },
  "best-copilot-rank-tracker": { tool: "ai-crawler-checker", beforeHeading: "The Best Copilot Rank Trackers, Compared" },
  "best-generative-engine-optimization-tools": { tool: "ai-crawler-checker", beforeHeading: "How to Choose" },
  "best-grok-rank-tracker": { tool: "ai-crawler-checker", beforeHeading: "The Best Grok Rank Trackers, Compared" },
  "best-perplexity-rank-tracker": { tool: "ai-crawler-checker", beforeHeading: "The Best Perplexity Rank Trackers, Compared" },
  "canonical-tags": { tool: "ai-readiness", beforeHeading: "How to Add Canonical Tags" },
  "chatgpt-citations": { tool: "ai-readiness", beforeHeading: "How to Read and Trust the Sources ChatGPT Shows You" },
  "content-chunking": { tool: "ai-readiness", beforeHeading: "What the Evidence Actually Supports" },
  "copilot-seo": { tool: "ai-readiness", beforeHeading: "Step 3: Control How Copilot Cites You" },
  "eeat-ai-search": { tool: "ai-crawler-checker", beforeHeading: "How to Measure E-E-A-T for AI Without a Paid Tool" },
  "entity-seo": { tool: "ai-readiness", beforeHeading: "Off-Page Entity Signals: Wikipedia, Wikidata, and Consistency" },
  "gemini-seo": { tool: "ai-crawler-checker", beforeHeading: "The Four Gemini Surfaces, and How Each Picks Sources" },
  "geo-services-vs-software": { tool: "ai-readiness", beforeHeading: "When Hiring a GEO Agency Makes Sense" },
  "geo-vs-aeo-vs-seo": { tool: "ai-readiness", beforeHeading: "Which Should You Prioritize?" },
  "ghost-citations": { tool: "ai-readiness", beforeHeading: "Do Ghost Citations Still Send Clicks?" },
  "google-ai-mode-seo": { tool: "ai-readiness", beforeHeading: "The Traffic Reality: Impressions Up, Clicks Down" },
  "how-does-ai-search-work": { tool: "ai-readiness", beforeHeading: "How Google AI Overviews Work" },
  "how-to-get-cited-by-ai": { tool: "ai-readiness", beforeHeading: "The Myth Pile: llms.txt, Magic Schema, and Recycled Stats" },
  "how-to-optimize-for-ai-search": { tool: "ai-crawler-checker", beforeHeading: "Step 2: Pick the Pages to Start With" },
  "how-to-track-ai-visibility": { tool: "ai-readiness", beforeHeading: "The Free Way to Track It" },
  "how-to-turn-off-ai-overviews": { tool: "ai-readiness", beforeHeading: "How to Turn Off AI Overviews on iPhone and Android" },
  "javascript-seo": { tool: "ai-readiness", beforeHeading: "Which AI Crawlers Execute JavaScript?" },
  "llm-seo": { tool: "ai-crawler-checker", beforeHeading: "Does LLM SEO Actually Work? An Honest Look at the Evidence" },
  "perplexity-seo": { tool: "ai-readiness", beforeHeading: "How to Measure Perplexity Visibility" },
  "schema-markup-for-ai": { tool: "ai-crawler-checker", beforeHeading: "The Schema Types Worth Implementing for AI" },
  "seo-for-chatgpt": { tool: "ai-crawler-checker", beforeHeading: "What Gets a Brand Cited in ChatGPT" },
  "state-of-ai-search-2026": { tool: "ai-readiness", beforeHeading: "AI Traffic Is Tiny, Converts Better, and Is Partly Invisible" },
  "technical-seo": { tool: "ai-readiness", beforeHeading: "Google vs AI Crawlers: The Requirement Matrix" },
  "track-brand-mentions-in-ai-search": { tool: "ai-readiness", beforeHeading: "The Free Way to Track Brand Mentions" },
  "what-are-google-ai-overviews": { tool: "ai-readiness", beforeHeading: "Are AI Overviews Accurate?" },
  "what-is-ai-visibility": { tool: "ai-crawler-checker", beforeHeading: "How Do You Measure AI Visibility?" },
  "what-is-answer-engine-optimization": { tool: "ai-readiness", beforeHeading: "How to Do AEO: What Gets You Cited" },
  "what-is-geo": { tool: "ai-crawler-checker", beforeHeading: "The GEO Tactics That Actually Work" },
  "what-is-google-ai-mode": { tool: "ai-readiness", beforeHeading: "Is Google AI Mode Free?" },
  "youtube-videos-ai-search": { tool: "ai-crawler-checker", beforeHeading: "Ask YouTube: Getting Into YouTube's Own AI Answers" },
  "zero-click-searches": { tool: "ai-readiness", beforeHeading: "Zero-Click Isn't Just a Google Problem" },
  "prompt-research": { tool: "keyword-to-prompts", beforeHeading: "What Our ChatGPT Test Showed about Wording, Fan-Outs and Search" },
  "query-fan-out": { tool: "query-fanout", beforeHeading: "The Ways a Query Fans Out" },
  "xml-sitemap": { tool: "sitemap-extractor", beforeHeading: "Validating a Sitemap: Two Things \"Valid\" Means" },
}

/** Twin placements (wave 3, 2026-12-10): `<locale>/<slug>` -> the twin's own (translated) H2. A twin's
 *  headings are translated and often shifted by a locale-only section, so the EN `beforeHeading` cannot
 *  match; each entry was aligned by hand to the donor's placement (run folder `bin/wave3_map.py`). The
 *  TOOL always comes from the donor's EN entry. */
export const TWIN_WIDGET_HEADINGS: Record<string, string> = {
  "de/canonical-tag": "Canonical Tag setzen",
  "de/geo-agentur": "Belegen, dass GEO Anfragen und Umsatz bringt",
  "de/geo-tools": "So triffst du deine Wahl",
  "de/geo-vs-seo": "Welches solltest du priorisieren?",
  "de/google-ai-overviews": "Wie zuverlässig sind AI Overviews?",
  "de/google-ki-ausschalten": "Google ohne KI auf iPhone und Android",
  "de/google-ki-modus": "Ist der Google KI-Modus kostenlos?",
  "de/javascript-seo": "Welche KI-Crawler führen JavaScript aus?",
  "de/ki-modus-seo": "Die Traffic-Realität: mehr Impressionen, weniger Klicks",
  "de/ki-seo": "Von KI-Engines zitiert werden: die eigentliche Arbeit",
  "de/llms-txt": "llms.txt, robots.txt und Sitemap im Vergleich",
  "de/technisches-seo": "Google vs. KI-Crawler: die Anforderungsmatrix",
  "de/was-ist-geo": "Die GEO-Taktiken, die tatsächlich funktionieren",
  "es/agencia-geo": "Demostrar que de verdad generó pipeline",
  "es/ai-overviews-seo": "Cómo eligen las AI Overviews sus fuentes",
  "es/como-funciona-la-busqueda-con-ia": "Cómo funcionan las Vistas creadas con IA de Google",
  "es/geo-vs-seo": "Cuál deberías priorizar",
  "es/herramientas-aeo": "Un vistazo a los precios",
  "es/herramientas-geo": "Cómo elegir",
  "es/llm-seo": "¿Funciona de verdad el LLM SEO? Una mirada honesta a las pruebas",
  "es/llms-txt": "llms.txt frente a robots.txt y el sitemap",
  "es/medir-visibilidad-en-ia": "El método gratuito, paso a paso",
  "es/modo-ia-google": "¿El Modo IA es gratis?",
  "es/que-es-aeo": "Cómo hacer AEO: qué consigue que te citen",
  "es/que-es-geo": "Las tácticas de GEO que sí funcionan",
  "es/seguimiento-de-ai-overviews": "Con qué frecuencia medir y sobre qué alertar",
  "es/seo-con-ia": "Que la IA te cite: el trabajo de verdad",
  "es/seo-para-chatgpt": "Qué hace que una marca sea citada en ChatGPT",
  "es/seo-para-ia": "Paso 2: Elige las páginas por las que empezar",
  "es/seo-tecnico": "Google frente a los rastreadores de IA: la matriz de requisitos",
  "fr/aeo": "Comment faire de l'AEO : ce qui vous fait citer",
  "fr/agence-geo": "Prouver que ça a généré du pipeline",
  "fr/apercus-ia-google": "Les Aperçus IA sont-ils fiables ?",
  "fr/chunking": "Ce que les preuves confirment vraiment",
  "fr/comment-fonctionne-la-recherche-ia": "Comment fonctionnent les Aperçus IA de Google",
  "fr/commerce-agentique": "Ce que le commerce agentique change pour votre SEO et votre GEO",
  "fr/desactiver-ia-google": "Désactiver les Aperçus IA sur iPhone et Android",
  "fr/e-e-a-t": "Comment mesurer votre E-E-A-T sans outil payant",
  "fr/generative-engine-optimization": "Les tactiques GEO qui fonctionnent vraiment",
  "fr/geo-vs-seo": "Lequel prioriser ?",
  "fr/llms-txt": "llms.txt, robots.txt et sitemap : trois fichiers, trois rôles",
  "fr/mode-ia-google": "Le Mode IA est-il gratuit ?",
  "fr/outils-aeo": "Un point sur les prix",
  "fr/outils-geo": "Comment choisir",
  "fr/outils-suivi-claude": "Le comparatif des meilleurs outils de suivi Claude",
  "fr/outils-suivi-copilot": "Les meilleurs trackers Copilot, comparés",
  "fr/outils-suivi-grok": "Les meilleurs trackers Grok, comparés",
  "fr/outils-visibilite-ia": "Quels outils suivent quels moteurs (matrice de couverture)",
  "fr/referencement-ia": "Étape 2 : choisissez les pages par lesquelles commencer",
  "fr/seo-technique": "Google et robots IA : la matrice des exigences",
  "fr/site-agent-ready": "Agent-ready, le nouveau prérequis",
  "fr/suivi-des-apercus-ia": "À quelle fréquence suivre, et sur quoi déclencher une alerte",
  "fr/visibilite-ia": "Comment mesurer la visibilité IA ?",
}

export function articleWidgetFor(post: Pick<Post, "slug" | "locale" | "donorSlug">): ArticleWidgetPlacement | undefined {
  let p: ArticleWidgetPlacement | undefined
  if (post.locale === "en") p = ARTICLE_WIDGETS[post.slug]
  else {
    const donor = post.donorSlug ? ARTICLE_WIDGETS[post.donorSlug] : undefined
    const heading = TWIN_WIDGET_HEADINGS[`${post.locale}/${post.slug}`]
    p = donor && heading ? { tool: donor.tool, beforeHeading: heading } : undefined
  }
  if (!p || !WIDGET_LOCALES[p.tool].includes(post.locale)) return undefined
  return p
}

/** Inserts `<ArticleWidget tool="…" />` before the mapped H2. Returns the source unchanged when the
 *  post has no placement, the heading is missing, or the post already embeds a widget by hand. */
export function injectArticleWidget(
  post: Pick<Post, "slug" | "locale" | "donorSlug">,
  source: string
): { source: string; injected: boolean; tool?: ArticleWidgetTool } {
  const p = articleWidgetFor(post)
  if (!p || /<(ArticleWidget|[A-Z][A-Za-z]*Widget)\b/.test(source)) return { source, injected: false }
  const lines = source.split("\n")
  let inFence = false
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith("```")) { inFence = !inFence; continue }
    if (inFence) continue
    const m = /^##\s+(.+?)\s*$/.exec(lines[i])
    if (m && m[1] === p.beforeHeading) {
      const out = [...lines]
      // Blank lines on both sides: MDX must parse the tag as a block, never inside the previous <p>.
      out.splice(i, 0, "", `<ArticleWidget tool="${p.tool}" />`, "")
      return { source: out.join("\n"), injected: true, tool: p.tool }
    }
  }
  return { source, injected: false }
}

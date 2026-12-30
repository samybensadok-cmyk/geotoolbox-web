import type { NextConfig } from "next"
import path from "path"
import createNextIntlPlugin from "next-intl/plugin"

// Wires the next-intl request config (i18n/request.ts) into the build.
const withNextIntl = createNextIntlPlugin()

const nextConfig: NextConfig = {
  // Pin the workspace root — a stray ~/package-lock.json otherwise makes Turbopack
  // infer /Users/samou as root, scanning the whole home dir (extra memory + warning).
  turbopack: {
    root: path.join(__dirname),
  },
  async headers() {
    return [
      {
        // Non-production hosts (geotoolbox-web.vercel.app + preview deployments) served a full,
        // indexable copy of the site; Google had the mirror's homepage indexed (forensic 2026-11-20).
        // Canonicals already point to geotoolbox.ai; this header keeps those hosts out of the index.
        source: "/:path*",
        has: [{ type: "host", value: "(?<sub>.+)\\.vercel\\.app" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // Agent-readiness surface on the homepage (RFC 8288 Link relations +
        // honest content negotiation): / serves markdown when the client sends
        // Accept: text/markdown (middleware rewrite to /home.md), so caches
        // MUST key on Accept — without Vary here the edge could serve the
        // cached HTML variant to an agent or vice versa.
        source: "/",
        headers: [
          { key: "Vary", value: "Accept" },
          {
            key: "Link",
            value:
              '</llms.txt>; rel="alternate"; type="text/plain"; title="llms.txt", ' +
              '</llms-full.txt>; rel="alternate"; type="text/plain"; title="llms-full.txt", ' +
              '</llms-blog.txt>; rel="alternate"; type="text/plain"; title="Complete article index", ' +
              '</home.md>; rel="alternate"; type="text/markdown", ' +
              // rel="help", not rel="alternate": /agents.md is site-level guidance
              // (when to use us, how to call us), NOT an alternate representation
              // of the homepage. Advertising it as an alternate would be a lie an
              // agent could act on.
              '</agents.md>; rel="help"; type="text/markdown"; title="Agent instructions", ' +
              '</sitemap.xml>; rel="sitemap"; type="application/xml", ' +
              '</feed.xml>; rel="alternate"; type="application/rss+xml"',
          },
        ],
      },
    ]
  },
  async redirects() {
    return [
      // NOTE: www.geotoolbox.ai → geotoolbox.ai (308) is handled at the Vercel
      // domain layer (Settings → Domains), not here.
      { source: "/login",  destination: "/app?page=login",  permanent: true },
      { source: "/signup", destination: "/app?page=signup", permanent: true },
      { source: "/features/content-brief", destination: "/features/content-studio", permanent: true },
      // Affiliate disclosure page retired 2026-12-11 with the last affiliate links; the editorial
      // standards page now carries the independence statement.
      { source: "/affiliate-disclosure", destination: "/review-methodology", permanent: true },
      { source: "/affiliate-disclosure.md", destination: "/review-methodology", permanent: true },
      { source: "/:locale(fr|de|es)/affiliate-disclosure", destination: "/review-methodology", permanent: true },
      { source: "/:locale(fr|de|es)/affiliate-disclosure.md", destination: "/review-methodology", permanent: true },
      // ES: retargeted geo-seo → que-es-geo (better head term "que es geo", KD16/1,060). 2026-08-13.
      { source: "/es/blog/geo-seo", destination: "/es/blog/que-es-geo", permanent: true },
      // The glossary index was retired 2026-09-19 (see lib/glossary-redirects.ts). This URL was
      // advertised in the Link header / llms.txt / agents.md for weeks, so agents keep fetching it;
      // a .txt path never reaches the markdown-404 rule, so without this it would be an HTML 404.
      { source: "/llms-glossary.txt", destination: "/llms-blog.txt", permanent: true },
      // GLM-5.2 explainer retired 2026-10-18: GLM-5.2 requests are served by GLM-5.3 and the 5.3 pillar
      // covers the model; the page earned ~1 click per 28 days. The .md twins follow the HTML path.
      { source: "/blog/what-is-glm-5-2", destination: "/blog/what-is-glm-5-3", permanent: true },
      { source: "/blog/what-is-glm-5-2.md", destination: "/blog/what-is-glm-5-3.md", permanent: true },
      // Two dead Kimi-vs-Claude URLs (404 before 2026-10-19) point at the rewritten K3 vs Claude comparison.
      { source: "/blog/kimi-vs-claude", destination: "/blog/kimi-k3-vs-claude", permanent: true },
      { source: "/blog/kimi-vs-claude.md", destination: "/blog/kimi-k3-vs-claude.md", permanent: true },
      { source: "/blog/kimi-k3-fable-coding-benchmark", destination: "/blog/kimi-k3-vs-claude", permanent: true },
      { source: "/blog/kimi-k3-fable-coding-benchmark.md", destination: "/blog/kimi-k3-vs-claude.md", permanent: true },
      // Prune 2026-11-29: superseded model pages and duplicate comparisons fold into the page that now
      // answers them (each target gained the old page's answers first). Keep these rules >= 1 year.
      // FR/ES twins follow to their own-locale target; .md twins follow the HTML path (DE has no .md).
      ...([
        ["qwen3-8-max", "qwen-4"],
        ["what-is-llmo", "what-is-geo"],
        ["claude-fable-5-1", "claude-fable-5-2"],
        ["fable-5-ban", "claude-fable-5-2"],
        ["claude-sonnet-5", "claude-models-compared"],
        ["claude-opus-5", "claude-models-compared"],
        ["grok-4-5", "what-is-grok"],
        ["grok-4-6", "what-is-grok"],
        ["gpt-5-6", "chatgpt-pricing"],
        ["geo-vs-seo", "geo-vs-aeo-vs-seo"],
        ["aeo-vs-seo", "geo-vs-aeo-vs-seo"],
        ["fr/blog/fable-5-ban", "fr/blog/claude-fable-5-2"],
        ["fr/blog/grok-4-5", "fr/blog/cest-quoi-grok"],
        ["fr/blog/grok-4-6", "fr/blog/cest-quoi-grok"],
        ["es/blog/grok-4-6", "es/blog/que-es-grok"],
        ["fr/blog/gpt-5-6", "fr/blog/prix-chatgpt"],
        // Duplicate consolidation 2026-12-10: low/zero-signal duplicates 301 to the ranking same-intent pillar.
        ["google-ai-overviews-seo", "what-are-google-ai-overviews"],
        ["es/blog/google-ai-mode-seo", "es/blog/modo-ia-google"],
        ["es/blog/visibilidad-en-ia", "es/blog/medir-visibilidad-en-ia"],
        ["fr/blog/suivre-visibilite-ia", "fr/blog/visibilite-ia"],
        ["how-does-claude-work", "what-is-claude-ai"],
        ["fr/blog/quest-ce-que-claude", "fr/blog/comment-fonctionne-claude"],
        ["what-is-kimi-k3", "what-is-kimi-ai"],
        ["es/blog/que-es-kimi-k3", "es/blog/que-es-kimi"],
        ["fr/blog/kimi-k3", "fr/blog/cest-quoi-kimi"],
        // FR comparison renamed ou -> vs 2026-12-30 (French searchers type "gemini vs chatgpt" far more often).
        ["fr/blog/gemini-ou-chatgpt", "fr/blog/gemini-vs-chatgpt"],
      ] as const).flatMap(([from, to]) => {
        const src = from.includes("/") ? `/${from}` : `/blog/${from}`
        const dst = to.includes("/") ? `/${to}` : `/blog/${to}`
        return [
          { source: src, destination: dst, permanent: true },
          { source: `${src}.md`, destination: `${dst}.md`, permanent: true },
        ]
      }),
      // DE comparisons renamed oder -> vs 2026-11-03: German searchers and most top German titles use
      // "vs." (DFS: claude vs chatgpt 5,400/mo vs oder 1,600). The old URLs earned 0 clicks in 90 days.
      // No .md rules: DE has no markdown mirror (middleware MD_TWIN covers fr/es only), so they would 404 anyway.
      { source: "/de/blog/claude-oder-chatgpt", destination: "/de/blog/claude-vs-chatgpt", permanent: true },
      { source: "/de/blog/gemini-oder-chatgpt", destination: "/de/blog/gemini-vs-chatgpt", permanent: true },
      // The three DE images moved with the page; one file was renamed (oder -> vs).
      { source: "/blog/gemini-oder-chatgpt/gemini-oder-chatgpt-vergleich-oct-2026-de.png", destination: "/blog/gemini-vs-chatgpt/gemini-vs-chatgpt-vergleich-oct-2026-de.png", permanent: true },
      { source: "/blog/gemini-oder-chatgpt/chatgpt-gemini-kontextfenster-oct-2026-de.png", destination: "/blog/gemini-vs-chatgpt/chatgpt-gemini-kontextfenster-oct-2026-de.png", permanent: true },
      { source: "/blog/gemini-oder-chatgpt/welche-ki-zitiert-dich-de.png", destination: "/blog/gemini-vs-chatgpt/welche-ki-zitiert-dich-de.png", permanent: true },
      // NL locale retired 2026-10-09: the market reads EN, so every /nl URL 301s to its EN twin
      // (marketing routes are same-path, and the one NL article shared its EN donor slug).
      // Runs before middleware, so it holds even though "nl" is no longer a routing locale.
      { source: "/nl", destination: "/", permanent: true },
      { source: "/nl/:path*", destination: "/:path*", permanent: true },
    ]
  },
  async rewrites() {
    return [
      {
        source: "/app",
        destination: "https://sg-geo-tool.replit.app/",
      },
      {
        source: "/app/:path*",
        destination: "https://sg-geo-tool.replit.app/app/:path*",
      },
      {
        source: "/api/:path*",
        destination: "https://sg-geo-tool.replit.app/api/:path*",
      },
      {
        source: "/index.php",
        destination: "https://sg-geo-tool.replit.app/index.php",
      },
      {
        source: "/router.php",
        destination: "https://sg-geo-tool.replit.app/router.php",
      },
      {
        source: "/assets.php",
        destination: "https://sg-geo-tool.replit.app/assets.php",
      },
      // W2 distribution: brand-domain canonical URLs for public agent-readiness share pages
      // + badges (backlink/SEO value accrues to geotoolbox.ai, not the replit.app origin).
      // The target endpoints are dark behind SG_FEATURE_AR_SHARE until GA, so this is safe to
      // ship early; it 404s until the flag is on.
      {
        source: "/agent-readiness/r/:token",
        destination: "https://sg-geo-tool.replit.app/index.php?action=ar_share&token=:token",
      },
      {
        source: "/agent-readiness/badge/:token",
        destination: "https://sg-geo-tool.replit.app/index.php?action=ar_badge&token=:token",
      },
      // Internal team tool (password-protected on the PHP side, noindex, not linked).
      {
        source: "/cbd-check",
        destination: "https://sg-geo-tool.replit.app/index.php?action=cbd_check",
      },
    ]
  },
}

export default withNextIntl(nextConfig)

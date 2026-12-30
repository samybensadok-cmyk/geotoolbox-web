// Which AI-bot fetches the middleware reports. Run: npm run test:agent-traffic
import assert from "node:assert/strict"

process.env.SG_AGENT_TRAFFIC_KEY = "test"
process.env.SG_AGENT_TRAFFIC_BRAND_ID = "1"
process.env.VERCEL_ENV = "production"
const sent = []
globalThis.fetch = async (_url, init) => {
  sent.push(JSON.parse(init.body).events[0].path)
  return new Response(null, { status: 202 })
}
const { reportAiBotHit } = await import(process.env.EDGE_FILE ?? "../lib/agent-traffic-edge.ts")

const BOT = "Mozilla/5.0 (compatible; GPTBot/1.4; +https://openai.com/gptbot)"
const hit = (path, ua = BOT) => {
  const url = new URL(path, "https://geotoolbox.ai")
  const request = { headers: new Headers({ "user-agent": ua, host: "geotoolbox.ai" }), nextUrl: url }
  const before = sent.length
  reportAiBotHit(request, { waitUntil() {} })
  return sent.length > before
}
let failed = 0
const check = (name, fn) => {
  try {
    fn()
    console.log("PASS", name)
  } catch (e) {
    failed++
    console.log("FAIL", name, "-", e.message.split("\n")[0])
  }
}

// First, while the per-minute counter is empty: files must not use up a page's place.
check("300 images, then a page: only the page is reported", () => {
  for (let i = 0; i < 300; i++) hit(`/blog/covers/x${i}-card.webp`)
  assert.ok(hit("/home.md"))
  assert.deepEqual(sent, ["/home.md"])
})
for (const p of ["/", "/blog/what-is-geo", "/fr/blog/prix-chatgpt", "/pricing", "/blog/what-is-geo.md", "/robots.txt", "/llms.txt",
  "/sitemap.xml", "/feed.xml", "/blog/app-store-seo", "/tools/ai-readiness", "/application", "/agent-readiness/r/abc",
  "/blog/opengraph-image-best-practices", "/blog/opengraph-image-size.md", "/blog/thumbnail-size"]) {
  check(`reported: ${p}`, () => assert.ok(hit(p)))
}
for (const p of ["/blog/a/chart.png", "/blog/covers/a.WEBP", "/authors/a.jpg", "/a.jpeg", "/icon.svg", "/favicon.ico", "/x.js", "/x.mjs",
  "/x.css", "/f.woff2", "/blog/a/opengraph-image/abc", "/fr/blog/a/opengraph-image-1x2y", "/blog/a/thumbnail", "/apple-icon",
  "/consent/geo", "/campaign-public.json", "/index.php", "/assets.php", "/app", "/app/x", "/api/mcp"]) {
  check(`not reported: ${p}`, () => assert.ok(!hit(p)))
}
// User agents as they were seen on the site.
for (const ua of [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 (compatible; meta-webindexer/1.1)",
  "meta-externalfetcher/1.1", "DuckAssistBot/1.2; (+http://duckduckgo.com/duckassistbot.html)",
  "Mozilla/5.0 (compatible; ExaUser/1.0; +https://exauser.crawler.exa.ai)", "Mozilla/5.0 (compatible; ExaSearchBot/1.0; +https://crawler.exa.ai/)",
  "LinkupBot/1.0 (LinkupBot for web indexing; https://linkup.so/bot; bot@linkup.so)", "Linkup-User/1.0 (+https://www.linkup.so/bot; bot@linkup.so)",
  "Google-NotebookLM", "Google-GeminiNotebook", "Mozilla/5.0 (compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ShapBot/0.1.0", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; AzureAI-SearchBot/1.0;",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; YouBot/1.0; +https://docs.you.com/youbot; env:prod) Chrome/150.0.0.0 Safari/537.36",
  "Mozilla/5.0 (compatible; Claude-SearchBot/1.0; +searchbot@anthropic.com)",
]) check(`bot: ${ua.slice(0, 200)}`, () => assert.ok(hit("/pricing", ua)))
for (const ua of ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
  "facebookexternalhit/1.1", "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 GoogleWv/1.0 (Gemini)"]) {
  check(`not an AI bot: ${ua.slice(0, 60)}`, () => assert.ok(!hit("/pricing", ua)))
}
check("a browser is never reported", () => assert.ok(!hit("/", "Mozilla/5.0 (Macintosh) Chrome/159.0.0.0 Safari/537.36")))
console.log(failed ? `${failed} FAILED` : "all passed")
process.exit(failed ? 1 : 0)

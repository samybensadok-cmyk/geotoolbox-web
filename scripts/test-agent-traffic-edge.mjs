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

// First, while the per-minute counter is empty: 60 images must not use up the page's place.
check("60 images, then a page: only the page is reported", () => {
  for (let i = 0; i < 60; i++) hit(`/blog/covers/x${i}-card.webp`)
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
check("a browser is never reported", () => assert.ok(!hit("/", "Mozilla/5.0 (Macintosh) Chrome/159.0.0.0 Safari/537.36")))
console.log(failed ? `${failed} FAILED` : "all passed")
process.exit(failed ? 1 : 0)

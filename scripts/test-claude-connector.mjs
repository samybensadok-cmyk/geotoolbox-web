// Unit tests for Claude Connector Card composition, InlineCta suppression, kill-switch, and prompt allowlist.
// Run: node --experimental-strip-types --no-warnings --import ./scripts/ts-extensionless-resolve.mjs scripts/test-claude-connector.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { composeArticleBody } from "../lib/article-body-compose.ts"
import { CLAUDE_CONNECTOR_CARDS, CLAUDE_CONNECTOR_PRICING_KEYS } from "../lib/claude-connector-cards.ts"
import { planPickerReady } from "../lib/plan-picker-data.ts"

const root = join(import.meta.dirname, "..")

function loadPost(locale, slug) {
  const file = locale === "en" ? join(root, "content", "blog", `${slug}.mdx`) : join(root, "content", locale, "blog", `${slug}.mdx`)
  const content = readFileSync(file, "utf8")
  const donorSlug = /^donorSlug:\s*"?([a-z0-9-]+)"?/m.exec(content)?.[1]
  return { slug, locale, donorSlug, content, tags: [] }
}

// 1. All 43 mapped Claude pages inject cleanly through the real composeArticleBody + planPickerReady path
const keys = Object.keys(CLAUDE_CONNECTOR_CARDS)
assert.equal(keys.length, 43, "expected 43 Claude connector card placements")

for (const key of keys) {
  const [locale, slug] = key.split("/")
  const post = loadPost(locale, slug)
  const composed = composeArticleBody(post, planPickerReady, { ignoreEnvKillSwitch: true })

  assert.equal(composed.connector.injected, true, `${key}: ClaudeConnectorCard must inject`)
  assert.match(composed.source, /<ClaudeConnectorCard \/>/, `${key}: tag present`)
  assert.equal(composed.inlineCta.injected, false, `${key}: InlineCta must be suppressed`)
  assert.doesNotMatch(composed.source, /<InlineCta\b/, `${key}: no InlineCta tag`)

  if (CLAUDE_CONNECTOR_PRICING_KEYS.has(key)) {
    assert.equal(composed.widget.injected, true, `${key}: Plan Picker must be active`)
    assert.equal(composed.widget.tool, "plan-picker", `${key}: widget tool must be plan-picker`)
    const wIdx = composed.source.indexOf("<ArticleWidget")
    const cIdx = composed.source.indexOf("<ClaudeConnectorCard")
    assert.ok(wIdx !== -1 && cIdx > wIdx, `${key}: ClaudeConnectorCard must follow Plan Picker`)
    const betweenH2s = (composed.source.slice(wIdx, cIdx).match(/^##\s+/gm) ?? []).length
    assert.ok(betweenH2s >= 3, `${key}: expected >=3 H2s between Plan Picker and ClaudeConnectorCard, got ${betweenH2s}`)
  } else {
    assert.equal(composed.widget.injected, false, `${key}: comparison page must not also render ArticleWidget`)
    assert.doesNotMatch(composed.source, /<ArticleWidget\b/, `${key}: no ArticleWidget tag on comparison page`)
  }
}

// 2. Unmapped non-Claude comparison pages stay untouched (connector does not inject)
const unmapped = [
  ["en", "grok-vs-chatgpt"],
  ["en", "grok-vs-gemini"],
  ["en", "grok-vs-claude"],
  ["en", "microsoft-copilot-vs-chatgpt"],
  ["en", "chinese-ai-models-compared"],
]
for (const [locale, slug] of unmapped) {
  const composed = composeArticleBody(loadPost(locale, slug), planPickerReady)
  assert.equal(composed.connector.injected, false, `unmapped ${locale}/${slug} must not inject connector card`)
}

// 3. Hand-embedded widget suppresses connector card cleanly
{
  const post = loadPost("en", "claude-vs-gemini")
  post.content = `${post.content}\n\n<AiCrawlerCheckerWidget />\n`
  const composed = composeArticleBody(post, planPickerReady)
  assert.equal(composed.connector.injected, false, "hand-embedded widget must suppress connector card")
}

// 4. Env kill-switch disables runtime rendering while structural validation (ignoreEnvKillSwitch) still passes
process.env.CLAUDE_CONNECTOR_DISABLED_SLUGS = "en/claude-vs-gemini,fr/prix-claude"
try {
  assert.equal(composeArticleBody(loadPost("en", "claude-vs-gemini"), planPickerReady).connector.injected, false)
  assert.equal(composeArticleBody(loadPost("fr", "prix-claude"), planPickerReady).connector.injected, false)
  assert.equal(composeArticleBody(loadPost("en", "claude-vs-gemini"), planPickerReady, { ignoreEnvKillSwitch: true }).connector.injected, true)
  assert.equal(composeArticleBody(loadPost("en", "claude-pricing"), planPickerReady).connector.injected, true)
} finally {
  delete process.env.CLAUDE_CONNECTOR_DISABLED_SLUGS
}

// 5. Component source asserts ONLY the 3 verified free read-only MCP tools and zero headings/account tools
const cardSrc = readFileSync(join(root, "components", "blog", "claude-connector-card.tsx"), "utf8")
for (const tool of ["check_agent_readiness", "check_ai_crawler_access", "check_llms_txt"]) {
  assert.ok(cardSrc.includes(tool), `component must name ${tool}`)
}
assert.ok(!cardSrc.includes("create_agent_readiness_report"), "must NOT include report-creation tool")
assert.ok(cardSrc.includes("https://claude.ai/directory/geotoolbox"), "must link live Claude Directory URL")
assert.doesNotMatch(cardSrc, /<h[1-6]\b/i, "card must not introduce h1-h6 headings")

console.log(`✓ claude-connector: ${keys.length} placements + ${unmapped.length} unmapped + hand-widget + kill-switch + prompt allowlist verified`)

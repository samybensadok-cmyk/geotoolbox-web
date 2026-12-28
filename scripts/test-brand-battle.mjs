// Unit & behavioral tests for Brand Battle placement, InlineCta suppression, zero overlap, kill-switch, and R2 hardened UI/copy invariants.
// Run: node --experimental-strip-types --no-warnings --import ./scripts/ts-extensionless-resolve.mjs scripts/test-brand-battle.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { composeArticleBody } from "../lib/article-body-compose.ts"
import { BRAND_BATTLE_WIDGETS } from "../lib/brand-battle-widgets.ts"
import { CLAUDE_CONNECTOR_CARDS } from "../lib/claude-connector-cards.ts"
import { planPickerReady } from "../lib/plan-picker-data.ts"

const root = join(import.meta.dirname, "..")

function loadPost(locale, slug) {
  const file = locale === "en" ? join(root, "content", "blog", `${slug}.mdx`) : join(root, "content", locale, "blog", `${slug}.mdx`)
  const content = readFileSync(file, "utf8")
  const donorSlug = /^donorSlug:\s*"?([a-z0-9-]+)"?/m.exec(content)?.[1]
  return { slug, locale, donorSlug, content, tags: [] }
}

const keys = Object.keys(BRAND_BATTLE_WIDGETS)
assert.equal(keys.length, 15, "expected 15 localized Brand Battle placements across EN/FR/ES/DE")

for (const key of keys) {
  assert.equal(Boolean(CLAUDE_CONNECTOR_CARDS[key]), false, `${key}: must not overlap Claude connector pages`)
  const [locale, slug] = key.split("/")
  const post = loadPost(locale, slug)
  const composed = composeArticleBody(post, planPickerReady, { ignoreEnvKillSwitch: true })

  assert.equal(composed.brandBattle.injected, true, `${key}: BrandBattleWidget must inject`)
  assert.match(composed.source, /<BrandBattleWidget e1="(chatgpt|gemini|copilot)" e2="(chatgpt|gemini|copilot)" \/>/, `${key}: tag format valid`)
  assert.equal(composed.widget.injected, false, `${key}: must not co-inject ArticleWidget`)
  assert.equal(composed.connector.injected, false, `${key}: must not co-inject ClaudeConnectorCard`)
  assert.equal(composed.inlineCta.injected, false, `${key}: InlineCta must be suppressed`)
  assert.doesNotMatch(composed.source, /<InlineCta\b/, `${key}: no InlineCta tag`)
}

// Unmapped comparison pages stay untouched
for (const [locale, slug] of [["en", "claude-vs-chatgpt"], ["en", "grok-vs-chatgpt"], ["en", "perplexity-vs-claude"], ["en", "kimi-k3-vs-claude"]]) {
  const composed = composeArticleBody(loadPost(locale, slug), planPickerReady)
  assert.equal(composed.brandBattle.injected, false, `unmapped ${locale}/${slug} must not inject Brand Battle`)
}

// Kill-switch disables runtime injection while structural check still passes
process.env.BRAND_BATTLE_DISABLED_SLUGS = "en/best-ai-model,fr/meilleure-ia"
try {
  assert.equal(composeArticleBody(loadPost("en", "best-ai-model"), planPickerReady).brandBattle.injected, false)
  assert.equal(composeArticleBody(loadPost("fr", "meilleure-ia"), planPickerReady).brandBattle.injected, false)
  assert.equal(composeArticleBody(loadPost("en", "best-ai-model"), planPickerReady, { ignoreEnvKillSwitch: true }).brandBattle.injected, true)
  assert.equal(composeArticleBody(loadPost("en", "gemini-vs-chatgpt"), planPickerReady).brandBattle.injected, true)
} finally {
  delete process.env.BRAND_BATTLE_DISABLED_SLUGS
}

// UI component, copy & CLS invariants (R2 hardened)
const frameSrc = readFileSync(join(root, "components", "blog", "brand-battle-frame.tsx"), "utf8")
const widgetSrc = readFileSync(join(root, "components", "tools", "brand-battle-widget.tsx"), "utf8")
const cssSrc = readFileSync(join(root, "components", "tools", "brand-battle-widget.module.css"), "utf8")

// 1. Neutral 4-locale kickers (never advertise "Live" for cached cards)
assert.ok(frameSrc.includes('kicker: "AI comparison"'), "EN kicker must be neutral 'AI comparison'")
assert.ok(frameSrc.includes('kicker: "Comparatif IA"'), "FR kicker must be neutral 'Comparatif IA'")
assert.ok(frameSrc.includes('kicker: "Comparación de IA"'), "ES kicker must be neutral 'Comparación de IA'")
assert.ok(frameSrc.includes('kicker: "KI-Vergleich"'), "DE kicker must be neutral 'KI-Vergleich'")
assert.doesNotMatch(frameSrc, /Live AI comparison|en direct|en vivo|Live-KI/i, "frame must not hardcode Live kicker")

// 2. Explicit Bing Copilot naming, zero headings, no unbuilt promises, no internal cost jargon
assert.ok(frameSrc.includes('copilot: "Bing Copilot"') && widgetSrc.includes('copilot: "Bing Copilot"'), "must label Bing Copilot explicitly")
assert.doesNotMatch(frameSrc, /<h[1-6]\b/i, "frame must not introduce h1-h6 headings")
assert.doesNotMatch(widgetSrc, /<h[1-6]\b/i, "widget must not introduce h1-h6 headings")
assert.doesNotMatch(widgetSrc, /7-day recheck|7-day re-check/i, "must not promise unbuilt 7-day recheck")
assert.doesNotMatch(widgetSrc, /zero paid API spend/i, "public repo must not contain internal cost commentary")

// 3. Honest 4-locale saveNote + external-provider & 7-day cache disclosure + realistic ~15-45s wait estimate
assert.ok(widgetSrc.includes('saveNote: "Save this comparison to a free account. No card required."'), "EN saveNote finalized")
assert.ok(widgetSrc.includes('saveNote: "Enregistrez ce comparatif dans un compte gratuit, sans carte bancaire."'), "FR saveNote finalized")
assert.ok(widgetSrc.includes('saveNote: "Guarda esta comparación en una cuenta gratuita. No necesitas tarjeta."'), "ES saveNote finalized")
assert.ok(widgetSrc.includes('saveNote: "Speichere den Vergleich in einem kostenlosen Konto. Du brauchst keine Kreditkarte."'), "DE saveNote finalized")
assert.doesNotMatch(widgetSrc, /Conserve cet instantan/i, "FR subjectless fragment removed")
assert.ok(
  widgetSrc.includes("usually takes 10 to 45 seconds") &&
  widgetSrc.includes("en général 10 à 45 secondes") &&
  widgetSrc.includes("entre 10 y 45 segundos") &&
  widgetSrc.includes("meist 10 bis 45 Sekunden"),
  "realistic wait estimate in all 4 locales"
)
// A live lookup takes up to a minute: it must visibly move, also after the human check (operator, 2026-12-28)
assert.ok(widgetSrc.includes("{runSec} s") && widgetSrc.includes("useRunSeconds(running)"), "running seconds while both AIs are asked")
assert.ok(widgetSrc.includes("hidden={running}"), "the finished human check is hidden while the lookup runs")
assert.doesNotMatch(widgetSrc, /loading && !battle && !needsTs/, "the loading state must not depend on the human check")
assert.ok(
  widgetSrc.includes("external AI providers") &&
  widgetSrc.includes("fournisseurs d'IA externes") &&
  widgetSrc.includes("proveedores de IA externos") &&
  widgetSrc.includes("externe KI-Anbieter"),
  "external AI provider & no-personal-data notice present in all 4 locales"
)

// 4. Cold preset $0 safety: preset chips ALWAYS enforce preset_only: true & unavailable presets are disabled
assert.ok(widgetSrc.includes('void executeBattle("category", presetText, brand, competitor, market, { presetOnly: true })'), "preset chips must unconditionally send preset_only: true in category mode")
assert.ok(widgetSrc.includes("disabled={loading || !isInstant}"), "cold/unavailable presets must be disabled in UI")
assert.doesNotMatch(widgetSrc, /handlePreset\(p,\s*isInstant\)/, "must not pass mutable isInstant into preset_only")

// 5. Option A + B invariants: accessible mode tabs, competitor field, fill-only versus examples, full Turnstile snapshot, deploy-skew guard, safe URL check
assert.ok(widgetSrc.includes('role="tablist"') && widgetSrc.includes('role="tab"') && widgetSrc.includes("handleTabKeyDown"), "accessible ARIA mode tabs with keyboard support")
assert.ok(widgetSrc.includes("competitor:") && widgetSrc.includes("versusCtx") && widgetSrc.includes("handleVersusExample"), "Option A competitor + Option B separate context draft + fill-only examples")
assert.ok(widgetSrc.includes("pendingReqRef.current = { id: reqId, mode: reqMode, cat: trimmedCat, br: trimmedBr, comp: trimmedComp, mkt }"), "Turnstile pending request freezes full payload including mode & competitor")
assert.ok(widgetSrc.includes("payloadMatchesRequestedMode(data.battle, reqMode, trimmedComp !== \"\")"), "deploy-skew guard validates returned battle mode and competitor awareness")
assert.ok(widgetSrc.includes("isSafeHttpUrl(src.url, src.host)"), "source links validated against normalized host before rendering")
assert.ok(widgetSrc.includes("if (opts?.tsToken) {"), "prevents Turnstile auto-retry lockout loop")
assert.ok(widgetSrc.includes("reqIdRef.current += 1") && widgetSrc.includes("setLoading(false)"), "input edits cancel in-flight requests")
assert.ok(widgetSrc.includes('case "invalid_brand":') && widgetSrc.includes('case "same_versus_entities":') && widgetSrc.includes('case "versus_required":'), "localized error mapping covers all Option A+B backend error codes")

// 6. Save CTA requires exact validated brand_battle_claim saveUrl & resets saving on bfcache pageshow
assert.ok(widgetSrc.includes("VALID_SAVE_URL_RE") && widgetSrc.includes("export function canRenderSaveCta"), "strict brand_battle_claim URL validator present")
assert.ok(widgetSrc.includes("{showSaveButton ? (") && widgetSrc.includes("if (!battle || saving || !showSaveButton || !saveUrl) return"), "Save CTA and click beacons gated on validated saveUrl")
assert.ok(widgetSrc.includes('setCachedCats([])'), "changing market clears stale cached preset availability immediately")
assert.ok(widgetSrc.includes('"pageshow"'), "bfcache pageshow resets saving button state")

// 7. Turnstile failure cleanup, timeout, generation guard, and responsive compact sizing
assert.ok(widgetSrc.includes("sc.remove()") && widgetSrc.includes("TURNSTILE_LOAD_TIMEOUT_MS"), "Turnstile loader must remove failed script elements and enforce timeout")
assert.ok(widgetSrc.includes("tsGenRef") && widgetSrc.includes('availW < 310 ? "compact" : "normal"'), "Turnstile must bind callbacks to generation and use compact mode on narrow screens")
assert.ok(widgetSrc.includes("Intl.DisplayNames"), "market labels localized via Intl.DisplayNames")

// 8. Responsive CLS reservation (initial + delayed interaction)
assert.ok(cssSrc.includes("@media (max-width: 767px)"), "mobile card stack breakpoint must be <768px")
assert.ok(cssSrc.includes("min-height: 700px;"), "mobile slab reserves full hydrated Option A+B form height")
assert.ok(cssSrc.includes(".responseSlotActive") && cssSrc.includes("min-height: 560px;"), "delayed response slot reserves interaction height on desktop & mobile")

console.log(`✓ brand-battle: ${keys.length} placements + 4 unmapped + kill-switch + Option A/B UI/copy/preset/Turnstile/CLS invariants verified`)

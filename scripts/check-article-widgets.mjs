// Fails the build when an in-article widget placement (lib/article-widgets.ts) points at a post or
// an H2 that no longer exists, so a renamed heading cannot silently drop a widget. 2026-12-10.
import { readFileSync, existsSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { ARTICLE_WIDGETS, TWIN_WIDGET_HEADINGS, WIDGET_LOCALES, injectArticleWidget } from "../lib/article-widgets.ts"
import { CLAUDE_CONNECTOR_CARDS, CLAUDE_CONNECTOR_PRICING_KEYS, isClaudeConnectorDisabledByEnv } from "../lib/claude-connector-cards.ts"
import { BRAND_BATTLE_WIDGETS, isBrandBattleDisabledByEnv } from "../lib/brand-battle-widgets.ts"
import { API_COST_PLACEMENTS, isApiCostDisabledByEnv } from "../lib/api-cost-placements.ts"
import { composeArticleBody } from "../lib/article-body-compose.ts"
import { ARTICLE_WIDGET_INTROS } from "../lib/article-widget-intros.ts"
import { PLAN_PICKER_PAGES, planPickerFresh, planPickerMissingStrings, planPickerReady } from "../lib/plan-picker-data.ts"

const root = join(import.meta.dirname, "..")
const errors = []
for (const [slug, p] of Object.entries(ARTICLE_WIDGETS)) {
  const file = join(root, "content", "blog", `${slug}.mdx`)
  if (!existsSync(file)) { errors.push(`${slug}: content/blog/${slug}.mdx not found`); continue }
  // Run the real injector (fence-aware), so the check fails exactly when render would drop the widget.
  const r = injectArticleWidget({ slug, locale: "en", donorSlug: undefined }, readFileSync(file, "utf8"))
  if (!r.injected) errors.push(`${slug}: widget not injected (no H2 "${p.beforeHeading}" outside code fences, or a hand-embedded widget) (tool ${p.tool})`)
}
// Twins (wave 3): the file exists, its donorSlug has an EN placement whose tool is enabled for the
// locale, and the real injector finds the twin heading.
let twins = 0
for (const [key, heading] of Object.entries(TWIN_WIDGET_HEADINGS)) {
  const [locale, slug] = key.split("/")
  const file = join(root, "content", locale, "blog", `${slug}.mdx`)
  if (!existsSync(file)) { errors.push(`${key}: content/${locale}/blog/${slug}.mdx not found`); continue }
  const src = readFileSync(file, "utf8")
  const donorSlug = /^donorSlug:\s*"?([a-z0-9-]+)"?/m.exec(src)?.[1]
  const donor = donorSlug ? ARTICLE_WIDGETS[donorSlug] : undefined
  if (!donor) { errors.push(`${key}: donorSlug ${donorSlug ?? "(none)"} has no EN placement`); continue }
  if (!WIDGET_LOCALES[donor.tool].includes(locale)) { errors.push(`${key}: tool ${donor.tool} not enabled for ${locale}`); continue }
  const r = injectArticleWidget({ slug, locale, donorSlug }, src)
  if (!r.injected) errors.push(`${key}: widget not injected (no H2 "${heading}" outside code fences, or a hand-embedded widget)`)
  twins++
}
// Claude connector cards (2026-12-27): validate structural placements independently of env kill-switch
// using the real composeArticleBody + planPickerReady path so prebuild cannot diverge from runtime.
let connectorCount = 0
const connectorDisabled = []
for (const [key, placement] of Object.entries(CLAUDE_CONNECTOR_CARDS)) {
  const [locale, slug] = key.split("/")
  const file = locale === "en" ? join(root, "content", "blog", `${slug}.mdx`) : join(root, "content", locale, "blog", `${slug}.mdx`)
  if (!existsSync(file)) { errors.push(`claude-connector ${key}: ${file} not found`); continue }
  const src = readFileSync(file, "utf8")
  const donorSlug = /^donorSlug:\s*"?([a-z0-9-]+)"?/m.exec(src)?.[1]
  if (/<[A-Z][A-Za-z]*Widget\b/.test(src)) {
    errors.push(`claude-connector ${key}: contains a hand-embedded widget that would suppress the card at runtime`)
    continue
  }
  const composed = composeArticleBody(
    { slug, locale, donorSlug, content: src, tags: [] },
    planPickerReady,
    { ignoreEnvKillSwitch: true }
  )
  // Also compose structurally (always-ready picker) so a stale capture cannot hide a missing picker or bad spacing.
  const structural = composeArticleBody(
    { slug, locale, donorSlug, content: src, tags: [] },
    () => true,
    { ignoreEnvKillSwitch: true }
  )
  if (CLAUDE_CONNECTOR_PRICING_KEYS.has(key)) {
    if (!structural.widget.injected || structural.widget.tool !== "plan-picker") {
      errors.push(`claude-connector ${key}: pricing key is missing its structural plan-picker placement`)
      continue
    }
    const wIdx = structural.source.indexOf("<ArticleWidget")
    const cIdx = structural.source.indexOf("<ClaudeConnectorCard")
    if (wIdx === -1 || cIdx === -1 || cIdx <= wIdx) {
      errors.push(`claude-connector ${key}: ClaudeConnectorCard must appear after Plan Picker`)
      continue
    }
    const betweenH2s = (structural.source.slice(wIdx, cIdx).match(/^##\s+/gm) ?? []).length
    if (betweenH2s < 3) {
      errors.push(`claude-connector ${key}: expected >=3 H2s between Plan Picker and ClaudeConnectorCard, got ${betweenH2s}`)
      continue
    }
  } else if (structural.widget.injected) {
    errors.push(`claude-connector ${key}: overlaps widget (${structural.widget.tool}) — max 1 interactive widget on comparison pages`)
    continue
  }
  if (!composed.connector.injected || !structural.connector.injected) {
    errors.push(`claude-connector ${key}: card not injected (missing H2 "${placement.beforeHeading}" outside fences, or adjacent to widget)`)
    continue
  }
  if (composed.inlineCta.injected || /<InlineCta\b/.test(composed.source)) {
    errors.push(`claude-connector ${key}: InlineCta was not suppressed`)
    continue
  }
  if (isClaudeConnectorDisabledByEnv(locale, slug)) connectorDisabled.push(key)
  connectorCount++
}
if (connectorDisabled.length) console.warn(`⚠ claude-connector: ${connectorDisabled.length} page(s) disabled via CLAUDE_CONNECTOR_DISABLED_SLUGS: ${connectorDisabled.join(", ")}`)
// Brand Battle widgets (2026-12-27): validate all 15 placements structurally, assert zero overlap with
// ArticleWidget or ClaudeConnectorCard, and verify InlineCta suppression.
let battleCount = 0
const battleDisabled = []
for (const [key, placement] of Object.entries(BRAND_BATTLE_WIDGETS)) {
  const [locale, slug] = key.split("/")
  const file = locale === "en" ? join(root, "content", "blog", `${slug}.mdx`) : join(root, "content", locale, "blog", `${slug}.mdx`)
  if (!existsSync(file)) { errors.push(`brand-battle ${key}: ${file} not found`); continue }
  if (CLAUDE_CONNECTOR_CARDS[key]) { errors.push(`brand-battle ${key}: overlaps CLAUDE_CONNECTOR_CARDS`); continue }
  const src = readFileSync(file, "utf8")
  const donorSlug = /^donorSlug:\s*"?([a-z0-9-]+)"?/m.exec(src)?.[1]
  if (/<[A-Z][A-Za-z]*Widget\b/.test(src)) {
    errors.push(`brand-battle ${key}: contains a hand-embedded widget that would suppress Brand Battle`)
    continue
  }
  const composed = composeArticleBody(
    { slug, locale, donorSlug, content: src, tags: [] },
    planPickerReady,
    { ignoreEnvKillSwitch: true }
  )
  if (composed.widget.injected || composed.connector.injected) {
    errors.push(`brand-battle ${key}: overlaps another widget or card`)
    continue
  }
  if (!composed.brandBattle.injected) {
    errors.push(`brand-battle ${key}: widget not injected (missing H2 "${placement.beforeHeading}" outside fences)`)
    continue
  }
  if (composed.inlineCta.injected || /<InlineCta\b/.test(composed.source)) {
    errors.push(`brand-battle ${key}: InlineCta was not suppressed`)
    continue
  }
  if (isBrandBattleDisabledByEnv(locale, slug)) battleDisabled.push(key)
  battleCount++
}
if (battleDisabled.length) console.warn(`⚠ brand-battle: ${battleDisabled.length} page(s) disabled via BRAND_BATTLE_DISABLED_SLUGS: ${battleDisabled.join(", ")}`)
// API Cost Calculator placements (2026-12-28): validate structurally, assert zero overlap with any other
// widget/card map, forbid Claude slugs, and verify InlineCta suppression.
let apiCostCount = 0
const apiCostDisabled = []
for (const [key, placement] of Object.entries(API_COST_PLACEMENTS)) {
  const [locale, slug] = key.split("/")
  if (slug.includes("claude")) {
    errors.push(`api-cost ${key}: claude pages are reserved for the connector card`)
    continue
  }
  if (
    CLAUDE_CONNECTOR_CARDS[key] ||
    BRAND_BATTLE_WIDGETS[key] ||
    TWIN_WIDGET_HEADINGS[key] ||
    (locale === "en" && ARTICLE_WIDGETS[slug])
  ) {
    errors.push(`api-cost ${key}: overlaps another widget or card map`)
    continue
  }
  const file = locale === "en" ? join(root, "content", "blog", `${slug}.mdx`) : join(root, "content", locale, "blog", `${slug}.mdx`)
  if (!existsSync(file)) { errors.push(`api-cost ${key}: ${file} not found`); continue }
  const src = readFileSync(file, "utf8")
  if (/<([A-Z][A-Za-z]*Widget|ClaudeConnectorCard|ApiCostCalculator)\b/.test(src)) {
    errors.push(`api-cost ${key}: contains a hand-embedded widget or card`)
    continue
  }
  const donorSlug = /^donorSlug:\s*"?([a-z0-9-]+)"?/m.exec(src)?.[1]
  const composed = composeArticleBody(
    { slug, locale, donorSlug, content: src, tags: [] },
    planPickerReady,
    { ignoreEnvKillSwitch: true }
  )
  const structural = composeArticleBody(
    { slug, locale, donorSlug, content: src, tags: [] },
    () => true,
    { ignoreEnvKillSwitch: true }
  )
  if (!composed.apiCost.injected || !structural.apiCost.injected) {
    errors.push(`api-cost ${key}: calculator not injected (missing H2 "${placement.beforeHeading}" outside fences)`)
    continue
  }
  if (
    composed.widget.injected ||
    composed.connector.injected ||
    composed.brandBattle.injected ||
    structural.widget.injected ||
    structural.connector.injected ||
    structural.brandBattle.injected ||
    composed.inlineCta.injected ||
    /<InlineCta\b/.test(composed.source)
  ) {
    errors.push(`api-cost ${key}: another widget, card, or InlineCta was present on the page`)
    continue
  }
  if (isApiCostDisabledByEnv(locale, slug)) apiCostDisabled.push(key)
  apiCostCount++
}
if (apiCostDisabled.length) console.warn(`⚠ api-cost: ${apiCostDisabled.length} page(s) disabled via API_COST_CALC_DISABLED_SLUGS: ${apiCostDisabled.join(", ")}`)
// Intro line (2026-12-11): every locale a tool is enabled for has one (else the panel shows no line).
for (const [tool, locales] of Object.entries(WIDGET_LOCALES)) {
  for (const l of locales) {
    const i = ARTICLE_WIDGET_INTROS[tool]?.[l]
    if (!i || !i.ask?.trim() || !i.get?.trim()) errors.push(`intro: ${tool} has no ${l} line in lib/article-widget-intros.ts`)
  }
}
// Plan picker (wave 4): data per placed page. A stale capture or an article price edit only WARNS here (other
// sessions refresh pricing posts and must not be blocked); the render gate then ships that picker dark.
const pickerPlaced = [
  ...Object.entries(ARTICLE_WIDGETS).filter(([, p]) => p.tool === "plan-picker").map(([slug]) => `en/${slug}`),
  ...Object.keys(TWIN_WIDGET_HEADINGS).filter((k) => {
    const [l, s] = k.split("/")
    const src = existsSync(join(root, "content", l, "blog", `${s}.mdx`)) ? readFileSync(join(root, "content", l, "blog", `${s}.mdx`), "utf8") : ""
    const d = /^donorSlug:\s*"?([a-z0-9-]+)"?/m.exec(src)?.[1]
    return d && ARTICLE_WIDGETS[d]?.tool === "plan-picker"
  }),
]
const pickerWarnings = []
for (const key of pickerPlaced) {
  const [l, s] = key.split("/")
  const page = PLAN_PICKER_PAGES[key]
  if (!page) { pickerWarnings.push(`${key}: placed but no PLAN_PICKER_PAGES entry (ships dark)`); continue }
  if (!planPickerFresh(page, Date.now())) pickerWarnings.push(`${key}: prices checked ${page.checkedAt}, past the window (ships dark until re-checked)`)
  const dir = l === "en" ? join(root, "content", "blog") : join(root, "content", l, "blog")
  const miss = planPickerMissingStrings(page, readFileSync(join(dir, `${s}.mdx`), "utf8"))
  if (miss.length) pickerWarnings.push(`${key}: ${miss.length} string(s) no longer in the post (ships dark): ${miss.map((m) => JSON.stringify(m.slice(0, 60))).join(", ")}`)
}
for (const key of Object.keys(PLAN_PICKER_PAGES)) if (!pickerPlaced.includes(key)) pickerWarnings.push(`${key}: data without a placement`)
if (pickerWarnings.length) console.warn(`⚠ plan-picker: ${pickerWarnings.length} page(s) will not show\n  ` + pickerWarnings.join("\n  "))
// Reverse check (WARNING only: it runs in prebuild, and other sessions ship new twins without knowing
// this map): every FR/ES/DE twin of a mapped EN post whose tool is enabled for that locale should have
// a twin placement or a hand-embedded widget.
const warnings = []
for (const locale of ["fr", "es", "de"]) {
  const dir = join(root, "content", locale, "blog")
  if (!existsSync(dir)) continue
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".mdx")) continue
    const slug = name.slice(0, -4)
    const src = readFileSync(join(dir, name), "utf8")
    const donorSlug = /^donorSlug:\s*"?([a-z0-9-]+)"?/m.exec(src)?.[1]
    const donor = donorSlug ? ARTICLE_WIDGETS[donorSlug] : undefined
    if (!donor || !WIDGET_LOCALES[donor.tool].includes(locale)) continue
    if (TWIN_WIDGET_HEADINGS[`${locale}/${slug}`] || /<[A-Z][A-Za-z]*Widget\b/.test(src)) continue
    warnings.push(`${locale}/${slug}: twin of ${donorSlug} (${donor.tool}) has no TWIN_WIDGET_HEADINGS entry (no widget renders)`)
  }
}
if (warnings.length) console.warn(`⚠ article-widgets: ${warnings.length} twin(s) without a widget placement\n  ` + warnings.join("\n  "))
if (errors.length) {
  console.error(`article-widgets: ${errors.length} broken placement(s)\n  ` + errors.join("\n  "))
  process.exit(1)
}
console.log(`✓ article-widgets: ${Object.keys(ARTICLE_WIDGETS).length} EN + ${twins} twin placement(s) + ${connectorCount} Claude connector card(s) + ${battleCount} Brand Battle widget(s) + ${apiCostCount} API cost calculator(s), every post and heading found`)

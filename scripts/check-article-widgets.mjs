// Fails the build when an in-article widget placement (lib/article-widgets.ts) points at a post or
// an H2 that no longer exists, so a renamed heading cannot silently drop a widget. 2026-12-10.
import { readFileSync, existsSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { ARTICLE_WIDGETS, TWIN_WIDGET_HEADINGS, WIDGET_LOCALES, injectArticleWidget } from "../lib/article-widgets.ts"
import { ARTICLE_WIDGET_INTROS } from "../lib/article-widget-intros.ts"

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
// Intro line (2026-12-11): every locale a tool is enabled for has one (else the panel shows no line).
for (const [tool, locales] of Object.entries(WIDGET_LOCALES)) {
  for (const l of locales) {
    const i = ARTICLE_WIDGET_INTROS[tool]?.[l]
    if (!i || !i.ask?.trim() || !i.get?.trim()) errors.push(`intro: ${tool} has no ${l} line in lib/article-widget-intros.ts`)
  }
}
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
console.log(`✓ article-widgets: ${Object.keys(ARTICLE_WIDGETS).length} EN + ${twins} twin placement(s), every post and heading found`)

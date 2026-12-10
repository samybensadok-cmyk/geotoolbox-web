// Fails the build when an in-article widget placement (lib/article-widgets.ts) points at a post or
// an H2 that no longer exists, so a renamed heading cannot silently drop a widget. 2026-12-10.
import { readFileSync, existsSync } from "node:fs"
import { join } from "node:path"
import { ARTICLE_WIDGETS } from "../lib/article-widgets.ts"

const root = join(import.meta.dirname, "..")
const errors = []
for (const [slug, p] of Object.entries(ARTICLE_WIDGETS)) {
  const file = join(root, "content", "blog", `${slug}.mdx`)
  if (!existsSync(file)) { errors.push(`${slug}: content/blog/${slug}.mdx not found`); continue }
  const h2s = readFileSync(file, "utf8").split("\n").map((l) => /^##\s+(.+?)\s*$/.exec(l)?.[1]).filter(Boolean)
  if (!h2s.includes(p.beforeHeading)) errors.push(`${slug}: no H2 "${p.beforeHeading}" (tool ${p.tool})`)
}
if (errors.length) {
  console.error(`article-widgets: ${errors.length} broken placement(s)\n  ` + errors.join("\n  "))
  process.exit(1)
}
console.log(`✓ article-widgets: ${Object.keys(ARTICLE_WIDGETS).length} placement(s), every post and heading found`)

// Prebuild wrapper for check-article-widgets.mjs: that check imports TypeScript (the real injector), which
// needs Node >= 22.6 for --experimental-strip-types. On an older Node the build must not break: skip loudly.
import { spawnSync } from "node:child_process"
import { join } from "node:path"
const [maj, min] = process.versions.node.split(".").map(Number)
if (maj < 22 || (maj === 22 && min < 6)) {
  console.warn(`⚠ article-widgets check skipped: Node ${process.versions.node} < 22.6 (run npm run check:widgets locally)`)
  process.exit(0)
}
const r = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--import", join(import.meta.dirname, "ts-extensionless-resolve.mjs"), join(import.meta.dirname, "check-article-widgets.mjs")], { stdio: "inherit" })
process.exit(r.status ?? 1)

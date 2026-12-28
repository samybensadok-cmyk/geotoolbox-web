// Prebuild wrapper for check-api-cost-data.mjs: imports TypeScript via module.registerHooks (Node >= 22.15).
import { spawnSync } from "node:child_process"
import module from "node:module"
import { join } from "node:path"

if (typeof module.registerHooks !== "function") {
  console.warn(`⚠ api-cost check skipped: Node ${process.versions.node} lacks module.registerHooks (run npm run check:api-cost on Node >= 22.15)`)
  process.exit(0)
}
const r = spawnSync(
  process.execPath,
  [
    "--experimental-strip-types",
    "--no-warnings",
    "--import",
    join(import.meta.dirname, "ts-extensionless-resolve.mjs"),
    join(import.meta.dirname, "check-api-cost-data.mjs"),
  ],
  { stdio: "inherit" }
)
process.exit(r.status ?? 1)

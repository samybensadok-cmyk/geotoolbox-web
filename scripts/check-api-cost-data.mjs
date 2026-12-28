// Validates API Cost Calculator catalog, evidence bindings, presets, and attribution refs (read-only).
// Pass --heartbeat in scheduled CI to exit 1 when any model drifts or ages past the fresh window.
import { join } from "node:path"
import { API_MODELS } from "../lib/api-cost-data.ts"
import { validateApiCostCatalog } from "../lib/api-cost-evidence.ts"

const root = join(import.meta.dirname, "..")
const heartbeat = process.argv.includes("--heartbeat")
const report = validateApiCostCatalog(root)

if (report.warnings.length) {
  console.warn(`⚠ api-cost: ${report.warnings.length} warning(s)\n  ` + report.warnings.join("\n  "))
}
if (report.errors.length) {
  console.error(`api-cost: ${report.errors.length} error(s)\n  ` + report.errors.join("\n  "))
  process.exit(1)
}
if (heartbeat && (report.drifted.length > 0 || report.unpricedMissing.length > 0 || report.warnings.length > 0)) {
  console.error("api-cost heartbeat: drift or aging warning requires review")
  process.exit(1)
}
console.log(`✓ api-cost: ${API_MODELS.length} models, ${report.drifted.length} drifted, ${report.warnings.length} aging/review warning(s)`)

#!/usr/bin/env node
/**
 * check-proof-stats-age.mjs — weekly heartbeat for the proof numbers.
 *
 * Exits 1 (so GitHub emails the repo owner about the failed run) when:
 *  - any shown read date is older than MAX_PROOF_AGE_DAYS,
 *  - a read date is in the future,
 *  - a read date is missing or cannot be parsed,
 *  - fewer hand-entered `asOf` stamps are found than expected (a refactor that
 *    moved them must update this check, not silently pass it).
 * A check that cannot read its input fails; it never passes by default.
 *
 * Inputs: lib/proof-stats.generated.json (`generatedAt` and `asOf`, the GSC
 * script's run date, which must agree) and the `asOf` of the two hand-read
 * blocks in lib/proof-stats.ts, found by block name (`aiCitations`,
 * `googleAiFeatures`). A missing block or a non-literal asOf fails.
 *
 * Usage: node scripts/check-proof-stats-age.mjs [--now YYYY-MM-DD] [--root DIR]
 */
import { readFileSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { MAX_PROOF_AGE_DAYS, parseStamp, freshness } from "../lib/proof-stamps.mjs"

const MANUAL_BLOCKS = ["aiCitations", "googleAiFeatures"]

const args = process.argv.slice(2)
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
const root = opt("--root") ?? join(dirname(fileURLToPath(import.meta.url)), "..")
const now = opt("--now") ? parseStamp(opt("--now")) : Date.now()

function fail(msg) {
  console.error(`PROOF-STATS-AGE: FAIL - ${msg}`)
  process.exit(1)
}

try {
  const generated = JSON.parse(readFileSync(join(root, "lib", "proof-stats.generated.json"), "utf8"))
  const source = readFileSync(join(root, "lib", "proof-stats.ts"), "utf8")
  if (parseStamp(generated.generatedAt) !== parseStamp(generated.asOf)) {
    fail(`proof-stats.generated.json generatedAt "${generated.generatedAt}" and asOf "${generated.asOf}" disagree`)
  }
  const stamps = { generatedAt: generated.generatedAt }
  for (const block of MANUAL_BLOCKS) {
    const m = new RegExp(`\\n\\s*${block}:\\s*\\{[^}]*?\\n\\s*asOf:\\s*"([^"]*)"`).exec(source)
    if (!m) fail(`no literal asOf found in the ${block} block of lib/proof-stats.ts`)
    stamps[block] = m[1]
  }
  for (const [k, v] of Object.entries(stamps)) {
    if (parseStamp(v) > now) fail(`${k} = "${v}" is in the future`)
  }
  const f = freshness(stamps, now)
  const list = Object.entries(stamps).map(([k, v]) => `${k}=${v}`).join(", ")
  if (f.isHistorical) {
    fail(`oldest read date ${f.oldestRead} (${f.oldestKey}) is ${f.ageDays} days old, limit ${MAX_PROOF_AGE_DAYS}. Refresh the numbers: ${list}`)
  }
  console.log(`PROOF-STATS-AGE: OK - oldest read ${f.oldestRead} (${f.oldestKey}), ${f.ageDays} days old, limit ${MAX_PROOF_AGE_DAYS}. ${list}`)
} catch (e) {
  fail(e instanceof Error ? e.message : String(e))
}

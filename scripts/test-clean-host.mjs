// Unit test for cleanHost (trial bridge host → signup ?site=). Run: node --experimental-strip-types scripts/test-clean-host.mjs
import assert from "node:assert/strict"
import { cleanHost } from "../components/tools/clean-host.ts"
const cases = [
  ["vercel.com", "vercel.com"],
  ["https://example.com?campaign=test", "example.com"],   // Sol r1 MAJOR: query string used to drop the bridge
  ["https://www.example.com/pricing#x", "www.example.com"], // www kept: www and apex can differ
  ["EXAMPLE.co.uk.", "example.co.uk"],
  ["\"><script>alert(1)</script>", ""],
  ["localhost", ""],
  ["", ""],
]
for (const [input, want] of cases) assert.equal(cleanHost(input), want, `cleanHost(${JSON.stringify(input)})`)
console.log(`✓ clean-host: ${cases.length} cases`)

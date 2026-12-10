// Unit test for cleanHost (trial bridge host → signup ?site=). Run: node --experimental-strip-types scripts/test-clean-host.mjs
import assert from "node:assert/strict"
import { cleanHost, sitemapSiteHost } from "../components/tools/clean-host.ts"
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

// Sitemap bridge host (wave 2, Sol MAJOR): the site the URLs belong to, not the host serving the sitemap.
const cdn = { resolvedFrom: "https://cdn.example-cdn.net/acme/sitemap.xml", urls: [{ loc: "https://www.acme.com/a" }, { loc: "https://acme.com/b" }, { loc: "https://acme.com/c" }, { loc: "https://acme.com/d" }, { loc: "https://acme.com/e" }] }
assert.equal(sitemapSiteHost(cdn), "acme.com", "CDN-served sitemap -> the URLs' host")
const mixed = { resolvedFrom: "https://acme.com/sitemap.xml", urls: [{ loc: "https://a.com/1" }, { loc: "https://b.com/2" }] }
assert.equal(sitemapSiteHost(mixed), "", "no host with >=80% of URLs -> no prefill")
assert.equal(sitemapSiteHost({ resolvedFrom: "", urls: [] }), "", "no URLs -> no prefill")
console.log("✓ sitemap-site-host: 3 cases")

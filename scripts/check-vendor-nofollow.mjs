#!/usr/bin/env node
// Vendor-link gate: links to the COMMERCIAL pages (home, pricing, product, features) of competitors, agencies and
// software vendors carry rel="nofollow". Studies, docs, press, academia, government, benchmarks and the official
// pages of the AI platforms we write about stay plain.
// Run: npm run check:vendor-links   (exit 1 on a plain vendor link; prints file:line and the fix)
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"

const HOSTS = new Set(["6sense.com", "about.qwant.com", "accuranker.com", "acquia.com", "activecampaign.com", "adcreative.ai", "adobe.com", "adsy.com", "advancedwebranking.com", "advertising.globalspec.com", "agencyanalytics.com", "ahrefs.canny.io", "ahrefs.com", "ai-gateway.vercel.sh", "ai-toolbox.co", "ai-visibility-index.semrush.com", "aiclicks.io", "aioseo.com", "airops.com", "akamai.com", "alphamatch.ai", "amazon.com", "amsive.com", "apple.com", "athenahq.ai", "automationanywhere.com", "avvo.com", "awisee.com", "aws.amazon.com", "backlinko.com", "beamtrace.com", "beomniscient.com", "bhphotovideo.com", "bigseo.com", "blog.cloudflare.com", "blog.hubspot.com", "blog.titanwebagency.com", "botify.com", "brand24.com", "brave.com", "brightedge.com", "brightlocal.com", "buffer.com", "buzzstream.com", "byteiota.com", "cairrot.com", "canva.com", "cedarwood.digital", "cellcog.ai", "checkpoint.com", "clearscope.io", "clio.com", "cloudflare.com", "cloudways.com", "coalitiontechnologies.com", "cockpyt.ai", "coderabbit.ai", "cognition.com", "cohere.com", "collaborator.pro", "commonmind.com", "conductor.com", "connectively.us", "contentconsultants.de", "contentpen.ai", "copy.ai", "coseom.com", "coupler.io", "crawl-lab.com", "crowdstrike.com", "cursor.com", "cyberhaven.com", "dach.peerbench.ai", "dashthis.com", "databox.com", "dataforseo.com", "dejan.ai", "demandlocal.com", "developer.semrush.com", "developers.cloudflare.com", "digitalapplied.com", "digitalroom.tech", "dinorank.com", "dobuss.es", "docs.ahrefs.com", "docs.aws.amazon.com", "docs.cdp.coinbase.com", "docs.midjourney.com", "docs.ollama.com", "docs.openwebui.com", "docs.peec.ai", "docs.surferseo.com", "docs.tryprofound.com", "docs.typesafe.ai", "docs.vllm-x", "duckduckgo.com", "eetech.com", "elevam.es", "elevenlabs.io", "engineering.ramp.com", "enkryptai.com", "evals.typesafe.ai", "finkfuchs.de", "finom.co", "finout.io", "firstpagesage.com", "forcepoint.com", "forgeaibotlog.com", "fortismedia.com", "frase.io", "generalanalysis.com", "genezio.com", "getfluence.com", "gmktec.com", "grammarly.com", "growandconvert.com", "gsqi.com", "guard.io", "gumloop.com", "help.ahrefs.com", "help.brightlocal.com", "help.databox.com", "help.shopify.com", "help.whatagraph.com", "higgsfield.ai", "higoodie.com", "hilbertraum.ai", "hootsuite.com", "hubspot.com", "humanlevel.com", "humansecurity.com", "hunter.io", "ibm.com", "ics-digital.com", "idealo.de", "inboundcycle.com", "infinityware.de", "influencermarketinghub.com", "ingenieroseo.com", "instantly.ai", "intercom.com", "invariantlabs.ai", "ionos.de", "ipullrank.com", "isocialweb.agency", "jasper.ai", "kenyondigital.net", "keyword.com", "keywordinsights.ai", "kezify.com", "kingy.ai", "kinsta.com", "klaviyo.com", "knownagents.com", "langchain.com", "layerxsecurity.com", "ledenicheur.fr", "legal.hubspot.com", "legitsecurity.com", "limy.ai", "link-assistant.com", "link-finder.net", "linkwhisper.com", "livesov.com", "llm-stats.com", "lmstudio.ai", "localfalcon.com", "lovable.dev", "lowfruits.io", "mailchimp.com", "mangools.com", "marketinglobalseo.com", "marketmuse.com", "mcp.whatagraph.com", "mlq.ai", "moz.com", "munio.dev", "n8n.io", "nectivdigital.com", "neuronwriter.com", "newegg.com", "news.adobe.com", "nightwatch.io", "nxcode.io", "octopus.mx", "ollama.com", "onelittleweb.com", "onely.com", "openclaw.ai", "openrouter.ai", "opollo.com", "orchly.ai", "otterly.ai", "ovhcloud.com", "paloaltonetworks.com", "peec.ai", "pitchbox.com", "pivotpointsecurity.com", "plugins.jetbrains.com", "pricingsaas.com", "promptarmor.com", "prowly.com", "qwairy.co", "qwant.com", "qwoted.com", "radar.cloudflare.com", "raiolanetworks.com", "ramp.com", "rankability.com", "rankifyer.com", "rankmath.com", "rankscale.ai", "rankzero.io", "receptional.com", "reviews.flexilocal.com", "rocketblue.ai", "salesforce.com", "salesmate.io", "samsung.com", "scalenut.com", "scrapingbee.com", "screamingfrog.co.uk", "scrunch.com", "searchbloom.com", "searchviu.com", "seerinteractive.com", "seitenreport.de", "semrush.com", "sentra.io", "seo.ai", "seobility.net", "seocom.agency", "seokratie.de", "seomix.fr", "seopress.org", "seorch.de", "seranking.com", "shopify.com", "shopify.dev", "siegemedia.com", "sierra.ai", "singlegrain.com", "sistrix.de", "sitecore.com", "snov.io", "snowplow.io", "socket.dev", "sproutsocial.com", "static.semrush.com", "suno.com", "supermetrics.com", "support.bigcommerce.com", "support.squarespace.com", "support.wix.com", "surfer.ai", "surferseo.com", "swydo.com", "telekom.com", "thinkingmachines.ai", "tienda.clearis.es", "tinuiti.com", "toffu.ai", "toucan.international", "trackerly.ai", "trakkr.ai", "truefoundry.com", "trychroma.com", "tryprofound.com", "typesafe.ai", "uber.com", "unit42.paloaltonetworks.com", "useomnia.com", "vectara.com", "velosio.com", "vercel.com", "visible.seranking.com", "webfx.com", "webpositer.com", "wegeocompass.com", "whatagraph.com", "whitespark.ca", "windsor.ai", "wiz.io", "woocommerce.com", "wordsmattr.io", "wordstream.com", "wortliga.de", "wp-rocket.me", "writesonic.com", "xovi.de", "yesoptimist.com", "yext.com", "yoast.com", "zapier.com", "zenity.io", "ziptie.ai"])
// Evidence pages that look commercial by path, and promo pages that look like articles.
const PLAIN = ["aws.amazon.com/marketplace", "ingenieroseo.com/blog/", "seerinteractive.com/insights/", "webfx.com/seo/pricing/how-much-does-seo-audit-cost", "evals.typesafe.ai", "ai-visibility-index.semrush.com", "dach.peerbench.ai", "mcp.whatagraph.com", "screamingfrog.co.uk/seo-spider/user-guide", "kenyondigital.net/listicle-backfire-study", "seokratie.de/llms-txt", "ahrefs.canny.io", "ahrefs.com/benchmarks/", "ahrefs.com/seo/link-building", "knownagents.com/agents", "seranking.com/faq.html", "searchviu.com/de/ratgeber", "sistrix.de/frag-sistrix", "advertising.globalspec.com", "backlinko.com/", "blog.cloudflare.com", "blog.hubspot.com", "cognition.com/frontiercode", "crawl-lab.com", "dataforseo.com/help-center", "duckduckgo.com/duckduckgo-help-pages", "hilbertraum.ai", "useomnia.com/blog/rank-tracking-tool", "reviews.flexilocal.com", "pricingsaas.com", "radar.cloudflare.com", "sierra.ai/author", "thinkingmachines.ai/", "typesafe.ai/team", "unit42.paloaltonetworks.com", "wortliga.de/studie", "cyberhaven.com/infosec", "humansecurity.com/ai-agent", "ibm.com/"]
const NOFOLLOW = ["tienda.clearis.es", "brightlocal.com/white-label", "onelittleweb.com/top-tools", "searchbloom.com/strategy/best-ai-seo-agency", "toffu.ai/blog/best-", "scrapingbee.com/blog/best-", "salesmate.io/blog/ai-marketing-tools", "rankifyer.com", "peec.ai/blog/turn-opportunities", "peec.ai/blog/we-raised", "tryprofound.com/blog/profound-raises", "semrush.com/news/275526", "receptional.com/casestudies", "ics-digital.com/case-studies", "europages.es/es/supplier-registration", "es.solutions.kompass.com"]
const COMMERCIAL = /(^|\/)(pricing|prices?|plans?|tarifs?|precios?|preise|features?|products?|solutions?|platform|signup|sign-up|register|login|demo|download|try|free-trial|trial|tools?|services?|shop|store|deals?|offers?|promo|black-friday|about|contact|ai-visibility|app|overview|enterprise|business)(\/|$|-)/
const DOCS_HOST = /^(docs?|help|support|developers?|api-docs|platform|code|learn|status|academy|trust|privacy|ayuda|aide)\./
const DOCS = /(^|\/)(docs?|documentation|help|support|knowledge|kb|developers?|api|reference|changelog|release-notes|legal|policies|terms|privacy|faq|hc)(\/|$)/
const ARTICLE = /(^|\/)(blog|news|research|stud(y|ies)|report|resources?|insights?|articles?|learn|guides?|press|newsroom|case-stud|whitepaper|library|posts?|index)(\/|$|-)/

export function needsNofollow(url) {
  const bare = url.replace(/^https?:\/\/(www\.)?/, "")
  const host = bare.split(/[/?#]/)[0].toLowerCase()
  if (NOFOLLOW.some((p) => bare.startsWith(p))) return true
  if (!HOSTS.has(host)) return false
  if (PLAIN.some((p) => bare.startsWith(p))) return false
  const path = bare.slice(host.length).split(/[?#]/)[0].replace(/^\/+|\/+$/g, "").toLowerCase()
    .replace(/^(en|fr|de|es|us|en-us|intl\/[^/]+|[a-z]{2}-[a-z]{2})(\/|$)/, "")
  if (DOCS_HOST.test(host) || DOCS.test(path)) return false
  if (!path || COMMERCIAL.test(path)) return true
  if (ARTICLE.test(path) || path.split("/").pop().split("-").length >= 4) return false
  return true
}

function* mdx(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n)
    if (statSync(p).isDirectory()) yield* mdx(p)
    else if (n.endsWith(".mdx")) yield p
  }
}

const MD = /(?<!!)\[(?:[^[\]]|\[[^\]]*\])*\]\((https?:\/\/(?:[^()\s]|\([^()\s]*\))+)/g
const TAG = /<a\b([^>]*)>/g
let bad = 0
for (const file of mdx(process.argv[2] ?? "content")) {
  let fence = false
  readFileSync(file, "utf8").split("\n").forEach((raw, i) => {
    if (/^\s{0,3}(```|~~~)/.test(raw)) { fence = !fence; return }
    if (fence) return
    const line = raw.replace(/`[^`]*`/g, "")
    const hits = [...line.matchAll(MD)].map((m) => m[1])
    for (const m of line.matchAll(TAG)) {
      const href = /href="(https?:[^"]+)"/.exec(m[1])?.[1]
      if (href && !/rel="[^"]*\b(nofollow|sponsored)\b/.test(m[1])) hits.push(href)
    }
    for (const u of hits) if (needsNofollow(u)) {
      console.error(`  ${file}:${i + 1}  ${u}`)
      bad++
    }
  })
}
if (bad) {
  console.error(`\n${bad} vendor link(s) without nofollow. Write: <a href="URL" rel="nofollow noopener noreferrer" target="_blank">text</a>`)
  process.exit(1)
}
console.log("vendor links: all commercial vendor links carry nofollow or sponsored")

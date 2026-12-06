import Link from "next/link"
import { CookieSettingsButton } from "@/components/consent/cookie-settings-button"
import { tools } from "@/lib/tools"
import { localizeNavHref } from "@/lib/i18n/nav"
import { makeLocalizer } from "@/lib/i18n/siblings"
import { NewsletterSignup } from "@/components/newsletter/newsletter-signup"
import { newsletterCopyFrom } from "@/components/newsletter/copy"

export function Footer({
  nav,
  footer,
  locale = "en",
}: {
  nav?: Record<string, string>
  footer?: Record<string, string>
  locale?: string
}) {
  // Two different jobs. localizeNavHref handles section roots and the 13
  // localized /features/<slug> pages (2026-07-22), and leaves EN-only paths
  // (/about, /tools) alone so they don't 404 under /fr. Content deep links
  // can't be prefixed — FR slugs differ from EN — so they go through the
  // donor-slug sibling map instead. Footer is
  // a server component, so it can read that map; the client Header cannot, which
  // is why it only links to section roots.
  const localizeContent = makeLocalizer(locale)
  const L = (href: string) => localizeContent(localizeNavHref(href, locale))

  const nlCopy = newsletterCopyFrom(footer)

  return (
    <footer className="border-t border-gray-100 bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        {/* Newsletter band — double opt-in; `source` tags the placement so
            per-placement conversion is visible in newsletter_subscribers. */}
        <div className="mb-10 grid gap-5 border-b border-gray-200 pb-10 lg:grid-cols-2 lg:items-center lg:gap-10">
          <div>
            <h2 className="text-[15px] font-bold tracking-tight text-gray-900">{nlCopy.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-gray-600">{nlCopy.description}</p>
          </div>
          <NewsletterSignup source="footer" compact copy={nlCopy} />
        </div>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div>
            <Link href={L("/")} className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-600">
                <span className="text-xs font-bold text-white leading-none">G</span>
              </div>
              <span className="text-[15px] font-bold tracking-tight text-gray-900">GEO Toolbox</span>
            </Link>
            <p className="mt-3 text-sm text-gray-600 leading-relaxed max-w-xs">
              {footer?.tagline ?? "Generative engine optimization (GEO) for brands that want to be cited. Track AI visibility across eight engines."}
            </p>
          </div>

          {/* Product */}
          {/* Scan & Analyze */}
          <div>
            <h2 className="text-xs font-semibold text-gray-900 uppercase tracking-wider">{footer?.scanAnalyze ?? "Scan & Analyze"}</h2>
            <ul className="mt-3 space-y-2">
              <li><Link href={L("/features/ai-visibility-tracker")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">AI Visibility Tracker</Link></li>
              <li><Link href={L("/features/geo-scan")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">GEO Scan</Link></li>
              <li><Link href={L("/features/content-analyzer")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">Content Analyzer</Link></li>
              <li><Link href={L("/features/content-studio")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">Content Studio</Link></li>
              <li><Link href={L("/features/mcp-connector")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">MCP Connector</Link></li>
            </ul>
          </div>

          {/* Intelligence & Reporting */}
          <div>
            <h2 className="text-xs font-semibold text-gray-900 uppercase tracking-wider">{footer?.intelligence ?? "Intelligence"}</h2>
            <ul className="mt-3 space-y-2">
              <li><Link href={L("/features/domain-overview")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">Domain Overview</Link></li>
              <li><Link href={L("/features/competitor-intel")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">Competitor Intel</Link></li>
              <li><Link href={L("/features/community")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">Community</Link></li>
              <li><Link href={L("/features/analytics")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">Analytics</Link></li>
              <li><Link href={L("/features")} className="pt-2 inline-block text-sm font-semibold text-gray-900 hover:text-accent-700 transition-colors">{footer?.allFeatures ?? "All features"} →</Link></li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h2 className="text-xs font-semibold text-gray-900 uppercase tracking-wider">{footer?.resources ?? "Resources"}</h2>
            <ul className="mt-3 space-y-2">
              <li><Link href={L("/blog")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{nav?.blog ?? "Blog"}</Link></li>
              <li><Link href="/feed.xml" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{footer?.rssFeed ?? "RSS Feed"}</Link></li>
              <li><Link href={L("/blog/what-is-geo")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{footer?.whatIsGeo ?? "What is GEO?"}</Link></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h2 className="text-xs font-semibold text-gray-900 uppercase tracking-wider">{footer?.company ?? "Company"}</h2>
            <ul className="mt-3 space-y-2">
              <li><Link href={L("/pricing")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{nav?.pricing ?? "Pricing"}</Link></li>
              {/* EN-only service pages — no L(), same convention as /features/<slug> */}
              <li><Link href="/services/ai-seo-agency" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{footer?.dfyService ?? "Done-for-you AI SEO"}</Link></li>
              <li><Link href="/services/generative-engine-optimization" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{footer?.geoService ?? "GEO services"}</Link></li>
              <li><Link href="/services/answer-engine-optimization" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{footer?.aeoService ?? "AEO services"}</Link></li>
              <li><Link href="/services/ai-automation-agency" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{footer?.automationService ?? "AI automation & agents"}</Link></li>
              <li><Link href={L("/about")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{nav?.about ?? "About"}</Link></li>
              <li><Link href={L("/contact")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{nav?.contact ?? "Contact"}</Link></li>
              <li><Link href={L("/privacy")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{footer?.privacyPolicy ?? "Privacy Policy"}</Link></li>
              <li><Link href={L("/terms")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{footer?.termsOfService ?? "Terms of Service"}</Link></li>
              {/* SG_LEGAL_V2: refund policy + legal notice (LCEN mentions légales) */}
              <li><Link href={L("/refund-policy")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{footer?.refundPolicy ?? "Cancellation & Refunds"}</Link></li>
              <li><Link href={L("/legal")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{footer?.legalNotice ?? "Legal Notice"}</Link></li>
              <li><Link href={L("/affiliate-disclosure")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors">{footer?.affiliateDisclosure ?? "Affiliate Disclosure"}</Link></li>
            </ul>
          </div>
        </div>

        {/* Free tools band — moved out of the header nav (2026-10-09) so the top bar stays
            product-only. One wrapping row of chips instead of a 10-row column; hrefs stay EN
            (the tool pages have no localized routes). */}
        <div className="mt-10 flex flex-col gap-4 border-t border-gray-200 pt-8 lg:flex-row lg:items-start lg:gap-10">
          <div className="shrink-0 lg:w-48">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-900">{nav?.freeTools ?? "Free tools"}</h2>
            <Link href={L("/tools")} className="mt-1.5 inline-block text-sm font-semibold text-gray-900 transition-colors hover:text-accent-700">
              {footer?.allTools ?? "All tools"} →
            </Link>
          </div>
          <ul className="flex flex-wrap gap-2">
            {tools.map((t) => (
              <li key={t.slug}>
                <Link
                  href={`/tools/${t.slug}`}
                  className="inline-flex items-center rounded-full border border-gray-200 bg-white px-3 py-1.5 text-[13px] text-gray-700 transition-colors hover:border-accent-300 hover:text-accent-700"
                >
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 border-t border-gray-200 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-gray-600">
            &copy; {new Date().getFullYear()} GEO Toolbox. {footer?.rights ?? "All rights reserved."}
          </p>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
            <Link href={L("/privacy")} className="text-xs text-gray-600 hover:text-gray-900 transition-colors">{footer?.privacy ?? "Privacy"}</Link>
            <Link href={L("/terms")} className="text-xs text-gray-600 hover:text-gray-900 transition-colors">{footer?.terms ?? "Terms"}</Link>
            <Link href={L("/legal")} className="text-xs text-gray-600 hover:text-gray-900 transition-colors">{footer?.legal ?? "Legal"}</Link>
            {/* SG_CONSENT_V1: GDPR withdrawal must be as easy as consent */}
            <CookieSettingsButton label={footer?.cookieSettings ?? (locale === "fr" ? "Param\u00e8tres des cookies" : "Cookie settings")} />
          </div>
        </div>
      </div>
    </footer>
  )
}

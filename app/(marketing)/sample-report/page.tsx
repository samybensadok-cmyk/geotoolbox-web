import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { siteConfig } from "@/lib/config"
import { BOOK_CALL } from "@/lib/plans"
import { REPORT_OFFER } from "@/lib/report-offer"
import { LegalFrame } from "@/components/legal/legal-frame"

// A delivered AI + SEO Visibility Report (September 2026) with the client's and competitors' names
// removed; figures unchanged. Pages are rendered from the report template.
export const metadata: Metadata = {
  title: "Sample AI + SEO Visibility Report",
  description: "A six-page AI + SEO Visibility Report delivered to a building-materials manufacturer, names removed: organic search, AI referrals, citations and what the assistants say.",
  alternates: { canonical: `${siteConfig.url}/sample-report` },
  robots: { index: false, follow: true },
}

const PAGES = [
  { n: 1, alt: "Page 1. Cover: headline figures for organic clicks, AI assistant referrals, Microsoft Copilot citations and citations against the most-named competitor." },
  { n: 2, alt: "Page 2. Why organic search is down: clicks and impressions by page type, and how much of the fall is brand demand." },
  { n: 3, alt: "Page 3. AI assistants as a source of visits, the site-wide caveat, and Copilot citations per day." },
  { n: 4, alt: "Page 4. Unbranded buyer questions where Copilot cites the client's pages, with the share of citations for each." },
  { n: 5, alt: "Page 5. Which brands 160 AI answers name, and how often each engine cites the client against the top competitor." },
  { n: 6, alt: "Page 6. Whether new articles earn citations, and quotes from the assistants about the product." },
]

export default function SampleReportPage() {
  return (
    <LegalFrame><div className="mx-auto max-w-4xl px-6 py-16 sm:py-24">
      <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-gray-600">Sample · a delivered report, names removed</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-gray-900">Sample {REPORT_OFFER.name}</h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-gray-600">
        Six pages from a report delivered in September 2026 to a US building-materials manufacturer, with
        their name and their competitors&apos; removed. Yours covers your own domain, buyer questions and competitors.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href={REPORT_OFFER.href} className="inline-flex min-h-[44px] items-center rounded-[3px] px-5 text-sm font-semibold" style={{ background: "#cdff00", color: "#070808" }}>
          See what&apos;s in the Report · {REPORT_OFFER.price}
        </Link>
        <a href={BOOK_CALL} target="_blank" rel="noopener noreferrer" data-cta-placement="sample_report_call" className="text-sm font-semibold text-gray-700 underline underline-offset-4 hover:text-gray-900">
          Book a call
        </a>
      </div>
      <div className="mt-12 space-y-10">
        {PAGES.map((p) => (
          <Image key={p.n} src={`/sample-report/page-${p.n}.webp`} alt={p.alt} width={1600} height={2071}
            sizes="(min-width: 896px) 832px, 100vw" className="block h-auto w-full border border-gray-200" priority={p.n === 1} />
        ))}
      </div>
    </div></LegalFrame>
  )
}

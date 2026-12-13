import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { siteConfig } from "@/lib/config"
import { BOOK_CALL } from "@/lib/plans"
import { REPORT_OFFER } from "@/lib/report-offer"
import { LegalFrame } from "@/components/legal/legal-frame"

// Sample pages of the AI + SEO Visibility Report, run on geotoolbox.ai's own data (figures read
// 11 Dec 2026). The pages are rendered from the report template; re-render them when the proof
// figures on the services page are refreshed.
export const metadata: Metadata = {
  title: "Sample AI + SEO Visibility Report",
  description: "Three sample pages of the AI + SEO Visibility Report, run on geotoolbox.ai's own Search Console, Bing Webmaster Tools and AI-answer data.",
  alternates: { canonical: `${siteConfig.url}/sample-report` },
  robots: { index: false, follow: true },
}

const PAGES = [
  { n: 1, alt: "Page 1: where the site stands today. 2.39M appearances in Google's AI features and 260.8K citation appearances in Microsoft's AI answers over 3 months, 29,162 queries ranked in Google, 23,702 on the first page." },
  { n: 2, alt: "Page 2: one buyer question asked to ChatGPT, Claude, Google AI Mode and Gemini: the tools each engine named, how many pages each cited, and how many of those were best-tools roundups." },
  { n: 3, alt: "Page 3: what to do next, ranked by what the engines cite." },
]

export default function SampleReportPage() {
  return (
    <LegalFrame><div className="mx-auto max-w-4xl px-6 py-16 sm:py-24">
      <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-gray-600">Sample · geotoolbox.ai&apos;s own data</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-gray-900">Sample {REPORT_OFFER.name}</h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-gray-600">
        Three pages from the report, run on our own site. Your report shows these numbers for your domain,
        read from your own Search Console and Bing Webmaster Tools, and the same engine-by-engine breakdown
        for the buyer questions in your market. Figures read 11 Dec 2026.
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
          <Image key={p.n} src={`/sample-report/page-${p.n}.webp`} alt={p.alt} width={1600} height={2200}
            sizes="(min-width: 896px) 832px, 100vw" className="block h-auto w-full border border-gray-200" priority={p.n === 1} />
        ))}
      </div>
    </div></LegalFrame>
  )
}

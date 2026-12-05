import k from "@/components/brand/dark-kit.module.css"
import st from "./pricing-experience.module.css"
import { CampaignSwap } from "@/components/campaign/campaign-swap"
import type { SwapKey } from "@/lib/campaign"

type FAQItem = { question: string; answer: string }

/**
 * Pricing FAQ in the dark kit (2026-11-28). Same content, heading level and FAQPage JSON-LD as the
 * shared FeatureFaq it replaces on /pricing (compact layout, every item collapsed); FeatureFaq itself
 * stays as it is for the other pages that use it.
 */
/** Items 0-1 answer "how does the free trial work" / "do I need a card"; during a trial-off flash campaign
 *  their visible text is swapped client-side (CampaignSwap). The FAQPage JSON-LD below is never swapped. */
const SWAPS: Record<number, { q?: SwapKey; a?: SwapKey; match: RegExp }> = {
  0: { q: "faq0q", a: "faq0a", match: /trial|essai|prueba|Testphase/i },
  1: { a: "faq1a", match: /card|carte|tarjeta|Karte/i },
}
// Swap only when the item still asks what the swap answers (guards a reorder of messages/*.json).
const swapFor = (i: number, question: string) => (SWAPS[i] && SWAPS[i].match.test(question) ? SWAPS[i] : undefined)

export function PricingFaq({ items, heading, locale = "en" }: { items: FAQItem[]; heading: string; locale?: string }) {
  if (items.length === 0) return null

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  }

  return (
    <section className={`${k.section} ${k.sectionBorder}`}>
      <div className={`${k.wrap} ${st.split}`}>
        <div>
          <p className={k.index}>
            FAQ
          </p>
          <h2 className={st.splitTitle}>
            {heading}
          </h2>
        </div>

        <ul className={`${k.faq} ${st.faqList}`}>
          {items.map((item, i) => (
            <li key={i}>
              <details>
                <summary>
                  <span className={st.faqQ}>
                    <span className={st.faqNum}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span>
                      {swapFor(i, item.question)?.q ? <CampaignSwap k={swapFor(i, item.question)!.q} locale={locale}>{item.question}</CampaignSwap> : item.question}
                    </span>
                  </span>
                </summary>
                <div className={st.faqA}>
                  {swapFor(i, item.question)?.a ? <CampaignSwap k={swapFor(i, item.question)!.a} locale={locale}>{item.answer}</CampaignSwap> : item.answer}
                </div>
              </details>
            </li>
          ))}
        </ul>
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </section>
  )
}

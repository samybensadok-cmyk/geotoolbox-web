import type { Metadata } from "next"
import Link from "next/link"
import { setRequestLocale, getTranslations } from "next-intl/server"
import { routing } from "@/i18n/routing"
import { FeatureHero } from "@/components/features/feature-hero"
import { RelatedFeatures } from "@/components/features/related-features"
import { FeatureFaq } from "@/components/features/feature-faq"
import { TrustSecurityBlock } from "@/components/features/trust-security"
import { JsonLd } from "@/components/seo/json-ld"
import { howToSchema } from "@/lib/seo-schema"
import { marketingAlternatesFor } from "@/lib/i18n/siblings"
import { kit as k, Arrow } from "@/components/brand/dark-kit"
import { FeaturePage, FxSection, FxHead, FeatureCloseCta, HeroAccent } from "@/components/features/fx"
import { McpDemoPanel, type DemoCopy } from "@/components/features/mcp/demo-panel"
import { CopyField } from "@/components/features/mcp/copy-field"
import { mcpDemo } from "@/components/features/mcp/demo-data"
import m from "@/components/features/mcp/mcp.module.css"

// MCP connector page (2026-12-06): en at /features/mcp-connector, fr/es/de at
// /<locale>/features/mcp-connector. Display copy lives in `featurePages.mcp-connector`.
// The endpoint, the CLI command and the tool names are identifiers: constants here, never
// translated. Tool facts come from the live server's tools/list; the hero result is a generated
// file built from one live call (components/features/mcp/demo-data.ts).

const MCP_URL = "https://geotoolbox.ai/api/mcp"
const CLAUDE_CODE_CMD = `claude mcp add --transport http geotoolbox ${MCP_URL}`

// Tool order = the order a visitor's questions usually come in. `web` = the same check as a free
// web tool (EN-only routes under app/(marketing)/tools, so never locale-prefixed).
const TOOLS = [
  { name: "check_ai_crawler_access", web: "/tools/ai-crawler-checker", webName: "AI Crawler Checker" },
  { name: "check_llms_txt", web: "/tools/llms-txt-checker", webName: "llms.txt Checker" },
  { name: "check_agent_readiness", web: "/tools/ai-readiness", webName: "AI-Readiness Score" },
  { name: "create_agent_readiness_report", web: null, webName: null },
] as const

// Signed-in, read-only tracker tools (paid plans and active trials). Order matches `account.items`.
const ACCOUNT_TOOLS = ["list_brands", "get_visibility", "get_prompts", "get_prompt_detail", "get_cited_sources", "get_recommendations"] as const

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "featurePages.mcp-connector.meta" })
  return {
    title: { absolute: t("title") },
    description: t("description"),
    openGraph: { title: t("ogTitle"), description: t("ogDescription") },
    alternates: marketingAlternatesFor("/features/mcp-connector", locale),
  }
}

type Client = { name: string; note: string; steps?: string[]; body?: string; after?: string }
type ToolCopy = { what: string; ask: string; flag?: string }
type TrustItem = { title: string; body: string }
type Faq = { question: string; answer: string }

export default async function McpConnectorPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("featurePages.mcp-connector")
  const c = await getTranslations("featurePages.common")
  const base = locale === routing.defaultLocale ? "" : `/${locale}`

  const clients = t.raw("setup.clients") as Client[]
  const toolCopy = t.raw("tools.items") as ToolCopy[]
  const accountCopy = t.raw("account.items") as ToolCopy[]
  const trustItems = t.raw("trust.items") as TrustItem[]
  const faqs = t.raw("faqs") as Faq[]
  const cardDescriptions = c.raw("cardDescriptions") as Record<string, string>
  const breadcrumbLabels = { home: c("breadcrumbHome"), features: c("breadcrumbFeatures") }
  const copyLabels = { copyLabel: t("copy.copy"), copiedLabel: t("copy.copied"), failedLabel: t("copy.failed") }

  const checkedDate = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${mcpDemo.checked}T12:00:00Z`))

  return (
    <FeaturePage>
      <JsonLd
        data={[
          howToSchema({
            name: t("schema.howToName"),
            // the claude.ai path, step by step (the Claude Code one-liner is an alternative, not a next step)
            steps: (clients[0].steps ?? []).map((st) => ({ name: plain(st), text: plain(st) })),
          }),
        ]}
      />

      <FeatureHero
        featureName="MCP Connector"
        base={base}
        breadcrumbLabels={breadcrumbLabels}
        eyebrow={t("hero.eyebrow")}
        title={
          <>
            {t("hero.h1Lead")} <HeroAccent text={t("hero.h1Accent")} />
            {t("hero.h1Tail")}
          </>
        }
        subhead={t("hero.subhead")}
        primaryLabel={t("hero.primaryLabel")}
        primaryHref="#setup"
        secondaryLabel={t("hero.secondaryLabel")}
        secondaryHref="#tools"
        microcopy={t("hero.microcopy")}
        afterCtas={
          <div className={m.heroUrl}>
            <p className={m.urlLabel}>{t("setup.urlLabel")}</p>
            <CopyField value={MCP_URL} label={t("setup.urlLabel")} {...copyLabels} />
          </div>
        }
      >
        <McpDemoPanel copy={t.raw("demo") as DemoCopy} dateLabel={t("demo.date", { date: checkedDate })} />
      </FeatureHero>

      {/* Setup: the URL first, then one column per client */}
      <FxSection id="setup" band>
        <FxHead eyebrow={t("setup.eyebrow")} title={t("setup.h2")} lead={t("setup.lead")} leadSide />
        <div className={m.urlRow}>
          <p className={m.urlLabel}>{t("setup.urlLabel")}</p>
          <CopyField value={MCP_URL} label={t("setup.urlLabel")} {...copyLabels} />
        </div>
        <div className={m.setup}>
          {clients.map((cl, i) => (
            <div key={cl.name} className={m.client}>
              <div className={m.clientHead}>
                <span className={m.clientNum} aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <h3 className={m.clientName}>{cl.name}</h3>
              </div>
              <p className={m.clientNote}>{cl.note}</p>
              {cl.steps ? (
                <ol className={m.steps}>
                  {cl.steps.map((st) => (
                    <li key={st} dangerouslySetInnerHTML={{ __html: uiMarks(st) }} />
                  ))}
                </ol>
              ) : null}
              {cl.body ? <p className={m.clientBody} dangerouslySetInnerHTML={{ __html: uiMarks(cl.body) }} /> : null}
              {i === 1 ? (
                <div className={m.clientCopy}>
                  <CopyField value={CLAUDE_CODE_CMD} label={cl.name} wrap {...copyLabels} />
                </div>
              ) : null}
              {cl.after ? <p className={m.clientBody} dangerouslySetInnerHTML={{ __html: uiMarks(cl.after) }} /> : null}
            </div>
          ))}
        </div>
      </FxSection>

      {/* The four tools */}
      <FxSection id="tools">
        <FxHead eyebrow={t("tools.eyebrow")} title={t("tools.h2")} lead={t("tools.lead")} leadSide />
        <ol className={m.tools}>
          {TOOLS.map((tool, i) => {
            const tc = toolCopy[i]
            return (
              <li key={tool.name} className={m.tool}>
                <span className={m.toolNum} aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className={m.toolName}>
                    {tool.name}
                    {tc.flag ? <span className={m.toolFlag}>{tc.flag}</span> : null}
                  </h3>
                  <p className={m.toolWhat}>{tc.what}</p>
                </div>
                <div>
                  <p className={m.toolAsk} data-label={t("tools.askLabel")}>{tc.ask}</p>
                  {tool.web ? (
                    <Link href={tool.web} prefetch={false} className={m.toolLink}>
                      <NoOrphanArrow text={t("tools.webLabel", { name: tool.webName })} />
                    </Link>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ol>
      </FxSection>

      <FxSection id="your-data" band>
        <FxHead eyebrow={t("account.eyebrow")} title={t("account.h2")} lead={t("account.lead")} leadSide />
        <ol className={m.tools} start={5}>
          {ACCOUNT_TOOLS.map((name, i) => (
            <li key={name} className={m.tool}>
              <span className={m.toolNum} aria-hidden="true">{String(i + 5).padStart(2, "0")}</span>
              <div>
                <h3 className={m.toolName}>{name}</h3>
                <p className={m.toolWhat}>{accountCopy[i].what}</p>
              </div>
              <div>
                <p className={m.toolAsk} data-label={t("account.askLabel")}>{accountCopy[i].ask}</p>
              </div>
            </li>
          ))}
        </ol>
      </FxSection>

      <TrustSecurityBlock heading={t("trust.heading")} items={trustItems} />

      <FeatureFaq items={faqs} heading={c("faqHeading")} />

      <RelatedFeatures
        current="mcp-connector"
        related={["agent-readiness", "ai-visibility-tracker", "geo-scan"]}
        base={base}
        copy={c.raw("related") as { eyebrow: string; heading: string; allFeatures: string; learnMore: string }}
        descriptions={cardDescriptions}
      />

      <FeatureCloseCta title={t("finalCta.h2")} sub={t("finalCta.sub")}>
        <Link href={`${base}/features/ai-visibility-tracker`} prefetch={false} className={k.btnLime}>
          {t("finalCta.button")}
          <Arrow />
        </Link>
      </FeatureCloseCta>
    </FeaturePage>
  )
}

/** Keeps the last word and the arrow on one line, so the arrow never wraps alone. */
function NoOrphanArrow({ text }: { text: string }) {
  const i = text.lastIndexOf(" ")
  return (
    <>
      {i > 0 ? text.slice(0, i + 1) : null}
      <span style={{ whiteSpace: "nowrap" }}>
        {i > 0 ? text.slice(i + 1) : text}
        <Arrow />
      </span>
    </>
  )
}

/** Drops the [[...]] UI markers (structured data, plain text). */
function plain(text: string): string {
  return text.replace(/\[\[(.+?)\]\]/g, "$1")
}

/** Wraps [[Label]] (a client's own button/menu text, kept verbatim) in a mono span. Copy is ours, never user input. */
function uiMarks(text: string): string {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  return esc.replace(/\[\[(.+?)\]\]/g, (_, label: string) =>
    // a claude.ai address in the copy becomes a real link (fixed host, our own copy, never user input)
    /^claude\.ai\/[a-z/-]+$/.test(label)
      ? `<a class="${m.ui} ${m.uiLink}" href="https://${label}" target="_blank" rel="noopener noreferrer">${label}</a>`
      : `<span class="${m.ui}">${label}</span>`,
  )
}

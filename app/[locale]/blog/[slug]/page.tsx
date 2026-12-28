import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import { MDXRemote } from "next-mdx-remote/rsc"
import rehypeShiki from "@shikijs/rehype"
import { getPostBySlug, getAllPostSlugs, getRelatedPosts, extractHeadings, extractFaq } from "@/lib/content"
import { getMdxComponents } from "@/components/mdx"
import { formatDate } from "@/lib/utils"
import { routing, bcp47, type Locale } from "@/i18n/routing"
import { alternatesFor, urlFor } from "@/lib/i18n/siblings"
import { rehypeLocalizeLinks } from "@/lib/i18n/rehype-localize-links"
import { setRequestLocale, getTranslations } from "next-intl/server"
import { frenchTypography, rehypeFrenchTypography } from "@/lib/french-typography"
import { Breadcrumbs } from "@/components/features/breadcrumbs"
import { JsonLd } from "@/components/seo/json-ld"
import { articleSchema, faqPageSchema, reviewSchema } from "@/lib/seo-schema"
import { getAuthorByName } from "@/lib/authors"
import { AuthorBio } from "@/components/blog/author-bio"
import { RelatedPosts } from "@/components/blog/related-posts"
import { InlineCta } from "@/components/blog/inline-cta"
import { ArticleEndCta } from "@/components/blog/article-end-cta"
import { isCommercialIntentPost } from "@/lib/inline-cta"
import { composeArticleBody } from "@/lib/article-body-compose"
import { PLAN_PICKER_PAGES, planPickerReady } from "@/lib/plan-picker-data"
import { ArticleWidget } from "@/components/blog/article-widget"
import { ClaudeConnectorCard } from "@/components/blog/claude-connector-card"
import { BrandBattleFrame } from "@/components/blog/brand-battle-frame"
import type { BrandBattleEngine } from "@/lib/brand-battle-widgets"
import { ApiCostFrame } from "@/components/blog/api-cost-frame"
import type { ApiCostPresetId } from "@/lib/api-cost-data"
import { getRuntimeApiCostStatus } from "@/lib/api-cost-evidence"
import { Avatar } from "@/components/ui/avatar"
import { ReportCta } from "@/components/services/report-cta"
import { geist } from "@/components/landing/v3/geist"
import hero from "@/components/blog/article-hero.module.css"
import { getImageProps } from "next/image"
import { coverArt } from "@/lib/blog-hero"

// Daily ISR. The blog is otherwise fully static, which would freeze the
// $MONTH/$YEAR title tokens (lib/seo-tokens.ts) at whatever month the site was
// last deployed. Revalidating once a day lets the month roll over on its own,
// within 24h of the 1st, while pages still serve from the static cache.
export const revalidate = 86400

export async function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    getAllPostSlugs(locale).map((slug) => ({ locale, slug }))
  )
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const post = getPostBySlug(slug, locale)
  if (!post) return {}

  return {
    // `absolute` opts out of the root "%s | GEO Toolbox" template. Google strips
    // that suffix from 38 of 40 sampled SERP appearances and re-adds the site
    // name on its own terms, while the +14 chars pushed 87% of posts past the
    // ~60-char display budget — truncating the differentiating half of the
    // title instead. Brand attribution in AI Overviews rides the citation's
    // own `source` field, never the title tag. See
    // seo-audits/geotoolbox-main/TITLE-BRAND-SUFFIX-AUDIT-2026-08-30.md
    title: { absolute: post.title },
    description: post.description,
    robots: post.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      url: urlFor("blog", slug, locale),
      locale: bcp47[locale as Locale].replace("-", "_"),
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      authors: [post.author],
      // Omit `images` when no frontmatter override, so Next auto-injects the
      // file-convention card from opengraph-image.tsx. A future `image:` in
      // frontmatter still wins.
      ...(post.image ? { images: [post.image] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
    // Self-canonical + reciprocal hreflang from the sibling map. Pre-FR this
    // returns only the canonical, so EN output is unchanged. The text/markdown
    // alternate advertises the .md twin served for AI agents (middleware.ts).
    alternates: {
      ...alternatesFor("blog", slug, locale),
      types: { "text/markdown": `${urlFor("blog", slug, locale)}.md` },
    },
  }
}

// Feature cards surfaced in the post footer "What's next" block. Same
// atmospheric tokens + accent colors as the /features tinted gallery so
// readers transitioning from article to product see continuity. `name` is
// the product's proper noun and stays untranslated across locales, matching
// how the feature pages themselves keep "Content Analyzer"/"Domain Overview"
// in the FR/ES hero eyebrow (messages/{fr,es}.json → featurePages.*.hero.eyebrow)
// — only `blurb` is locale copy. Was hardcoded EN-only until 2026-08-15 (Fable
// QA catch): every FR/ES article shipped these three cards in English, and the
// href had no locale prefix even though /[locale]/features/<slug> exists for
// all three.
const RELATED_FEATURES: Record<string, { slug: string; name: string; blurb: string; bg: string; border: string; dot: string }[]> = {
  en: [
    {
      slug: "geo-scan",
      name: "GEO Scan",
      blurb: "Measure how 8 AI engines cite your brand for any keyword. Baseline in minutes.",
      bg: "bg-[var(--surface-mint)]",
      border: "border-[var(--surface-mint-border)]",
      dot: "bg-accent-500",
    },
    {
      slug: "content-analyzer",
      name: "Content Analyzer",
      blurb: "Grade any URL A–F for AI citability. 21 signals with exact fixes.",
      bg: "bg-[var(--surface-lilac)]",
      border: "border-[var(--surface-lilac-border)]",
      dot: "bg-indigo-500",
    },
    {
      slug: "domain-overview",
      name: "Domain Overview",
      blurb: "The command center for your AI visibility. Aggregated across every scan.",
      bg: "bg-[var(--surface-steel)]",
      border: "border-[var(--surface-steel-border)]",
      dot: "bg-slate-500",
    },
  ],
  fr: [
    {
      slug: "geo-scan",
      name: "GEO Scan",
      blurb: "Mesurez comment 8 moteurs IA citent votre marque, pour n’importe quel mot-clé. Résultats en quelques minutes.",
      bg: "bg-[var(--surface-mint)]",
      border: "border-[var(--surface-mint-border)]",
      dot: "bg-accent-500",
    },
    {
      slug: "content-analyzer",
      name: "Content Analyzer",
      blurb: "Notez n’importe quelle URL de A à F pour la citabilité IA. 21 signaux, avec les correctifs exacts.",
      bg: "bg-[var(--surface-lilac)]",
      border: "border-[var(--surface-lilac-border)]",
      dot: "bg-indigo-500",
    },
    {
      slug: "domain-overview",
      name: "Domain Overview",
      blurb: "Le poste de commande de votre visibilité IA. Agrégé sur tous vos scans.",
      bg: "bg-[var(--surface-steel)]",
      border: "border-[var(--surface-steel-border)]",
      dot: "bg-slate-500",
    },
  ],
  es: [
    {
      slug: "geo-scan",
      name: "GEO Scan",
      blurb: "Mide cómo te citan 8 motores de IA para cualquier palabra clave. Resultados en minutos.",
      bg: "bg-[var(--surface-mint)]",
      border: "border-[var(--surface-mint-border)]",
      dot: "bg-accent-500",
    },
    {
      slug: "content-analyzer",
      name: "Content Analyzer",
      blurb: "Califica cualquier URL de A a F en citabilidad IA. 21 señales con las correcciones exactas.",
      bg: "bg-[var(--surface-lilac)]",
      border: "border-[var(--surface-lilac-border)]",
      dot: "bg-indigo-500",
    },
    {
      slug: "domain-overview",
      name: "Domain Overview",
      blurb: "El centro de mando de tu visibilidad en IA. Todos tus escaneos, en un solo lugar.",
      bg: "bg-[var(--surface-steel)]",
      border: "border-[var(--surface-steel-border)]",
      dot: "bg-slate-500",
    },
  ],
  de: [
    {
      slug: "geo-scan",
      name: "GEO Scan",
      blurb: "Miss, wie 8 KI-Engines deine Marke zu jedem Keyword zitieren. Ergebnis in Minuten.",
      bg: "bg-[var(--surface-mint)]",
      border: "border-[var(--surface-mint-border)]",
      dot: "bg-accent-500",
    },
    {
      slug: "content-analyzer",
      name: "Content Analyzer",
      blurb: "Bewerte jede URL von A bis F nach Zitierbarkeit durch KI. 21 Signale, samt der exakten Korrekturen.",
      bg: "bg-[var(--surface-lilac)]",
      border: "border-[var(--surface-lilac-border)]",
      dot: "bg-indigo-500",
    },
    {
      slug: "domain-overview",
      name: "Domain Overview",
      blurb: "Die Kommandozentrale für deine KI-Sichtbarkeit. Alle Scans in einer Ansicht.",
      bg: "bg-[var(--surface-steel)]",
      border: "border-[var(--surface-steel-border)]",
      dot: "bg-slate-500",
    },
  ],
}

export default async function BlogPost({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const post = getPostBySlug(slug, locale)
  if (!post) notFound()

  const t = await getTranslations("blog")
  const tc = await getTranslations("common")
  const isFr = locale === "fr"
  const typo = (s: string) => (isFr ? frenchTypography(s) : s)
  const author = getAuthorByName(post.author)
  const headings = extractHeadings(post.content)
  const faqs = extractFaq(post.content)
  const relatedPosts = getRelatedPosts(slug, 3, locale)
  const relatedFeatures = RELATED_FEATURES[locale] ?? RELATED_FEATURES.en
  const composed = composeArticleBody(post, planPickerReady)
  const mdxSource = composed.source
  const apiCostAsOf = new Date().toISOString().slice(0, 10)
  const apiCostStatus = composed.apiCost.injected
    ? getRuntimeApiCostStatus(apiCostAsOf)
    : { drifted: [] as string[], unpricedMissing: [] as string[] }

  // Cover art (2026-12-13): wide art behind the title on desktop, the card crop under the byline on
  // smaller screens; one <picture>, so a visitor downloads one file. Posts without a cover are unchanged.
  const art = coverArt(post)
  const artImg = art ? (() => {
    const common = { alt: "", sizes: "(min-width: 1024px) 62vw, 100vw", quality: 80 }
    const desk = getImageProps({ ...common, src: art.hero, width: 1920, height: 1080 }).props.srcSet
    const { props } = getImageProps({ ...common, src: art.card, width: art.cardW, height: art.cardH })
    return { desk, props }
  })() : null

  return (
    <>
      {/* Article hero: dark frame (2026-11-28 redesign); the body below keeps the light reading column */}
      <section className={`${hero.hero} ${artImg ? hero.withArt : ""} ${geist.variable}`}>
        <JsonLd
          data={[
            articleSchema({
              slug: post.slug,
              title: post.title,
              description: post.description,
              date: post.date,
              updated: post.updated,
              author: post.author,
              image: post.image,
              inLanguage: bcp47[locale as Locale],
              url: urlFor("blog", post.slug, locale),
            }),
            ...(faqs.length > 0 ? [faqPageSchema(faqs, bcp47[locale as Locale])] : []),
            ...(post.review
              ? [
                  reviewSchema({
                    slug: post.slug,
                    title: post.title,
                    description: post.description,
                    date: post.date,
                    updated: post.updated,
                    author: post.author,
                    url: urlFor("blog", post.slug, locale),
                    review: post.review,
                  }),
                ]
              : []),
          ]}
        />
        <div className={hero.inner}>
          <div className={hero.crumbs}><Breadcrumbs
            tone="dark"
            trail={[
              { name: t("home"), href: "/" },
              {
                name: "Blog",
                // Locale-aware, not an fr/en binary: the hardcoded ternary sent
                // every ES reader to the English blog index.
                href: locale === routing.defaultLocale ? "/blog" : `/${locale}/blog`,
              },
              { name: post.title, href: "" },
            ]}
          /></div>
          <header>
            {post.tags.length > 0 && (
              <div className={hero.tags}>
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className={hero.tag}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            <h1 className={hero.title}>
              {typo(post.title)}
            </h1>
            <p className={`speakable-summary ${hero.lead}`}>
              {typo(post.description)}
            </p>
            <div className={hero.byline}>
              {author ? (
                <Link
                  href={`/author/${author.slug}`}
                  className={hero.author}
                >
                  <Avatar name={author.name} src={author.avatar} size={28} />
                  <span>{author.name}</span>
                </Link>
              ) : (
                <span className={hero.author}>{post.author}</span>
              )}
              <span aria-hidden="true" className={hero.dot}>&middot;</span>
              <time dateTime={post.updated ?? post.date}>
                {post.updated
                  ? t("updated", { date: formatDate(post.updated, locale) })
                  : formatDate(post.date, locale)}
              </time>
              <span aria-hidden="true" className={hero.dot}>&middot;</span>
              <span>{t("minRead", { count: post.readingTime })}</span>
            </div>
          </header>
        </div>
        {artImg && (
          <div className={hero.art} aria-hidden="true">
            <picture>
              <source media="(min-width: 1024px)" srcSet={artImg.desk} sizes="62vw" />
              {/* eslint-disable-next-line jsx-a11y/alt-text -- art direction via getImageProps (alt="" in props); decorative */}
              <img {...artImg.props} fetchPriority="high" loading="eager" className={hero.artImg} />
            </picture>
          </div>
        )}
      </section>

      {/* Article body — 2-col layout with sticky TOC sidebar on desktop */}
      <section className="px-6 pb-16">
        <div className="mx-auto max-w-5xl">
          {/* Mobile TOC — collapsible */}
          {headings.length >= 4 && (
            <details className="group mb-10 rounded-2xl border border-gray-200 bg-gray-50 p-4 lg:hidden">
              <summary className="cursor-pointer list-none rounded-md font-mono text-[11px] font-semibold uppercase tracking-widest text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-4">
                  <span>
                    {t("inThisPost")}
                    <span className="ml-2 font-normal text-gray-500">
                      {t("sections", { count: headings.filter((h) => h.level === 2).length })}
                    </span>
                  </span>
                  <svg className="h-3 w-3 transition-transform duration-200 group-open:rotate-90" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 3l4 3-4 3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </summary>
              <ul className="mt-4 space-y-0.5">
                {headings.map((h) => (
                  <li key={h.slug} className={h.level === 3 ? "pl-4" : ""}>
                    <a
                      href={`#${h.slug}`}
                      className="-mx-2 block rounded px-2 py-2 text-[13.5px] leading-snug text-gray-700 transition-colors duration-200 hover:bg-white hover:text-accent-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-600"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}

          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)] lg:gap-14">
            {/* Desktop sticky TOC sidebar */}
            {headings.length >= 4 && (
              <aside className="hidden lg:block">
                <div className="sticky top-24">
                  <p className="mb-4 font-mono text-[11px] font-semibold uppercase tracking-widest text-gray-500">
                    {t("inThisPost")}
                  </p>
                  <nav aria-label="Article sections">
                    <ul className="space-y-2.5">
                      {headings.map((h) => (
                        <li key={h.slug} className={h.level === 3 ? "pl-4" : ""}>
                          <a
                            href={`#${h.slug}`}
                            className={`block rounded-r-md border-l-2 py-1 pl-3 text-[13px] leading-snug transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 ${
                              h.level === 2
                                ? "border-gray-200 font-medium text-gray-700 hover:border-accent-500 hover:text-accent-700"
                                : "border-gray-100 text-gray-500 hover:border-accent-400 hover:text-accent-600"
                            }`}
                          >
                            {h.text}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </nav>
                </div>
              </aside>
            )}

            {/* Article content */}
            <article className="prose prose-gray min-w-0 max-w-none prose-headings:tracking-tight prose-a:text-accent-700 prose-a:underline-offset-4 prose-strong:text-gray-900 prose-code:text-accent-700">
              <MDXRemote
                source={mdxSource}
                components={{
                  ...getMdxComponents(locale),
                  InlineCta: (props: { target?: Parameters<typeof InlineCta>[0]["target"] }) => (
                    <InlineCta {...props} locale={locale} slug={slug} />
                  ),
                  ArticleWidget: (props: { tool: Parameters<typeof ArticleWidget>[0]["tool"] }) => (
                    <ArticleWidget
                      {...props}
                      locale={locale}
                      slug={slug}
                      checkedAt={props.tool === "plan-picker" ? PLAN_PICKER_PAGES[`${locale}/${slug}`]?.checkedAt : undefined}
                    />
                  ),
                  ClaudeConnectorCard: () => <ClaudeConnectorCard locale={locale} slug={slug} />,
                  BrandBattleWidget: (props: { e1: BrandBattleEngine; e2: BrandBattleEngine }) => (
                    <BrandBattleFrame e1={props.e1} e2={props.e2} locale={locale} slug={slug} />
                  ),
                  ApiCostCalculator: (props: { preset: ApiCostPresetId; highlight?: string }) => (
                    <ApiCostFrame
                      preset={props.preset}
                      highlight={props.highlight}
                      locale={locale}
                      slug={slug}
                      asOf={apiCostAsOf}
                      drifted={apiCostStatus.drifted}
                      unpricedMissing={apiCostStatus.unpricedMissing}
                    />
                  ),
                  // Hand-embedded tag in 3 older posts: same slab as injected placements.
                  AiCrawlerCheckerWidget: () => <ArticleWidget tool="ai-crawler-checker" locale={locale} slug={slug} />,
                }}
                options={{
                  mdxOptions: {
                    rehypePlugins: [
                      [rehypeShiki, { themes: { light: "github-light", dark: "one-dark-pro" } }],
                      ...(isFr ? [rehypeFrenchTypography] : []),
                      // Localize hrefs on ALL anchors (incl. raw-HTML links inside
                      // `<table>` grids, which the `a` component override misses).
                      ...(locale !== routing.defaultLocale ? [rehypeLocalizeLinks(locale)] : []),
                    ],
                  },
                }}
              />
            </article>
          </div>

          {author && <AuthorBio author={author} locale={locale} />}

          {/* 2026-11-28: the in-article newsletter card was removed; the same sign-up sits in the
              site footer right below (two identical forms within one screen). */}

          <RelatedPosts posts={relatedPosts} locale={locale} />
        </div>
      </section>

      {/* SG_REPORT_PUSH_V1 (2026-09-22): the $1,250 Report, on the articles whose reader is
          shopping in our category — EN only, because /services/* is not localized. */}
      {locale === routing.defaultLocale && isCommercialIntentPost(post) && <ReportCta placement="article" />}

      {/* What's next — product pitch + related features */}
      <section className={`${hero.next} ${geist.variable} px-6 py-20 sm:py-24`}>
        <div className="mx-auto max-w-5xl">
          <div className="mb-10 flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#cdff00]">
                {t("whatsNext")}
              </p>
              <h2 className={`mt-2 ${hero.nextTitle}`}>
                {t("putIntoPractice")}
              </h2>
              <p className="mt-2 max-w-xl text-[15px] text-[#b5bbb0]">
                {t("whatsNextCopy")}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
              <ArticleEndCta
                label={tc("tryForFree")}
                slug={slug}
                locale={locale}
                className="inline-flex shrink-0 items-center gap-2 rounded-[3px] bg-[#cdff00] px-6 py-3 text-[14.5px] font-semibold text-[#070808] transition-all duration-200 hover:bg-[#dbff4d] active:translate-y-[1px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#cdff00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070808]"
              />
              {/* Commercial-intent articles: the reader is tool-shopping — give
                  them the pricing page, and (EN) the done-for-you route too.
                  Resolved through `post.donorSlug`, not the locale slug: the
                  hand-maintained twin list had drifted to 1 of 10, so 9
                  localized commercial-intent articles rendered no pricing
                  link at all. */}
              {isCommercialIntentPost(post) && (
                <p className="text-[13px] text-[#b5bbb0]">
                  <Link
                    href={locale === routing.defaultLocale ? "/pricing" : `/${locale}/pricing`}
                    className="font-semibold text-[#cdff00] hover:text-[#dbff4d]"
                  >
                    {t("seePricing")}
                  </Link>
                  {/* /services/ai-seo-agency is EN-only (spec §10 P3) — locale
                      check, not an fr/en binary: `!isFr` alone would leak this
                      English-only link to ES readers the moment an ES slug
                      joins COMMERCIAL_INTENT_SLUGS. */}
                  {locale === routing.defaultLocale && (
                    <>
                      {" · "}
                      <Link href="/services/ai-seo-agency" className="font-semibold text-[#cdff00] hover:text-[#dbff4d]">
                        {t("dfyLink")}
                      </Link>
                    </>
                  )}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {relatedFeatures.map((f) => (
              <Link
                key={f.slug}
                href={locale === routing.defaultLocale ? `/features/${f.slug}` : `/${locale}/features/${f.slug}`}
                className="group/card block rounded-[8px] border border-[#2d332d] bg-[#0d0f0e] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cdff00] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#cdff00] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070808]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#cdff00]" aria-hidden="true" />
                    <h3 className="text-[15px] font-semibold tracking-tight text-white">{f.name}</h3>
                  </div>
                  <svg
                    className="h-3.5 w-3.5 shrink-0 text-[#959c91] transition-transform group-hover/card:translate-x-0.5 group-hover/card:text-[#cdff00]"
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M4 7h6m0 0L7 4m3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#b5bbb0]">{f.blurb}</p>
              </Link>
            ))}
          </div>

          <div className="mt-10 flex items-center justify-center">
            <Link
              href={locale === routing.defaultLocale ? "/blog" : `/${locale}/blog`}
              className="inline-flex items-center gap-1.5 rounded-sm text-[13px] font-semibold text-[#b5bbb0] transition-colors duration-200 hover:text-[#cdff00] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10 7H4m0 0l3-3m-3 3l3 3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {t("backToPosts")}
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

import { getAllPosts } from "@/lib/content"
import { formatDate } from "@/lib/utils"
import Link from "next/link"
import { getTranslations, getLocale } from "next-intl/server"
import Image from "next/image"
import { coverArt } from "@/lib/blog-hero"
import { primaryTopic } from "@/lib/blog-topics"
import c from "./latest-covers.module.css"

/** The part of a title before its colon or question mark: the cover's big words. */
function shortTitle(title: string) {
  const cut = title.search(/\s?[:?]/)
  return (cut > 0 ? title.slice(0, cut) : title).trim()
}

export async function LatestPosts({ index, covers = false }: { index?: string; covers?: boolean } = {}) {
  const locale = await getLocale()
  const t = await getTranslations("home.latestPosts")
  const topics = await getTranslations("blogTopics")
  const blogBase = locale === "en" ? "" : `/${locale}`
  const posts = getAllPosts(locale).slice(0, 3)
  if (posts.length === 0) return null

  const [featured, ...secondary] = posts
  const hasSecondary = secondary.length > 0
  // Homepage v3 (2026-12-13): three equal cover cards when every one of the three posts has cover art.
  const arts = posts.map(p => coverArt(p))
  const coverGrid = covers && posts.length === 3 && arts.every(Boolean)

  return (
    <section className="bg-white px-5 py-[50px] sm:px-7 sm:py-[70px]">
      <div className="mx-auto max-w-[1104px]">
        {/* Editorial header */}
        <div className="flex items-end justify-between gap-8">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-accent-700">
              {index ? <><span>{index}</span><span aria-hidden="true" className="mx-2.5 text-gray-400">|</span><span className="text-gray-600">{t("eyebrow")}</span></> : t("eyebrow")}
            </p>
            <h2 className="mt-3 text-[32px] font-medium leading-[1.13] tracking-[-0.045em] text-gray-900 sm:text-[clamp(30px,3.5vw,46px)]">
              {t("heading")}
            </h2>
          </div>
          <Link
            href={`${blogBase}/blog`}
            className="hidden shrink-0 text-sm font-semibold text-gray-700 hover:text-accent-700 transition-colors sm:inline-flex items-center gap-1.5"
          >
            {t("allPosts")}
            <svg className="h-3.5 w-3.5" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 7h6m0 0L7 4m3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>

        {coverGrid ? (
          <div className={c.grid}>
            {posts.map((post, i) => (
              <Link key={post.slug} href={`${blogBase}/blog/${post.slug}`} className={`group ${c.card}`}>
                <div className={c.cover}>
                  <Image src={arts[i]!.hero} alt="" width={1920} height={1080} sizes="(min-width: 1024px) 360px, 100vw" className={c.art} />
                  <div className={c.copy} aria-hidden="true">
                    <p className={c.kicker}>{topics(primaryTopic(post).slug)}</p>
                    <p className={c.big}><mark>{shortTitle(post.title)}</mark></p>
                  </div>
                </div>
                <h3 className="mt-4 text-[17px] font-semibold leading-snug tracking-tight text-gray-900 transition-colors">{post.title}</h3>
                <p className="mt-2 font-mono text-[11px] text-gray-600"><time dateTime={post.date}>{formatDate(post.date, locale)}</time></p>
              </Link>
            ))}
          </div>
        ) : hasSecondary ? (
          /* Featured + secondary — asymmetric */
          <div className="mt-7 grid grid-cols-1 gap-10 sm:mt-11 lg:grid-cols-[7fr_5fr] lg:gap-16">
            <Link href={`${blogBase}/blog/${featured.slug}`} className="group block">
              <div className="flex items-center gap-3">
                {featured.tags.slice(0, 1).map((tag) => (
                  <span key={tag} className="font-mono text-[11px] font-semibold uppercase tracking-widest text-accent-700">
                    {tag}
                  </span>
                ))}
                <span className="h-px flex-1 bg-gray-200" />
                <time className="font-mono text-[11px] text-gray-600" dateTime={featured.date}>
                  {formatDate(featured.date)}
                </time>
              </div>
              <h3 className="mt-5 text-[clamp(1.5rem,2.8vw,2rem)] font-bold leading-tight tracking-tight text-gray-900 transition-colors group-hover:text-accent-700">
                {featured.title}
              </h3>
              <p className="mt-4 max-w-prose text-base leading-relaxed text-gray-600">
                {featured.description}
              </p>
              <p className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-700">
                {t("read")}
                <svg className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 7h6m0 0L7 4m3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </p>
            </Link>

            <div className="divide-y divide-gray-200">
              {secondary.map((post) => (
                <Link
                  key={post.slug}
                  href={`${blogBase}/blog/${post.slug}`}
                  className="group block py-6 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    {post.tags.slice(0, 1).map((tag) => (
                      <span key={tag} className="font-mono text-[10px] font-semibold uppercase tracking-widest text-accent-700">
                        {tag}
                      </span>
                    ))}
                    <time className="font-mono text-[10px] text-gray-600" dateTime={post.date}>
                      {formatDate(post.date)}
                    </time>
                  </div>
                  <h3 className="mt-2 text-lg font-semibold leading-snug tracking-tight text-gray-900 transition-colors group-hover:text-accent-700">
                    {post.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-gray-600">
                    {post.description}
                  </p>
                </Link>
              ))}
              <Link
                href={`${blogBase}/blog`}
                className="group block pt-6 text-sm font-semibold text-gray-700 transition-colors hover:text-accent-700 sm:hidden"
              >
                {t("allPosts")}{" "}&rarr;
              </Link>
            </div>
          </div>
        ) : (
          /* Single-post fallback — centered editorial card when secondary is empty */
          <div className="mt-7 sm:mt-11">
            <Link
              href={`${blogBase}/blog/${featured.slug}`}
              className="group block rounded-3xl border border-gray-200 bg-gray-50/60 p-8 transition-all hover:border-accent-300 hover:bg-white hover:shadow-[0_20px_40px_-20px_rgba(15,23,42,0.1)] sm:p-12"
            >
              <div className="flex items-center gap-3">
                {featured.tags.slice(0, 1).map((tag) => (
                  <span key={tag} className="font-mono text-[11px] font-semibold uppercase tracking-widest text-accent-700">
                    {tag}
                  </span>
                ))}
                <span className="h-px flex-1 bg-gray-200" />
                <time className="font-mono text-[11px] text-gray-600" dateTime={featured.date}>
                  {formatDate(featured.date)}
                </time>
              </div>
              <h3 className="mt-6 max-w-3xl text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold leading-tight tracking-tight text-gray-900 transition-colors group-hover:text-accent-700">
                {featured.title}
              </h3>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-gray-600">
                {featured.description}
              </p>
              <p className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-700">
                {t("readGuide")}
                <svg className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 7h6m0 0L7 4m3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </p>
            </Link>
          </div>
        )}

        {!hasSecondary && (
          <Link
            href={`${blogBase}/blog`}
            className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-gray-700 transition-colors hover:text-accent-700 sm:hidden"
          >
            {t("allPosts")}{" "}&rarr;
          </Link>
        )}
      </div>
    </section>
  )
}

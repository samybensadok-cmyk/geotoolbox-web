import type { Post } from "./content"
import heroes from "./blog-heroes.generated.json"
import covers from "./blog-covers.json"

// Card hero = the article's own lead image, chosen at build time by
// scripts/gen-blog-heroes.mjs (see the rationale there). No filesystem access at
// request time. undefined means the card uses the generated thumbnail.
export type HeroImage = { src: string; width: number; height: number; contain: boolean }

// Cover art (2026-12-13): one locale-neutral illustration per article concept, keyed by the EN
// slug (twins resolve through donorSlug, so every locale shares the same image). The card crop
// replaces the lead image on archive cards; the wide art sits behind the article hero title.
type Cover = { card: string; hero: string; cardW: number; cardH: number }
type CoverPost = Pick<Post, "slug" | "locale"> & { donorSlug?: string }

export function coverArt(post: CoverPost): Cover | undefined {
  const key = post.locale === "en" ? post.slug : post.donorSlug ?? post.slug
  return (covers as Record<string, Cover>)[key]
}

export function heroImage(post: CoverPost): HeroImage | undefined {
  const c = coverArt(post)
  if (c) return { src: c.card, width: c.cardW, height: c.cardH, contain: false }
  return (heroes as Record<string, HeroImage>)[`${post.locale}/${post.slug}`]
}

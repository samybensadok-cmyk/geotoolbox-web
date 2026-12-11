// Retired blog URLs returning HTTP 410 Gone (both HTML and .md twin).
// Keep entries live indefinitely so search engines process the 410 cleanly;
// never disallow these paths in robots.txt.
export const RETIRED_BLOG_PATHS = new Set<string>([
  "/fr/blog/alternatives-semrush",
  "/fr/blog/alternatives-ahrefs",
  "/fr/blog/avis-semrush",
  "/fr/blog/semrush-vs-ahrefs",
  "/de/blog/semrush-alternativen",
  "/de/blog/ahrefs-alternativen",
  "/de/blog/semrush-erfahrungen",
  "/de/blog/semrush-vs-ahrefs",
  "/es/blog/semrush-precios",
  "/es/blog/alternativas-semrush",
  "/es/blog/semrush-vs-ahrefs",
  "/blog/semrush-review",
  "/blog/semrush-vs-ahrefs",
  "/blog/semrush-alternatives",
  "/blog/ahrefs-alternatives",
])

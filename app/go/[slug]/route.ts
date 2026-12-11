import { NextResponse, type NextRequest } from "next/server"
import { getGoRedirect } from "@/lib/go-redirects"

/**
 * Legacy `/go/<slug>` handler. The blog has no affiliate links since December
 * 2026; old copies of pages still link here, so each known slug 301s to the
 * vendor's plain homepage (lib/go-redirects.ts). No tracking, no UTM, no logging.
 * `/go/` stays Disallow-ed in robots.txt and every response is noindex.
 */

export const dynamic = "force-dynamic"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const dest = getGoRedirect(slug)

  if (!dest) {
    return new NextResponse("Unknown link", {
      status: 404,
      headers: { "X-Robots-Tag": "noindex, nofollow" },
    })
  }

  const res = NextResponse.redirect(dest, 301)
  res.headers.set("X-Robots-Tag", "noindex, nofollow")
  return res
}

/**
 * SG_GA4_EVENTS_V1 (2026-07-18) — GA4 event helper for the marketing site.
 *
 * GA4 is loaded globally by `@next/third-parties/google` (see
 * components/analytics/google-analytics.tsx), which puts `gtag` on `window`. No
 * provider or context is needed — any client component can import `trackEvent`
 * and call it directly.
 *
 * Every call is guarded and swallowed: analytics must never break a form submit
 * or a tool result. A missing NEXT_PUBLIC_GA_ID, an ad-blocker, or SSR all end up
 * as a silent no-op rather than a thrown TypeError inside a submit handler.
 */

type GtagParams = Record<string, unknown>

declare global {
  interface Window {
    gtag?: (command: string, eventName: string, params?: GtagParams) => void
  }
}

/**
 * KEY EVENTS (counted as conversions in GA4 → and therefore in the AI Traffic
 * ROI tab). Keep this list SHORT: the ROI tab sums all key events into a single
 * number, so every addition dilutes "AI conversion rate" into meaninglessness.
 *
 *   purchase       — paid subscription (fired server-side from the Stripe webhook)
 *   sign_up        — account created (fired in the app, js/auth.js)
 *   generate_lead  — contact form submitted (fired here)
 *
 * Everything else below is tracked for funnel analysis but must NOT be marked as
 * a key event in the GA4 admin.
 */
export type AnalyticsEvent =
  | "generate_lead"
  | "sign_up"
  | "login"
  | "begin_checkout"
  | "purchase"
  | "free_tool_used"
  | "newsletter_signup"
  | "select_item"
  | "app_cta_click"
  // SG_BLOG_CTA_V2 (2026-09-01): blog → product path. NOT a key event. The blog
  // is the only surface with real traffic (~1,400 organic clicks in Aug 2026)
  // and until now NOTHING recorded whether any of it reached the product: the
  // CTAs carried no attribution, and `/app/*` is a rewrite to the Replit PHP
  // backend, which sets no client-side analytics and stores no landing params
  // (verified 2026-09-01 — no `$_GET['ref']` reader, no utm capture on signup).
  // This event is fired on the Next.js side, BEFORE that hop, so the click is
  // countable even though the destination is not.
  // Params: placement ("inline" | "article_end"), cta_target, article, locale.
  | "blog_cta_click"
  // SG_PROMO_V2 (2026-08-15): sitewide offer banner funnel. NOT key events —
  // they exist so banner variants can be judged on view→click→dismiss and
  // joined to begin_checkout/purchase via the `promo_variant` param.
  | "promo_banner_view"
  | "promo_banner_click"
  | "promo_banner_dismiss"
  // SG_PROMO_EXIT_V1 (2026-08-15): exit-intent popup funnel, same non-key-event
  // reasoning as the banner triplet above.
  | "promo_exit_view"
  | "promo_exit_click"
  | "promo_exit_dismiss"
  // SG_REPORT_PUSH_V1 (2026-09-22): the $1,250 Report card on commercial-intent articles and the
  // /tools pages. The sitewide scan banner and the Report exit popup reuse the promo_banner_* /
  // promo_exit_* triplets above with promo_variant = "scan-2026-09" / "report-2026-09", so the
  // existing GA4 explorations keep working. Params: placement ("article" | "tools"), page_path.
  | "report_cta_view"
  | "report_cta_click"
  // SG_SERVICE_CLICKS_V1 (2026-11-28): booking and buy clicks on the done-for-you service funnel. NOT key events.
  // Both fire from ONE delegated listener (components/analytics/cta-click-tracker.tsx, mounted in RootShell), so
  // every Calendly or service-checkout link on the site is counted, labelled or not.
  //   book_call_click   — any link to calendly.com
  //   service_buy_click — any link to the direct-buy checkout (/app/?action=service_checkout&item=...)
  // Params: placement (nearest `data-cta-placement`, else "unlabelled"), page_path, cta_target (href without
  // query string); service_buy_click also carries `item` (report | article | cluster_sprint), since the target
  // path is the same for all three.
  | "book_call_click"
  | "service_buy_click"
  // SG_AFFILIATE_CLICKS_V1 (2026-12-03): a reader clicked an affiliate redirect (/go/<slug>). NOT a key event.
  // Fired by the same delegated listener (cta-click-tracker.tsx). Partner dashboards count every hit on the
  // redirect, bots and link checkers included; this event only fires in a real browser that ran our JS and
  // accepted analytics, so it is the human floor. The raw server-side count is the `go_click` log line in
  // app/go/[slug]/route.ts. Params: slug, ref (the ?ref= placement tag, "" if none), placement, page_path.
  | "affiliate_click"
  // SG_HOME_FILTER_AB_V1 (2026-11-30): the homepage's two engine filters (orbit + sources workbench). NOT key events.
  // A/B test: half of page views get a one-pass slideshow on top of the static hints (components/landing/v3/
  // engine-autoplay.tsx; assignment per page view, nothing stored on the device).
  //   home_filter_view  — a screen came into view once on this page view. Params: screen ("orbit" | "workbench"),
  //                       ab_variant ("hints" | "slideshow"), reduced_motion (bool), design_version.
  //   home_filter_click — the visitor chose an engine. Params: screen, engine, source ("control" | "target" |
  //                       "keyboard"), ab_variant, autoplay_state, design_version.
  | "home_filter_view"
  | "home_filter_click"

export function trackEvent(name: AnalyticsEvent, params: GtagParams = {}): void {
  try {
    if (typeof window === "undefined" || typeof window.gtag !== "function") return
    window.gtag("event", name, params)
  } catch {
    /* analytics must never break the surrounding flow */
  }
}

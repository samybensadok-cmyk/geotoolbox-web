import type { CSSProperties, ReactNode } from "react"

/**
 * Dark share cards (2026-11-28 redesign): the Open Graph images follow the site's dark kit
 * (components/brand/dark-kit.module.css). Near-black ground, white display type, hairline
 * borders, small uppercase labels in the subtle grey, square 3px corners. Lime is used ONCE
 * per card: the "G" logo tile, as in the site header. States inside a panel (cited / missed,
 * done / to do) are told apart by white vs grey and filled vs hollow, never by extra colors.
 *
 * Satori (next/og) subset only: inline styles, flexbox, and every element with more than one
 * child carries display: flex. Every card passes `fonts: loadOgFonts()` (./og-fonts: local TTFs,
 * no network): DM Sans 400/500/700 for text, DM Mono 500 for labels. Weights between those snap
 * to the nearest loaded one.
 */
export const OG = {
  bg: "#070808",
  surface: "#0d0f0e",
  surface2: "#131614",
  line: "#1e221e",
  lineStrong: "#2d332d",
  lineButton: "#3a4139",
  text: "#f4f6f2",
  white: "#ffffff",
  muted: "#b5bbb0",
  subtle: "#959c91",
  accent: "#cdff00",
  accentInk: "#070808",
  mono: "DM Mono",
} as const

/** Full-bleed card ground: near-black with a faint neutral top glow (kept white, not lime, so the
 *  logo tile stays the only lime on the card). */
export const ogRoot: CSSProperties = {
  width: "100%",
  height: "100%",
  display: "flex",
  background: OG.bg,
  backgroundImage: "radial-gradient(circle at 22% 0%, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0) 52%)",
  fontFamily: "DM Sans",
}

/** Small uppercase label ("CHECKS LIVE", "ENGINES"). Spread it, then add size and margins. */
export const ogLabel: CSSProperties = {
  display: "flex",
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: "0.14em",
  color: OG.subtle,
  textTransform: "uppercase",
  fontFamily: OG.mono,
}

/** Right-hand panel: hairline frame on the surface tone. Pass the card's own padding / gap. */
export function ogPanel(extra?: CSSProperties): CSSProperties {
  return {
    display: "flex",
    flexDirection: "column",
    background: OG.surface,
    border: `1px solid ${OG.lineStrong}`,
    borderRadius: 12,
    boxShadow: "0 30px 80px -30px rgba(0, 0, 0, 0.9)",
    width: "100%",
    ...extra,
  }
}

/** Square tag (replaces the old pastel pills): surface-2 fill, hairline, light text. */
export const ogTag: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: 13,
  fontWeight: 700,
  color: OG.text,
  background: OG.surface2,
  border: `1px solid ${OG.lineStrong}`,
  borderRadius: 3,
  padding: "4px 12px",
}

/** Logo: lime square tile with a dark "G", then the name in white (same as the site header). */
export function OgLogo({ tile = 40, name = 22 }: { tile?: number; name?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: tile, height: tile, borderRadius: 3, background: OG.accent }}>
        <span style={{ fontSize: Math.round(tile / 2), fontWeight: 700, color: OG.accentInk }}>G</span>
      </div>
      <span style={{ fontSize: name, fontWeight: 700, color: OG.white, letterSpacing: "-0.01em" }}>GEO Toolbox</span>
    </div>
  )
}

/**
 * The two-column card used by the feature and service pages: logo, label, headline, subline and
 * page URL on the left, the page's own illustration panel (children) on the right.
 */
export function OgSplitCard({
  kicker,
  title,
  titleSize = 56,
  sub,
  url,
  panelWidth = 420,
  children,
}: {
  kicker: string
  title: string
  titleSize?: number
  sub: string
  url: string
  panelWidth?: number
  children: ReactNode
}) {
  return (
    <div style={{ ...ogRoot, padding: "60px 80px" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, paddingRight: 40 }}>
        <div style={{ display: "flex", marginBottom: 40 }}>
          <OgLogo />
        </div>
        <div style={{ ...ogLabel, fontSize: 13, letterSpacing: "0.14em", marginBottom: 14 }}>{kicker}</div>
        <div style={{ display: "flex", fontSize: titleSize, fontWeight: 700, lineHeight: 1.05, color: OG.white, letterSpacing: "-0.03em" }}>{title}</div>
        <div style={{ display: "flex", fontSize: 20, color: OG.muted, marginTop: 20, lineHeight: 1.4 }}>{sub}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: "auto", paddingTop: 18, borderTop: `1px solid ${OG.line}`, fontSize: 15, color: OG.subtle, fontFamily: OG.mono }}>
          {url}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: panelWidth }}>{children}</div>
    </div>
  )
}

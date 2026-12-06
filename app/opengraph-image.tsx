import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { OG, OgLogo, ogRoot } from "@/lib/og/dark-og"

export const alt = "GEO Toolbox: AI Search Analytics"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          ...ogRoot,
          flexDirection: "column",
          justifyContent: "center",
          padding: "60px 80px",
        }}
      >
        {/* Logo */}
        <div style={{ display: "flex", marginBottom: 40 }}>
          <OgLogo tile={40} name={24} />
        </div>

        {/* Headline */}
        <div
          style={{
            display: "flex",
            fontSize: 56,
            fontWeight: 700,
            lineHeight: 1.1,
            color: OG.white,
            letterSpacing: "-0.03em",
            maxWidth: 800,
          }}
        >
          Get your brand cited by AI
        </div>

        {/* Subtitle */}
        <div
          style={{
            display: "flex",
            fontSize: 22,
            color: OG.muted,
            marginTop: 20,
            maxWidth: 600,
            lineHeight: 1.4,
          }}
        >
          15 features to measure and own your visibility across eight AI engines.
        </div>

        {/* Bottom bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            marginTop: "auto",
            paddingTop: 22,
            borderTop: `1px solid ${OG.line}`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: OG.surface,
              border: `1px solid ${OG.lineStrong}`,
              borderRadius: 3,
              padding: "6px 14px",
              fontSize: 14,
              color: OG.text,
              fontWeight: 600,
              fontFamily: OG.mono,
            }}
          >
            <div style={{ display: "flex", width: 6, height: 6, borderRadius: 1, background: OG.text }} />
            geotoolbox.ai
          </div>
          <span style={{ fontSize: 14, color: OG.subtle }}>8 AI engines &middot; Visibility score &middot; Citability analysis</span>
        </div>
      </div>
    ),
    { ...size, fonts: loadOgFonts() }
  )
}

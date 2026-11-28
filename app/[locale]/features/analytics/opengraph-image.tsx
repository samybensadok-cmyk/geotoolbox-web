import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { OG, OgSplitCard, ogLabel, ogPanel } from "@/lib/og/dark-og"

export const alt = "Analytics: GSC + GA4 dashboard for AI search"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  const bars = [32, 48, 41, 55, 60, 64, 72, 68, 75, 82, 78, 88]
  const maxBar = Math.max(...bars)

  return new ImageResponse(
    (
      <OgSplitCard
        kicker="Analytics"
        title="The dashboard for AI search."
        titleSize={58}
        sub="GSC + GA4, rebuilt around AI citations. Quick wins, content decay, click share."
        url="geotoolbox.ai/features/analytics"
        panelWidth={440}
      >
        {/* Right: metric card with sparkline */}
        <div style={ogPanel({ padding: "36px 32px" })}>
          <div style={ogLabel}>AI visibility score</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 8 }}>
            <span style={{ fontSize: 96, fontWeight: 700, color: OG.white, letterSpacing: "-0.04em", lineHeight: 1, fontFamily: OG.mono }}>72</span>
            <span style={{ fontSize: 20, color: OG.subtle, fontFamily: OG.mono }}>/100</span>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 4, marginTop: 24, height: 80, borderBottom: `1px solid ${OG.lineStrong}` }}>
            {bars.map((v, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  borderRadius: 2,
                  background: OG.text,
                  opacity: 0.18 + (i / bars.length) * 0.78,
                  height: `${(v / maxBar) * 100}%`,
                }}
              />
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 18, fontSize: 13, color: OG.subtle }}>
            <span>12 weeks</span>
            <span style={{ color: OG.white, fontWeight: 700 }}>+24 points</span>
          </div>
        </div>
      </OgSplitCard>
    ),
    { ...size, fonts: loadOgFonts() }
  )
}

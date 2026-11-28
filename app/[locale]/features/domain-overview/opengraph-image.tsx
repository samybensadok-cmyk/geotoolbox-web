import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { OG, OgSplitCard, ogLabel, ogPanel } from "@/lib/og/dark-og"

export const alt = "Domain Overview: AI visibility command center"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  return new ImageResponse(
    (
      <OgSplitCard
        kicker="Domain Overview"
        title="The command center for your AI visibility."
        titleSize={58}
        sub="Every scan, every citation, every competitor, aggregated."
        url="geotoolbox.ai/features/domain-overview"
        panelWidth={420}
      >
        {/* Right: stat tiles */}
        <div style={ogPanel({ padding: "32px 28px" })}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, paddingBottom: 16, borderBottom: `1px solid ${OG.line}` }}>
            <div style={{ display: "flex", width: 8, height: 8, borderRadius: 1, background: OG.text }} />
            <span style={{ fontFamily: OG.mono, fontSize: 14, fontWeight: 600, color: OG.white }}>geotoolbox.ai</span>
          </div>

          {/* Two tiles per row: satori has no calc(), so 48% + space-between gives the 2 x 2 grid. */}
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 10, marginTop: 18 }}>
            {[
              { label: "Visibility", value: "72", unit: "/100", trend: "+8" },
              { label: "Cited pages", value: "34", unit: "pages", trend: "+5" },
              { label: "Competitors", value: "12", unit: "domains", trend: "+2" },
              { label: "Co-cited", value: "47", unit: "domains", trend: "+12" },
            ].map((s) => (
              <div
                key={s.label}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  padding: 14,
                  background: OG.surface2,
                  border: `1px solid ${OG.line}`,
                  borderRadius: 6,
                  width: "48%",
                }}
              >
                <span style={{ ...ogLabel, fontSize: 10, letterSpacing: "0.12em" }}>{s.label}</span>
                <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 6 }}>
                  <span style={{ fontSize: 26, fontWeight: 700, color: OG.white, fontFamily: OG.mono }}>{s.value}</span>
                  <span style={{ fontSize: 11, color: OG.subtle, fontFamily: OG.mono }}>{s.unit}</span>
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, color: OG.muted, fontFamily: OG.mono, marginTop: 2 }}>{s.trend} wk</span>
              </div>
            ))}
          </div>
        </div>
      </OgSplitCard>
    ),
    { ...size, fonts: loadOgFonts() }
  )
}

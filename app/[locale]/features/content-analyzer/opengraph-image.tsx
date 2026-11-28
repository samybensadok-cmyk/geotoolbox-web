import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { OG, OgSplitCard, ogLabel, ogPanel } from "@/lib/og/dark-og"

export const alt = "Content Analyzer: page-level AI citability audit"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  return new ImageResponse(
    (
      <OgSplitCard
        kicker="Content Analyzer"
        title="Grade any page A–F for AI citability."
        titleSize={58}
        sub="21 signals. Citability, Readability, Access. In under 60 seconds."
        url="geotoolbox.ai/features/content-analyzer"
        panelWidth={420}
      >
        {/* Right: grade card */}
        <div style={ogPanel({ padding: "40px 36px" })}>
          <div style={{ display: "flex", fontSize: 13, color: OG.subtle, fontFamily: OG.mono }}>geotoolbox.ai</div>
          <div style={{ ...ogLabel, marginTop: 18 }}>Citability grade</div>
          <div style={{ display: "flex", fontSize: 140, fontWeight: 700, lineHeight: 1, color: OG.white, letterSpacing: "-0.04em", marginTop: 4 }}>
            B+
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 22, paddingTop: 12, borderTop: `1px solid ${OG.line}` }}>
            {[
              { label: "Clarity", score: "4.2" },
              { label: "Authority", score: "3.1" },
              { label: "Access", score: "4.8" },
            ].map((r) => (
              <div key={r.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 15, padding: "4px 0" }}>
                <span style={{ color: OG.text, fontWeight: 600 }}>{r.label}</span>
                <span style={{ color: OG.white, fontWeight: 700, fontFamily: OG.mono }}>{r.score}</span>
              </div>
            ))}
          </div>
        </div>
      </OgSplitCard>
    ),
    { ...size, fonts: loadOgFonts() }
  )
}

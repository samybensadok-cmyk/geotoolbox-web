import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { OG, OgSplitCard, ogLabel, ogPanel, ogTag } from "@/lib/og/dark-og"

export const alt = "PR Coverage Tracker: prove your earned media shows up in AI"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  return new ImageResponse(
    (
      <OgSplitCard
        kicker="PR Coverage Tracker"
        title="Prove your earned media shows up in AI."
        titleSize={56}
        sub="Live, indexed, on-message, and cited by AI — for every placement you earned."
        url="geotoolbox.ai/features/pr-coverage-tracker"
        panelWidth={420}
      >
        {/* Right: status card */}
        <div style={ogPanel({ padding: "36px 32px" })}>
          <div style={{ display: "flex", fontSize: 13, color: OG.subtle, fontFamily: OG.mono }}>geotoolbox.ai</div>
          <div style={{ ...ogLabel, marginTop: 18 }}>Coverage check</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 20 }}>
            {[
              { label: "Live", value: "Indexed" },
              { label: "Blocked", value: "In Google" },
              { label: "Cited by AI", value: "ChatGPT · Perplexity" },
            ].map((r) => (
              <div key={r.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <div style={ogTag}>{r.label}</div>
                <div style={{ display: "flex", fontSize: 14, color: OG.muted }}>{r.value}</div>
              </div>
            ))}
          </div>
        </div>
      </OgSplitCard>
    ),
    { ...size, fonts: loadOgFonts() },
  )
}

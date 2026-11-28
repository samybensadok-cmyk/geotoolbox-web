import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { OG, OgSplitCard, ogLabel, ogPanel, ogTag } from "@/lib/og/dark-og"

export const alt = "White-Label Client Reports: branded AI visibility reporting"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  return new ImageResponse(
    (
      <OgSplitCard
        kicker="White-Label Reports"
        title="Your brand on the report. Not ours."
        titleSize={56}
        sub="A monthly client-facing AI-visibility report — your logo, your colors, your footer."
        url="geotoolbox.ai/features/white-label-reports"
        panelWidth={420}
      >
        <div style={ogPanel({ padding: "36px 32px" })}>
          <div style={{ display: "flex", fontSize: 13, color: OG.subtle, fontFamily: OG.mono }}>youragency.com</div>
          <div style={{ ...ogLabel, marginTop: 18 }}>Monthly report</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 20 }}>
            {[
              { label: "Your logo", value: "On every page" },
              { label: "Sent monthly", value: "Automatic" },
              { label: "Shared link", value: "No login needed" },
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

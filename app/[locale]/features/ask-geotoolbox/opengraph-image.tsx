import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { OG, OgSplitCard, ogLabel, ogPanel, ogTag } from "@/lib/og/dark-og"

export const alt = "Ask GeoToolBox: AI analyst chat over your own AI visibility data"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  return new ImageResponse(
    (
      <OgSplitCard
        kicker="Ask GeoToolBox"
        title="Stop digging through dashboards. Just ask."
        titleSize={56}
        sub="An AI analyst that answers from your own tracked visibility data — with the report behind every claim."
        url="geotoolbox.ai/features/ask-geotoolbox"
        panelWidth={420}
      >
        <div style={ogPanel({ padding: "36px 32px" })}>
          <div style={{ display: "flex", fontSize: 13, color: OG.subtle, fontFamily: OG.mono }}>geotoolbox.ai</div>
          <div style={{ ...ogLabel, marginTop: 18 }}>Ask a question</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 20 }}>
            {[
              { label: "Why did citations drop?", value: "Movers report" },
              { label: "Who cites us less?", value: "Gap analysis" },
              { label: "Fix first?", value: "Action cards" },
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

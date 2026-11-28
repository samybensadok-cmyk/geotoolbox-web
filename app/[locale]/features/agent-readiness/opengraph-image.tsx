import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { OG, OgSplitCard, ogLabel, ogPanel } from "@/lib/og/dark-og"

export const alt = "Agent Readiness: site-level AI agent and crawler readiness scan"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  return new ImageResponse(
    (
      <OgSplitCard
        kicker="Agent Readiness"
        title="Can AI agents reach and read your site?"
        titleSize={56}
        sub="28 checks. 34 crawlers. What an agent actually sees."
        url="geotoolbox.ai/features/agent-readiness"
        panelWidth={420}
      >
        {/* Right: readiness card */}
        <div style={ogPanel({ padding: "40px 36px" })}>
          <div style={{ display: "flex", fontSize: 13, color: OG.subtle, fontFamily: OG.mono }}>geotoolbox.ai</div>
          <div style={{ ...ogLabel, marginTop: 18 }}>Checks live</div>
          <div style={{ display: "flex", alignItems: "baseline", fontSize: 120, fontWeight: 700, lineHeight: 1, color: OG.white, letterSpacing: "-0.04em", marginTop: 4 }}>
            28<span style={{ fontSize: 56, color: OG.subtle }}>/28</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 22, paddingTop: 12, borderTop: `1px solid ${OG.line}` }}>
            {[
              { label: "Static", note: "standards + 34 crawlers" },
              { label: "Visual", note: "headless render" },
              { label: "Content", note: "clarity + entities" },
            ].map((r) => (
              <div key={r.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 15, padding: "4px 0" }}>
                <span style={{ color: OG.text, fontWeight: 600 }}>{r.label}</span>
                <span style={{ color: OG.subtle, fontSize: 13 }}>{r.note}</span>
              </div>
            ))}
          </div>
        </div>
      </OgSplitCard>
    ),
    { ...size, fonts: loadOgFonts() }
  )
}

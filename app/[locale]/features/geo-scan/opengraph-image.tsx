import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { OG, OgSplitCard, ogLabel, ogPanel } from "@/lib/og/dark-og"

export const alt = "GEO Scan: 8-engine AI visibility scan"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  return new ImageResponse(
    (
      <OgSplitCard
        kicker="GEO Scan"
        title="See who AI cites for your keywords."
        titleSize={58}
        sub="One prompt, eight engines, every citation, in minutes."
        url="geotoolbox.ai/features/geo-scan"
        panelWidth={420}
      >
        {/* Right: engine panel (cited = filled marker + white, miss = hollow marker + grey) */}
        <div style={ogPanel({ gap: 18, padding: "36px 32px" })}>
          <div style={{ ...ogLabel, fontSize: 12, letterSpacing: "0.12em" }}>Engines</div>
          {[
            { name: "ChatGPT", cited: true },
            { name: "Perplexity", cited: true },
            { name: "Gemini", cited: false },
            { name: "Claude", cited: true },
            { name: "AI Overviews", cited: true },
            { name: "AI Mode", cited: true },
            { name: "Bing Copilot", cited: false },
            { name: "Grok", cited: true },
          ].map((e) => (
            <div key={e.name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 17 }}>
              <span style={{ color: e.cited ? OG.text : OG.subtle, fontWeight: 500 }}>{e.name}</span>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ display: "flex", width: 10, height: 10, borderRadius: 2, background: e.cited ? OG.text : "transparent", border: e.cited ? "none" : `1.5px solid ${OG.lineButton}` }} />
                <span style={{ fontSize: 13, fontWeight: 600, color: e.cited ? OG.white : OG.subtle, letterSpacing: "0.02em", fontFamily: OG.mono }}>
                  {e.cited ? "CITED" : "MISS"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </OgSplitCard>
    ),
    { ...size, fonts: loadOgFonts() }
  )
}

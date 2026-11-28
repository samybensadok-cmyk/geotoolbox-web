import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { OG, OgSplitCard, ogLabel, ogPanel } from "@/lib/og/dark-og"

export const alt = "Community: where Reddit, Quora, and forums cite your brand"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  return new ImageResponse(
    (
      <OgSplitCard
        kicker="Community Insights"
        title="Where AI learns about your brand."
        titleSize={58}
        sub="Reddit, Quora, forum threads already cited by AI engines. Build presence where they're reading."
        url="geotoolbox.ai/features/community"
        panelWidth={440}
      >
        {/* Right: thread cards with citation pulses */}
        <div style={ogPanel({ padding: "28px 28px", gap: 14 })}>
          <div style={{ ...ogLabel, marginBottom: 2 }}>Cited threads</div>

          {[
            { source: "r/SaaS", snippet: "best cold calling tools for small teams?", cited: 12, engine: "Perplexity" },
            { source: "quora.com", snippet: "Which CRM integrates with Gmail well?", cited: 8, engine: "ChatGPT" },
            { source: "r/smallbusiness", snippet: "honest review of acme's onboarding", cited: 6, engine: "Claude" },
          ].map((t, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "14px 16px",
                background: OG.surface2,
                border: `1px solid ${OG.line}`,
                borderRadius: 6,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 12, color: OG.subtle, fontFamily: OG.mono }}>
                <span>{t.source}</span>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ display: "flex", width: 8, height: 8, borderRadius: 1, background: OG.text }} />
                  <span style={{ color: OG.text, fontWeight: 700 }}>{t.engine}</span>
                </div>
              </div>
              <div style={{ display: "flex", fontSize: 15, color: OG.white, fontWeight: 600, marginTop: 6 }}>
                {t.snippet}
              </div>
              <div style={{ display: "flex", fontSize: 12, color: OG.muted, marginTop: 4 }}>
                cited {t.cited}&times; this month
              </div>
            </div>
          ))}
        </div>
      </OgSplitCard>
    ),
    { ...size, fonts: loadOgFonts() }
  )
}

import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { proofStats } from "@/lib/proof-stats"
import { OG, OgSplitCard, ogLabel, ogPanel } from "@/lib/og/dark-og"

export const alt = "Done-for-you AI SEO & GEO, by the founder who built the tracker"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  const { google, aiCitations, weeksToResult } = proofStats
  const fmt = (n: number) => n.toLocaleString("en-US")

  const stats = [
    { value: fmt(google.top10), label: "On Google's first page" },
    { value: `~${fmt(aiCitations.total)}`, label: "Bing AI appearances · 3 months" },
    { value: fmt(google.rankedKeywords), label: "Keywords in Google" },
    { value: `${weeksToResult} wks`, label: "From zero" },
  ]

  return new ImageResponse(
    (
      <OgSplitCard
        kicker="Done-for-you AI SEO & GEO"
        title="If AI doesn't recommend you, that's the problem I fix."
        titleSize={52}
        sub="Founder-led. Your pages rebuilt to get cited. Measured monthly."
        url="geotoolbox.ai/services/ai-seo-agency"
        panelWidth={420}
      >
        {/* Right: proof panel */}
        <div style={ogPanel({ gap: 20, padding: "36px 32px" })}>
          <div style={{ ...ogLabel, fontSize: 12, letterSpacing: "0.12em" }}>My own test domain</div>
          {stats.map((s) => (
            <div key={s.label} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ fontSize: 32, fontWeight: 700, color: OG.white, letterSpacing: "-0.01em" }}>{s.value}</span>
              <span style={{ fontSize: 14, color: OG.muted, fontWeight: 500 }}>{s.label}</span>
            </div>
          ))}
        </div>
      </OgSplitCard>
    ),
    { ...size, fonts: loadOgFonts() }
  )
}

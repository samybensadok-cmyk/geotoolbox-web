import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { proofStats, contentCounts } from "@/lib/proof-stats"
import { OG, OgSplitCard, ogLabel, ogPanel } from "@/lib/og/dark-og"

export const alt = "AI automation agency — custom AI agents, Claude skills and tools, by the operator whose own agents run this site"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  const { google, aiCitations } = proofStats
  const fmt = (n: number) => n.toLocaleString("en-US")

  const stats = [
    { value: fmt(contentCounts.totalArticles), label: "Articles written by our AI skills" },
    { value: fmt(google.rankedKeywords), label: "Keywords in Google" },
    { value: fmt(google.top10), label: "On Google's first page" },
    { value: `~${fmt(aiCitations.total)}`, label: "Bing AI appearances · 3 months" },
  ]

  return new ImageResponse(
    (
      <OgSplitCard
        kicker="AI Automation & Agent Development"
        title="I built the AI agents that run this business. I'll build yours."
        titleSize={52}
        sub="Claude skills, agents and custom tools. Fixed quotes. You own everything."
        url="geotoolbox.ai/services/ai-automation-agency"
        panelWidth={420}
      >
        {/* Right: proof panel */}
        <div style={ogPanel({ gap: 20, padding: "36px 32px" })}>
          <div style={{ ...ogLabel, fontSize: 12, letterSpacing: "0.12em" }}>My own systems, running</div>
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

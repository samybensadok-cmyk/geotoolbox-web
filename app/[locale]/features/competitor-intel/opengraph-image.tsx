import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { OG, OgSplitCard, ogLabel, ogPanel } from "@/lib/og/dark-og"

export const alt = "Competitor Intel: see who AI recommends instead of you"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  return new ImageResponse(
    (
      <OgSplitCard
        kicker="Competitor Intel"
        title="See who AI cites instead of you."
        titleSize={58}
        sub="Co-cited domains. Content gaps. Alerts the week a rival beats you."
        url="geotoolbox.ai/features/competitor-intel"
        panelWidth={440}
      >
        {/* Right: rival comparison card (your row filled, rival rows outlined) */}
        <div style={ogPanel({ padding: "32px 32px" })}>
          <div style={ogLabel}>AI citation share</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 22 }}>
            {[
              { domain: "acme-corp.com", pct: 18, wins: 3, bg: OG.surface2, border: OG.lineButton, color: OG.white },
              { domain: "rival-one.com", pct: 34, wins: 7, bg: "transparent", border: OG.line, color: OG.white },
              { domain: "rival-two.com", pct: 22, wins: 4, bg: "transparent", border: OG.line, color: OG.subtle },
            ].map((r, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", padding: "14px 16px", background: r.bg, border: `1px solid ${r.border}`, borderRadius: 6 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 14 }}>
                  <span style={{ color: OG.text, fontWeight: 700, fontFamily: OG.mono }}>{r.domain}</span>
                  <span style={{ color: r.color, fontWeight: 700, fontSize: 22 }}>{r.pct}%</span>
                </div>
                <div style={{ display: "flex", marginTop: 8, fontSize: 12, color: OG.subtle }}>
                  {r.wins} new citations this week
                </div>
              </div>
            ))}
          </div>
        </div>
      </OgSplitCard>
    ),
    { ...size, fonts: loadOgFonts() }
  )
}

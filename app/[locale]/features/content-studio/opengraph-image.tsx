import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { OG, OgSplitCard, ogLabel, ogPanel } from "@/lib/og/dark-og"

export const alt = "Content Studio: AI content briefs and an article writer built to earn AI citations"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  return new ImageResponse(
    (
      <OgSplitCard
        kicker="Content Studio"
        title="From keyword to a cited article."
        titleSize={58}
        sub="A brief built on what AI extracts. The draft, written for you."
        url="geotoolbox.ai/features/content-studio"
        panelWidth={420}
      >
        {/* Right: brief outline card (done = filled, to do = outlined) */}
        <div style={ogPanel({ padding: "32px 32px" })}>
          <div style={ogLabel}>Brief outline</div>
          <div style={{ display: "flex", fontSize: 20, fontWeight: 700, color: OG.white, marginTop: 10, letterSpacing: "-0.01em" }}>
            best crm for small business
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 22 }}>
            {[
              { label: "H1", text: "Direct answer (30 words)", done: true },
              { label: "H2", text: "Criteria for choosing", done: true },
              { label: "H2", text: "Top 5 options compared", done: true },
              { label: "H2", text: "Pricing + migration", done: false },
              { label: "H2", text: "FAQs for AI pick-up", done: false },
            ].map((r, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15 }}>
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 26,
                    height: 20,
                    borderRadius: 3,
                    background: r.done ? OG.text : "transparent",
                    border: `1px solid ${r.done ? OG.text : OG.lineButton}`,
                    color: r.done ? OG.accentInk : OG.subtle,
                    fontFamily: OG.mono,
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {r.label}
                </span>
                <span style={{ color: r.done ? OG.text : OG.subtle, fontWeight: r.done ? 600 : 500, flex: 1 }}>{r.text}</span>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", marginTop: 22, paddingTop: 16, borderTop: `1px solid ${OG.line}`, fontSize: 13, color: OG.subtle, justifyContent: "space-between" }}>
            <span>Structure</span>
            <span style={{ color: OG.white, fontWeight: 700 }}>92</span>
          </div>
        </div>
      </OgSplitCard>
    ),
    { ...size, fonts: loadOgFonts() }
  )
}

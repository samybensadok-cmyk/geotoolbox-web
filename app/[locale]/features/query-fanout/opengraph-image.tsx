import { ImageResponse } from "next/og"
import { loadOgFonts } from "@/lib/og/og-fonts"
import { OG, OgSplitCard, ogPanel } from "@/lib/og/dark-og"

export const alt = "AI Query Fan-Out: the real questions AI asks about your topic"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OGImage() {
  // FIRED = filled tag + white text; RELATED = outlined tag + grey text.
  const rows = [
    { q: "best AI SEO tools compared 2026", tag: "FIRED", color: OG.white, bg: OG.surface2, border: OG.lineButton },
    { q: "how to measure AI visibility", tag: "FIRED", color: OG.white, bg: OG.surface2, border: OG.lineButton },
    { q: "do AI SEO tools actually work", tag: "RELATED", color: OG.subtle, bg: "transparent", border: OG.line },
  ]
  return new ImageResponse(
    (
      <OgSplitCard
        kicker="AI Query Fan-Out · 4 engines"
        title="The real questions AI asks about your topic."
        titleSize={54}
        sub="Validated fan-out across ChatGPT, Gemini, Perplexity & Grok — with a cross-engine divergence map."
        url="geotoolbox.ai/features/query-fanout"
        panelWidth={440}
      >
        {/* Right: fan-out card */}
        <div style={ogPanel({ padding: "32px 30px" })}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ display: "flex", width: 9, height: 9, borderRadius: 1, background: OG.text }} />
            <div style={{ display: "flex", fontSize: 14, fontWeight: 700, color: OG.white, fontFamily: OG.mono }}>
              seed: best ai seo tool
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 22, marginBottom: 22 }}>
            {[
              { v: "25", l: "QUERIES" },
              { v: "19", l: "CLUSTERS" },
              { v: "4", l: "ENGINES" },
            ].map((s) => (
              <div key={s.l} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ display: "flex", fontSize: 30, fontWeight: 700, color: OG.white, fontFamily: OG.mono }}>{s.v}</div>
                <div style={{ display: "flex", fontSize: 10, letterSpacing: "0.1em", color: OG.subtle, fontFamily: OG.mono, marginTop: 2 }}>{s.l}</div>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14, borderTop: `1px solid ${OG.line}`, paddingTop: 18 }}>
            {rows.map((r) => (
              <div key={r.q} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <div style={{ display: "flex", fontSize: 14, color: OG.text, fontFamily: OG.mono, flex: 1, overflow: "hidden" }}>{r.q}</div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", color: r.color, background: r.bg, border: `1px solid ${r.border}`, borderRadius: 3, padding: "3px 9px" }}>
                  {r.tag}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 22, borderTop: `1px solid ${OG.line}`, paddingTop: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: OG.white, background: OG.surface2, border: `1px solid ${OG.lineButton}`, borderRadius: 3, padding: "4px 10px", fontFamily: OG.mono }}>
              11 shared
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: OG.muted, background: "transparent", border: `1px solid ${OG.lineStrong}`, borderRadius: 3, padding: "4px 10px", fontFamily: OG.mono }}>
              8 whitespace
            </div>
          </div>
        </div>
      </OgSplitCard>
    ),
    { ...size, fonts: loadOgFonts() },
  )
}

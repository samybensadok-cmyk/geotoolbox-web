import type { ReactNode } from "react"
import { realQuery } from "./query-data"
import { EngineAutoplay } from "./engine-autoplay"
import s from "./home-v3.module.css"

// The citation orbit: one real buyer question in the middle, the engines around it, and every
// domain each engine cited on the outer ring. Server-rendered SVG; the engine filter is CSS-only
// (radio inputs + :has()). Visible cues (2026-11-30): a "Filter by engine" label, radio rings, and the engine
// boxes / phone cards as click targets (labels for the same radios). EngineAutoplay only logs clicks and runs
// the slideshow arm of the A/B test.

type EngineId = (typeof realQuery.engines)[number]["id"]
type Copy = {
  filter: string; all: string; question: string; winner: string
  legendWinner: string; legendShared: string; legendNone: string; stamp: string
  engineCount: Record<EngineId, string>; engineBox: Record<EngineId, string>
  hint: string; pause: string; play: string
  // 2026-12-13: source kind on every node, a verdict line per filter, each engine's pick, and the visitor's own (uncited) site
  kindRoundup: string; kindHomepage: string
  verdicts: Record<"all" | EngineId, ReactNode>; tags: Record<EngineId, string>
  ghostSite: string; ghostLine: string; ghostHref: string
}

const W = 1160, H = 720, CX = 580, CY = 370, RX = 410, RY = 290
const ENGINE_POS: Record<EngineId, { x: number; y: number }> = {
  chatgpt: { x: 790, y: CY }, claude: { x: 370, y: CY }, aimode: { x: CX, y: 225 }, gemini: { x: CX, y: 515 },
}
const WINNER = "clickup.com" // ChatGPT names ClickUp first and cites clickup.com (query-data.ts)

/** Filter glyph for the visible "Filter by engine" cue (shared with the sources workbench). */
export function FilterHint({ text }: { text: string }) {
  return (
    <span className={s.filterHint} aria-hidden="true">
      <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1.5 3.5h11M3.5 7h7M5.5 10.5h3" strokeLinecap="round" /></svg>
      {text}
    </span>
  )
}

function domainsOf(id: EngineId) {
  return realQuery.engines.find(e => e.id === id)!.sources.map(x => x.domain)
}
function enginesCiting(domain: string): EngineId[] {
  return realQuery.engines.filter(e => e.sources.some(x => x.domain === domain)).map(e => e.id)
}
/** How one engine cited one domain: a "best tools" roundup page or the vendor's homepage. */
function kindOf(domain: string, id?: EngineId) {
  const e = realQuery.engines.find(x => x.id === (id ?? enginesCiting(domain)[0]))
  return (e?.sources as readonly { domain: string; kind: string }[] | undefined)?.find(x => x.domain === domain)?.kind
}
function kindCounts(id: "all" | EngineId) {
  type Src = { domain: string; kind: string }
  const srcs: readonly Src[] = id === "all"
    ? realQuery.engines.flatMap(e => [...e.sources] as Src[])
    : ([...realQuery.engines.find(e => e.id === id)!.sources] as Src[])
  return { r: srcs.filter(x => x.kind === "roundup").length, h: srcs.filter(x => x.kind === "homepage").length }
}
const GHOST = { x: 580, y: 660 }

// Ring placement: shared domains on top, each engine's own domains on its side of the ring,
// longest labels at the ends of an arc where the ring is narrowest.
function layout() {
  const shared = realQuery.shared as readonly string[]
  const own = (id: EngineId) => [...new Set(domainsOf(id))].filter(d => !shared.includes(d))
  const byLen = (list: string[]) => {
    const sorted = [...list].sort((a, b) => a.length - b.length)
    const out: string[] = []
    sorted.forEach((d, i) => (i % 2 ? out.push(d) : out.unshift(d)))
    return out // short labels in the middle, long ones at both ends
  }
  const spread = (list: string[], from: number, to: number) =>
    list.map((d, i) => ({ d, a: list.length === 1 ? (from + to) / 2 : from + ((to - from) * i) / (list.length - 1) }))
  const right = byLen(own("chatgpt").filter(d => d !== WINNER))
  right.splice(Math.floor(right.length / 2), 0, WINNER)
  const top: { d: string; a: number }[] = []
  const topOrder = [...own("aimode"), ...shared]
  // AI Mode's own domains top-left, shared ones across the top
  topOrder.forEach((d, i) => top.push({ d, a: -112 + (44 * i) / Math.max(1, topOrder.length - 1) }))
  const nodes = [...spread(right, -46, 62), ...spread(byLen(own("claude")), 122, 238), ...top]
  return nodes.map(({ d, a }) => {
    const r = (a * Math.PI) / 180
    const x = CX + RX * Math.cos(r), y = CY + RY * Math.sin(r)
    const side = Math.abs(a + 90) < 8 ? "top" : Math.cos(r) >= 0 ? "right" : "left"
    return { d, x, y, side, engines: enginesCiting(d) }
  })
}
const NODES = layout()

function wrap(text: string, max: number) {
  const lines: string[] = []
  for (const w of text.split(" ")) {
    const last = lines[lines.length - 1]
    if (last && (last + " " + w).length <= max) lines[lines.length - 1] = last + " " + w
    else lines.push(w)
  }
  return lines
}

export function Orbit({ copy }: { copy: Copy }) {
  const engines = realQuery.engines
  const q = wrap(`“${realQuery.prompt}”`, 27)
  return (
    <div className={s.orbitShell} data-reveal="" data-engine-screen="">
      <div className={s.orbitBar}>
        <div className={s.ctl} data-pause-zone="">
          <FilterHint text={copy.hint} />
          <fieldset className={s.pills}>
            <legend className={s.srOnly}>{copy.filter}</legend>
            <label className={s.pill} style={{ ["--pi" as string]: 0 }}><input type="radio" id="orbit-engine-all" name="orbit-engine" value="all" defaultChecked /><span>{copy.all}</span></label>
            {engines.map((e, i) => (
              <label key={e.id} className={s.pill} style={{ ["--pi" as string]: i + 1 }}>
                <input type="radio" id={`orbit-engine-${e.id}`} name="orbit-engine" value={e.id} />
                <span>{e.name} ({e.sources.length})</span>
              </label>
            ))}
          </fieldset>
          <EngineAutoplay screen="orbit" radioName="orbit-engine" startDelayMs={1900} dwellMs={3000}
            pauseLabel={copy.pause} playLabel={copy.play} className={s.apBtn} />
        </div>
      </div>

      {/* One row per filter state; CSS shows the row for the checked radio (works with the slideshow too). */}
      <div className={s.kindBar}>
        {(["all", ...engines.map(e => e.id)] as ("all" | EngineId)[]).map(id => {
          const k = kindCounts(id)
          return (
            <div key={id} data-v={id} className={s.kindRow}>
              <p className={s.kindLegend}>
                <span><i className={s.kSq} aria-hidden="true" />{copy.kindRoundup} · {k.r}</span>
                <span><i className={s.kDot} aria-hidden="true" />{copy.kindHomepage} · {k.h}</span>
                <span><i className={s.kRing} aria-hidden="true" />{copy.legendShared} · {id === "all" ? realQuery.shared.length : realQuery.shared.filter(d => domainsOf(id).includes(d)).length}</span>
              </p>
              <p className={s.verdict}>{copy.verdicts[id]}</p>
            </div>
          )
        })}
      </div>

      <div className={s.orbitStage}>
        <svg className={s.orbitSvg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id="orbit-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#cdff00" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#cdff00" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx={CX} cy={CY} rx={RX + 40} ry={RY + 30} fill="url(#orbit-glow)" />
          <ellipse cx={CX} cy={CY} rx={RX} ry={RY} className={s.ring} />
          <ellipse cx={CX} cy={CY} rx={RX * 0.66} ry={RY * 0.66} className={s.ringInner} />
          <ellipse cx={CX} cy={CY} rx={RX * 0.36} ry={RY * 0.36} className={s.ringInner} />

          {NODES.flatMap((n, ni) => n.engines.map(id => (
            <line key={`${id}-${n.d}`} data-e={id} className={n.d === WINNER ? `${s.spoke} ${s.spokeWin}` : s.spoke}
              pathLength={1} style={{ ["--si" as string]: ni }}
              x1={ENGINE_POS[id].x} y1={ENGINE_POS[id].y} x2={n.x} y2={n.y} />
          )))}
          <line className={s.spokeDash} x1={CX} y1={CY + 52} x2={CX} y2={ENGINE_POS.gemini.y - 24} />
          <line className={s.spokeAxis} x1={CX} y1={CY - 52} x2={CX} y2={ENGINE_POS.aimode.y + 24} />
          <line className={s.spokeAxis} x1={CX - 115} y1={CY} x2={ENGINE_POS.claude.x + 75} y2={CY} />
          <line className={s.spokeAxis} x1={CX + 115} y1={CY} x2={ENGINE_POS.chatgpt.x - 75} y2={CY} />

          {NODES.map((n, ni) => {
            const win = n.d === WINNER, shared = n.engines.length > 1
            const anchor = n.side === "right" ? "start" : n.side === "left" ? "end" : "middle"
            const tx = n.side === "right" ? n.x + 14 : n.side === "left" ? n.x - 14 : n.x
            const ty = n.side === "top" ? n.y - 16 : n.y + 4
            return (
              <g key={n.d} data-e={n.engines.join(" ")} className={s.domainNode} style={{ ["--si" as string]: ni }}>
                {win && <circle cx={n.x} cy={n.y} r={16} className={s.winHalo} />}
                {shared && <circle cx={n.x} cy={n.y} r={11} className={s.nodeRing} />}
                {!win && !shared && kindOf(n.d) === "roundup"
                  ? <rect x={n.x - 5} y={n.y - 5} width={10} height={10} className={s.nodeSq} />
                  : <circle cx={n.x} cy={n.y} r={win ? 7 : 5} className={win ? s.nodeWin : shared ? s.nodeShared : s.nodeHome} />}
                <text x={tx} y={ty} textAnchor={anchor} className={win ? s.labelWin : shared ? s.labelShared : s.label}>{n.d}</text>
                {win && <text x={tx} y={ty + 17} textAnchor={anchor} className={s.labelTag}>{copy.winner}</text>}
                {shared && <text x={tx} y={n.side === "top" ? ty - 15 : ty + 15} textAnchor={anchor} className={s.labelTag}>{copy.legendShared}</text>}
              </g>
            )
          })}

          <g className={s.questionBox}>
            <rect x={CX - 118} y={CY - 56} width={236} height={112} rx={8} />
            <text x={CX} y={CY - 26} textAnchor="middle" className={s.qLabel}>{copy.question.toUpperCase()}</text>
            {q.map((line, i) => <text key={i} x={CX} y={CY - 2 + i * 19} textAnchor="middle" className={s.qText}>{line}</text>)}
          </g>

          {engines.map((e, i) => {
            const p = ENGINE_POS[e.id], none = e.sources.length === 0
            return (
              <g key={e.id} data-e={e.id} className={s.engineNode} style={{ ["--pi" as string]: i + 1 }}>
                <rect x={p.x - 75} y={p.y - 25} width={150} height={50} rx={5} className={none ? s.engineBoxNone : s.engineBox} />
                <circle cx={p.x + 63} cy={p.y - 13} r={3.4} className={s.pip} />
                <text x={p.x} y={p.y - 3} textAnchor="middle" className={s.engineName}>{e.name}</text>
                <text x={p.x} y={p.y + 15} textAnchor="middle" className={s.engineCount}>{copy.engineBox[e.id]}</text>
                <text x={p.x} y={p.y + 42} textAnchor="middle" className={s.engineTag}>{copy.tags[e.id]}</text>
              </g>
            )
          })}

          <g className={s.ghost}>
            <circle cx={GHOST.x} cy={GHOST.y} r={9} />
            <text x={GHOST.x + 18} y={GHOST.y - 3} className={s.ghostSite}>{copy.ghostSite}</text>
            <text x={GHOST.x + 18} y={GHOST.y + 13} className={s.ghostLine}>{copy.ghostLine}</text>
          </g>
        </svg>
        {/* The uncited "your site" slot links to the free score (same geometry as the engine hit layer). */}
        <div className={s.ghostLayer}>
          <a href={copy.ghostHref} data-cta-placement="home_orbit_free" className={s.ghostHit}
            style={{ left: `${((GHOST.x - 14) / W) * 100}%`, top: `${((GHOST.y - 18) / H) * 100}%`, width: `${(440 / W) * 100}%`, height: `${(38 / H) * 100}%` }}>
            <span className={s.srOnly}>{copy.ghostSite}: {copy.ghostLine}</span>
          </a>
        </div>

        {/* The engine boxes as click targets: labels for the same radios, laid over the SVG (desktop only). */}
        <div className={s.hits} aria-hidden="true">
          {engines.map(e => {
            const p = ENGINE_POS[e.id]
            return <label key={e.id} htmlFor={`orbit-engine-${e.id}`} className={s.hit} data-hit={e.id} data-pause-zone=""
              style={{ left: `${((p.x - 75) / W) * 100}%`, top: `${((p.y - 25) / H) * 100}%`, width: `${(150 / W) * 100}%`, height: `${(50 / H) * 100}%` }} />
          })}
        </div>

        {/* The same data as text: visible on phones (each card is a click target), read by screen readers everywhere. */}
        <ul className={s.orbitList}>
          {engines.map((e, i) => (
            <li key={e.id} data-e={e.id} className={s.orbitGroup}>
              <p className={s.orbitGroupHead}><strong><span className={s.pickName} style={{ ["--pi" as string]: i + 1 }}>{e.name}</span></strong><span>{copy.engineCount[e.id]}</span></p>
              {e.sources.length ? (
                <ul className={s.chips}>
                  {[...new Set(e.sources.map(x => x.domain))].map(d => (
                    <li key={d} className={d === WINNER ? s.chipWin : enginesCiting(d).length > 1 ? s.chipShared : s.chip}>
                      <i className={kindOf(d, e.id) === "roundup" ? s.cgSq : s.cgDot} aria-hidden="true" />
                      {d}{d === WINNER ? ` · ${copy.winner}` : ""}
                    </li>
                  ))}
                </ul>
              ) : null}
              <label htmlFor={`orbit-engine-${e.id}`} className={s.cardHit} aria-hidden="true" />
            </li>
          ))}
          <li className={s.ychip}><a href={copy.ghostHref} data-cta-placement="home_orbit_free"><b>{copy.ghostSite}</b> · {copy.ghostLine}</a></li>
        </ul>
      </div>

      <div className={s.orbitLegend}>
        <span><i className={s.swWin} aria-hidden="true" />{copy.legendWinner}</span>
        <span><i className={s.swShared} aria-hidden="true" />{copy.legendShared}</span>
        <span><i className={s.swNone} aria-hidden="true" />{copy.legendNone}</span>
        <span className={`${s.stampChip} ${s.legendStamp}`}><span className={s.stampDot} aria-hidden="true" />{copy.stamp}</span>
      </div>
    </div>
  )
}

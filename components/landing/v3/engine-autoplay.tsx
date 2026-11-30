"use client"

import { useEffect, useRef, useState, type Ref } from "react"
import { trackEvent } from "@/lib/analytics"

// One island per engine screen (orbit, sources workbench). The engine filter itself stays CSS-only (radio inputs +
// :has() in home-v3.module.css) and works without JavaScript. This island only:
//  1. logs home_filter_view / home_filter_click through the consent-gated GA4 helper;
//  2. in the "slideshow" arm of the A/B test (half of page loads, picked at random, nothing stored on the
//     device; `?home_ab=hints|slideshow` forces an arm for QA and is logged as `forced`), steps the radios once:
//     All -> each engine -> All. The progress line is a CSS animation on the chosen pill/tab ([data-autoplay]
//     rules); the next step starts on that animation's end, so pausing is just animation-play-state.
//     Pauses while the mouse is on a control or an engine target, while a radio has focus, while the screen is
//     off screen or the tab is hidden. Stops for good on the visitor's first choice. Never runs under
//     prefers-reduced-motion. Ends on All with a Play button to replay.

type Arm = "hints" | "slideshow"
type Ui = "none" | "playing" | "paused" | "done"

let pageArm: Arm | null = null // one random arm per page load (kept across in-app navigation), shared by both screens
function armForThisPage(): Arm {
  const forced = new URLSearchParams(window.location.search).get("home_ab")
  if (forced === "hints" || forced === "slideshow") return forced // QA override, read on every visit
  pageArm ??= Math.random() < 0.5 ? "hints" : "slideshow"
  return pageArm
}

export function EngineAutoplay({ screen, radioName, startDelayMs, dwellMs, allMs = 1400, pauseLabel, playLabel, className }: {
  screen: "orbit" | "workbench"
  radioName: string
  /** wait after the screen's draw-in (data-reveal="in") before the first step */
  startDelayMs: number
  /** time on each engine */
  dwellMs: number
  /** time on "All" before the first engine */
  allMs?: number
  pauseLabel: string
  playLabel: string
  className: string
}) {
  const ref = useRef<HTMLElement | null>(null)
  const toggle = useRef<() => void>(() => {})
  const [ui, setUi] = useState<Ui>("none")

  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>("[data-engine-screen]")
    if (!root) return
    const arm = armForThisPage()
    const forced = new URLSearchParams(window.location.search).has("home_ab")
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const radios = [...root.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${radioName}"]`)]
    const all = radios.find(r => r.value === "all")
    const order = [...radios.filter(r => r !== all), ...(all ? [all] : [])]
    const runs = arm === "slideshow" && !reduced && !!all && order.length > 1
    const base = { screen, ab_variant: arm, design_version: "home_v4", ...(forced ? { forced: true } : {}) }

    let ready = false, scheduled = false, inView = false, seen = false, hover = 0, ignoreHover = false
    let focus = false, manual = false, done = false, off = !runs, step = -1
    let pending: { source: string; state: string } | null = null
    let readyTimer = 0

    const state = () => (!runs ? "off" : off ? "stopped" : done ? "done" : manual || root.dataset.autoplay === "pause" ? "paused" : !ready ? "waiting" : "running")
    const setDwell = (ms: number) => root.style.setProperty("--ap-ms", `${ms}ms`)
    const sync = () => {
      if (off) { delete root.dataset.autoplay; setUi("none"); return }
      const run = ready && inView && !document.hidden && !(hover && !ignoreHover) && !focus && !manual && !done
      if (!ready || done) delete root.dataset.autoplay
      else root.dataset.autoplay = run ? "run" : "pause"
      setUi(!ready ? "none" : done ? "done" : manual ? "paused" : "playing")
    }
    const stop = () => { if (!off) { off = true; sync() } }

    const onAnimationEnd = (e: AnimationEvent) => {
      if (off || done || !e.animationName.includes("apFill")) return
      step += 1
      order[step].checked = true // programmatic: fires no change event
      if (step >= order.length - 1) done = true
      else setDwell(dwellMs)
      sync()
    }
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element | null
      // the label's own click comes first; the input click it forwards is ignored so "target" is not overwritten
      if (!e.isTrusted || !t || t instanceof HTMLInputElement || t.closest("[data-autoplay-control]")) return
      const label = t.closest("label")
      if (!label || !root.contains(label)) return
      pending = { source: label.closest("fieldset") ? "control" : "target", state: state() }
      window.setTimeout(() => { pending = null }, 0) // clicking the engine already chosen fires no change
      stop()
    }
    const logView = () => {
      if (seen || !inView || typeof window.gtag !== "function") return // GA not loaded yet (no consent): try again later
      seen = true
      trackEvent("home_filter_view", { ...base, reduced_motion: reduced })
    }
    const onChange = (e: Event) => {
      const r = e.target as HTMLInputElement
      if (!e.isTrusted || r.name !== radioName) return
      logView()
      const p = pending ?? { source: "keyboard", state: state() }
      pending = null
      trackEvent("home_filter_click", { ...base, engine: r.value, source: p.source, autoplay_state: p.state })
      stop()
    }
    const isRadio = (t: EventTarget | null) => t instanceof HTMLInputElement && t.name === radioName
    const onFocusIn = (e: FocusEvent) => { if (isRadio(e.target)) { focus = true; sync() } }
    const onFocusOut = (e: FocusEvent) => { if (isRadio(e.target)) { focus = false; sync() } }
    const onEnter = (e: PointerEvent) => { if (e.pointerType === "mouse") { hover += 1; sync() } }
    const onLeave = (e: PointerEvent) => { if (e.pointerType === "mouse") { hover = Math.max(0, hover - 1); ignoreHover = false; sync() } }
    const onVisibility = () => { logView(); sync() }

    toggle.current = () => {
      if (off) return
      if (done) { done = false; step = -1; if (all) all.checked = true; setDwell(allMs); manual = false }
      else manual = !manual
      if (!manual) ignoreHover = true // the mouse is on the button, inside a pause zone: play now, pause again only after it leaves
      sync()
    }

    const markReady = () => {
      if (scheduled) return
      scheduled = true
      readyTimer = window.setTimeout(() => { ready = true; setDwell(allMs); sync() }, startDelayMs)
    }
    const mo = new MutationObserver(() => { if (root.dataset.reveal === "in") markReady() })
    mo.observe(root, { attributes: true, attributeFilter: ["data-reveal"] })
    // RevealOnScroll (a later sibling) marks below-the-fold screens "wait" in its own effect: look after it ran.
    const raf = window.requestAnimationFrame(() => { if (root.dataset.reveal !== "wait") markReady() })
    const io = new IntersectionObserver(entries => {
      const e = entries[entries.length - 1]
      inView = e.isIntersecting && (e.intersectionRatio >= 0.25 || e.intersectionRect.height >= 240)
      logView()
      sync()
    }, { threshold: [0, 0.05, 0.15, 0.25, 0.35] })
    io.observe(root)

    const onButtonLeave = (e: PointerEvent) => {
      const btn = (e.target as Element | null)?.closest?.("[data-autoplay-control]")
      if (!btn || btn.contains(e.relatedTarget as Node | null) || !ignoreHover) return // still on the button (or its icon)
      ignoreHover = false
      sync()
    }
    const zones = [...root.querySelectorAll<HTMLElement>("[data-pause-zone]")]
    zones.forEach(z => { z.addEventListener("pointerenter", onEnter); z.addEventListener("pointerleave", onLeave) })
    root.addEventListener("animationend", onAnimationEnd)
    root.addEventListener("pointerout", onButtonLeave)
    root.addEventListener("click", onClick)
    root.addEventListener("change", onChange)
    root.addEventListener("focusin", onFocusIn)
    root.addEventListener("focusout", onFocusOut)
    document.addEventListener("visibilitychange", onVisibility)
    sync()

    return () => {
      window.clearTimeout(readyTimer)
      window.cancelAnimationFrame(raf)
      mo.disconnect()
      io.disconnect()
      zones.forEach(z => { z.removeEventListener("pointerenter", onEnter); z.removeEventListener("pointerleave", onLeave) })
      root.removeEventListener("animationend", onAnimationEnd)
      root.removeEventListener("pointerout", onButtonLeave)
      root.removeEventListener("click", onClick)
      root.removeEventListener("change", onChange)
      root.removeEventListener("focusin", onFocusIn)
      root.removeEventListener("focusout", onFocusOut)
      document.removeEventListener("visibilitychange", onVisibility)
      delete root.dataset.autoplay
      root.style.removeProperty("--ap-ms")
      toggle.current = () => {}
    }
  }, [screen, radioName, startDelayMs, dwellMs, allMs])

  if (ui === "none") return <span ref={ref as Ref<HTMLSpanElement>} hidden />
  const play = ui !== "playing"
  return (
    <button ref={ref as Ref<HTMLButtonElement>} type="button" className={className} data-autoplay-control="" onClick={() => toggle.current()}>
      <svg viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
        {play ? <path d="M2 1l7 4-7 4z" /> : <><rect x="1.5" y="1" width="2.4" height="8" /><rect x="6.1" y="1" width="2.4" height="8" /></>}
      </svg>
      <span>{play ? playLabel : pauseLabel}</span>
    </button>
  )
}

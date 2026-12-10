"use client"

import { useState } from "react"
import Link from "next/link"
import { siteConfig } from "@/lib/config"
import { badgeColor, badgeSvg } from "@/lib/ai-readiness-badge"
import { ToolResultCapture } from "@/components/tools/tool-result-capture"
import { useToolPlacement } from "@/components/tools/tool-placement"
import { TrialBridge } from "@/components/tools/trial-bridge"
import { CompactDetails } from "@/components/tools/compact-details"
import { trackEvent } from "@/lib/analytics"
import tk from "./tools-dark.module.css"
import { ToolArrow } from "./tool-arrow"

/**
 * Free AI-Readiness Score widget. POSTs to the hardened Replit endpoint
 * (api/ai_readiness.php, same-origin via the /api/* rewrite). Renders a composite
 * built from 5 SSRF-safe checks that are a fixed subset of the full paid
 * rubric — shown explicitly as a PARTIAL ("5 checks out of the full rubric"),
 * never the paid /100.
 */

type Status = "pass" | "warn" | "fail" | "na"

interface Check {
  id: string
  label: string
  category: string
  tier?: "core" | "emerging"
  status: Status
  points: number
  max_points: number
  evidence: string
  free: boolean
}

interface ReadinessResult {
  success: boolean
  error?: string
  detail?: string
  input?: { url: string; origin: string; host: string }
  composite?: { points_awarded: number; points_possible: number; pct: number; grade: string; basis?: string }
  emerging?: { points_awarded: number; points_possible: number; checks: number }
  coverage?: { free_checks: number; total_checks: number; free_points: number; total_points: number; core_checks?: number; emerging_checks?: number }
  checks?: Check[]
  robots?: { present: boolean; fetch_status: number }
  ai_impact?: string
  percentile?: { better_than_pct: number; sample_size: number }
}

const EXAMPLES = [
  { label: "stripe docs", url: "https://docs.stripe.com" },
  { label: "cloudflare", url: "https://developers.cloudflare.com" },
  { label: "nytimes.com", url: "https://www.nytimes.com" },
]

const ERROR_COPY: Record<string, string> = {
  invalid_url: "That doesn't look like a valid URL. Try a domain like example.com.",
  host_not_allowed: "We can't reach that host (it may be internal, private, or unresolvable).",
  url_required: "Enter a URL to check.",
  url_too_long: "That URL is too long.",
  fetch_failed: "We couldn't reach that site. Check the domain and try again.",
  rate_limited: "You've run a lot of checks this hour. Try again a bit later.",
  daily_limit: "The free checker has reached today's limit. Try again tomorrow.",
  target_throttled: "That domain has been checked a lot recently — try again shortly.",
  internal_error: "Something went wrong on our end. Try again in a moment.",
}

const STATUS_META: Record<Status, { label: string; dot: string; chip: string }> = {
  pass: { label: "Pass", dot: "bg-[color:var(--accent)]", chip: "bg-[color:var(--pass-bg)] text-[color:var(--accent)] border-[color:var(--line-lime)]" },
  warn: { label: "Warn", dot: "bg-[color:var(--warn)]", chip: "bg-[color:var(--warn-bg)] text-[color:var(--warn)] border-[color:var(--warn-line)]" },
  fail: { label: "Fix", dot: "bg-[color:var(--fail)]", chip: "bg-[color:var(--fail-bg)] text-[color:var(--fail)] border-[color:var(--fail-line)]" },
  na: { label: "N/A", dot: "bg-[color:var(--subtle)]", chip: "bg-[color:var(--surface-2)] text-[color:var(--muted)] border-[color:var(--line-strong)]" },
}

function gradeColor(grade?: string): string {
  switch (grade) {
    case "A": return "text-[color:var(--accent)]"
    case "B": return "text-[color:var(--accent)]"
    case "C": return "text-[color:var(--warn)]"
    case "D": return "text-[color:var(--warn-strong)]"
    default: return "text-[color:var(--fail)]"
  }
}

function CheckLi({ ck }: { ck: Check }) {
  const meta = STATUS_META[ck.status]
  return (
    <li className="rounded-[4px] border border-[color:var(--line)] bg-[color:var(--surface-2)] p-4">
      <div className="flex items-start gap-3">
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${meta.dot}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-[3px] border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.chip}`}>{meta.label}</span>
            <span className="text-[15px] font-semibold text-[color:var(--white)]">{ck.label}</span>
            <span className="font-mono text-[11px] tabular-nums text-[color:var(--muted)]">{ck.points}/{ck.max_points}</span>
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-[color:var(--muted)]">{ck.evidence}</p>
        </div>
      </div>
    </li>
  )
}

export function AiReadinessWidget() {
  const [url, setUrl] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ReadinessResult | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const toolPlacement = useToolPlacement()

  async function runCheck(target: string) {
    const value = target.trim()
    if (!value) { setErrorMsg("Enter a URL to check."); return }
    setLoading(true); setErrorMsg(null); setResult(null)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 45000)
    try {
      const res = await fetch("/api/ai_readiness.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: value }),
        signal: controller.signal,
      })
      const data: ReadinessResult = await res.json()
      if (!data.success) setErrorMsg(ERROR_COPY[data.error ?? "internal_error"] ?? "Something went wrong. Try again.")
      else { setResult(data); trackEvent("free_tool_used", { tool: "ai_readiness", ...toolPlacement }) }
    } catch {
      setErrorMsg("The check timed out or the network failed. Try again.")
    } finally {
      clearTimeout(timer); setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={(e) => { e.preventDefault(); runCheck(url) }}
        className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-4 shadow-sm sm:p-5"
      >
        <label htmlFor="air-url" className="sr-only">Site URL</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="air-url"
            type="text"
            inputMode="url"
            autoComplete="url"
            placeholder="yourdomain.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={loading}
            className="min-w-0 flex-1 rounded-[4px] border border-[color:var(--line-strong)] bg-[color:var(--bg)] px-4 py-3 text-[15px] text-[color:var(--white)] outline-none transition-colors placeholder:text-[color:var(--subtle)] focus:border-[color:var(--accent)] focus:ring-2 focus:ring-[color:var(--focus-ring)] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[3px] bg-[color:var(--accent)] px-6 py-3 text-[15px] font-semibold text-[color:var(--accent-ink)] transition-all hover:bg-[color:var(--accent-hover)] active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
                </svg>
                Scoring…
              </>
            ) : <>Get my score<ToolArrow /></>}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-[color:var(--muted)]">Try:</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex.url}
              type="button"
              disabled={loading}
              onClick={() => { setUrl(ex.url); runCheck(ex.url) }}
              className={`rounded-[3px] border border-[color:var(--line-strong)] px-3 py-1 font-mono text-[12px] text-[color:var(--muted)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] disabled:opacity-50 ${tk.chip}`}
            >
              {ex.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-[color:var(--muted)]">
          We run 5 foundational checks server-side (robots, AI-crawler access, content signals, sitemap, markdown). Free, no sign-up.
        </p>
      </form>

      {loading && <p className="mt-4 text-center text-[13px] text-[color:var(--muted)]">Fetching robots.txt + sitemap and scoring 5 checks…</p>}

      {errorMsg && !loading && (
        <div className="mt-4 rounded-[4px] border border-[color:var(--fail-line)] bg-[color:var(--fail-bg)] px-4 py-3 text-[14px] text-[color:var(--fail)]">{errorMsg}</div>
      )}

      {result && !loading && <ResultCard result={result} copied={copied} setCopied={setCopied} />}
      {result && !loading && (toolPlacement.placement === "article"
        ? result.composite ? <TrialBridge result={{ tool: "ai-readiness", host: result.input?.host ?? "", pct: result.composite.pct }} /> : null
        : <ToolResultCapture slug="ai-readiness" what="readiness score" />)}
    </div>
  )
}

function ResultCard({ result, copied, setCopied }: { result: ReadinessResult; copied: boolean; setCopied: (b: boolean) => void }) {
  const host = result.input?.host ?? ""
  const c = result.composite
  const cov = result.coverage
  const checks = result.checks ?? []
  if (!c || !cov) return null
  const coreChecks = checks.filter((ck) => (ck.tier ?? "core") !== "emerging")
  const emergingChecks = checks.filter((ck) => (ck.tier ?? "core") === "emerging")
  const em = result.emerging

  const badgeUrl = `${siteConfig.url}/tools/ai-readiness/badge?host=${encodeURIComponent(host)}`
  const badgeHref = `${siteConfig.url}/tools/ai-readiness?utm_source=badge&host=${encodeURIComponent(host)}`
  // Preview is drawn from the score in hand. Pointing it at badgeUrl re-ran the whole scan
  // server-side on every result (2026-09-22 double-scan bug); the embed snippet keeps badgeUrl.
  const badgePreview = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(badgeSvg("AI-Readiness", `${c.pct}%`, badgeColor(c.pct)))}`
  const badgeSnippet = `<a href="${badgeHref}"><img src="${badgeUrl}" alt="AI-Readiness score for ${host} — by GEO Toolbox" height="20"></a>`

  function copy() {
    navigator.clipboard?.writeText(badgeSnippet).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600) })
  }

  return (
    <div className="mt-6 space-y-5">
      {/* Verdict header */}
      <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-6 sm:p-7">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">AI-Readiness for {host}</p>
        <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-end gap-4">
            <div>
              <p className={`text-5xl font-bold tracking-tight tabular-nums ${gradeColor(c.grade)}`}>
                {c.pct}<span className="text-2xl text-[color:var(--muted)]">%</span>
              </p>
              <p className="mt-1 text-[13px] text-[color:var(--muted)]">{c.points_awarded} of {c.points_possible} core points · grade {c.grade}</p>
              {result.percentile && (
                <p className="mt-1 text-[12px] text-[color:var(--muted)]">
                  Better than <span className="font-semibold text-[color:var(--text)]">{result.percentile.better_than_pct}%</span> of {result.percentile.sample_size.toLocaleString()} sites scanned
                </p>
              )}
            </div>
          </div>
          {/* Honest partial framing */}
          <div className="rounded-[4px] border border-[color:var(--line-lime)] bg-[color:var(--pass-bg)] px-4 py-3 text-[13px] text-[color:var(--accent)] sm:max-w-[16rem]">
            <span className="font-semibold">Free score · {cov.free_checks} of {cov.total_checks} checks.</span>{" "}
            This covers the foundations. The full Agent Readiness scan runs all {cov.total_checks}.
          </div>
        </div>

        {/* Coverage bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-[12px] text-[color:var(--muted)]">
            <span>{cov.free_checks} of {cov.total_checks} readiness checks run</span>
            <span>{cov.total_checks - cov.free_checks} more in the full scan</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[color:var(--surface-2)]">
            <div className="h-full rounded-[3px] bg-[color:var(--accent)]" style={{ width: `${Math.round((cov.free_checks / cov.total_checks) * 100)}%` }} />
          </div>
        </div>
      </div>

      <CompactDetails tool="ai-readiness">
      {/* Core checks — these make up the score */}
      <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 sm:p-6">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">
          Core checks <span className="text-[color:var(--muted)]">· your score</span>
        </p>
        <ul className="mt-4 space-y-3">
          {coreChecks.map((ck) => <CheckLi key={ck.id} ck={ck} />)}
        </ul>
      </div>

      {/* Emerging signals — bonus / upside, NOT counted in the score */}
      {emergingChecks.length > 0 && (
        <div className="rounded-[8px] border border-dashed border-[color:var(--line-strong)] bg-[color:var(--surface-2)] p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">
              Emerging signals <span className="text-[color:var(--muted)]">· bonus, not in your score</span>
            </p>
            {em && (
              <span className="font-mono text-[11px] tabular-nums text-[color:var(--muted)]">{em.points_awarded} of {em.points_possible || 20} bonus earned</span>
            )}
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-[color:var(--muted)]">
            Almost no site implements these yet, so they don&apos;t count against your score — but adopting them is cheap future-proofing as more AI clients start to use them.
          </p>
          <ul className="mt-4 space-y-3">
            {emergingChecks.map((ck) => <CheckLi key={ck.id} ck={ck} />)}
          </ul>
        </div>
      )}

      {/* Honest evidence panel */}
      <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface-2)] p-5 text-[13px] leading-relaxed text-[color:var(--text)]">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">What this score is — and isn&apos;t</p>
        <ul className="mt-3 space-y-1.5">
          <li>· <strong className="text-[color:var(--white)]">These are infrastructure signals</strong> — whether AI agents can reach, crawl, and parse your site. They&apos;re table stakes, not a guarantee of citations.</li>
          <li>· <strong className="text-[color:var(--white)]">It&apos;s a partial.</strong> 5 checks out of the full rubric. A high free score doesn&apos;t mean the remaining checks (rendering, structured data, MCP, commerce, visual) pass.</li>
          <li>· <strong className="text-[color:var(--white)]">No score buys visibility.</strong> Getting cited depends on your content and authority. This fixes the plumbing so you&apos;re not invisible by accident.</li>
        </ul>
      </div>

      {/* Shareable report */}
      <ShareCard origin={result.input?.origin ?? ""} />

      {/* Embeddable badge */}
      <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 sm:p-6">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">Embed your score</p>
        <p className="mt-2 text-[13px] leading-relaxed text-[color:var(--muted)]">It re-checks live, so it always reflects your current score.</p>
        <div className="mt-3 flex items-start gap-2">
          <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre rounded-[4px] bg-[color:var(--code-bg)] px-3 py-2 font-mono text-[11px] leading-relaxed text-[color:var(--text)] ring-1 ring-[color:var(--line-strong)]">{badgeSnippet}</code>
          <button type="button" onClick={copy} className="shrink-0 rounded-[4px] border border-[color:var(--line-strong)] px-2.5 py-2 text-[11px] font-medium text-[color:var(--muted)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]">
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={badgePreview} alt={`AI-Readiness score for ${host}`} height={20} className="mt-3 h-5" />
      </div>
      </CompactDetails>

      {/* Funnel CTA */}
      <div className={`rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--code-bg)] p-6 sm:p-7 ${tk.bridgeIn}`}>
        <h3 className="text-lg font-bold tracking-tight text-white">
          You&apos;ve scored {cov.free_checks} of {cov.total_checks} checks. See the other {cov.total_checks - cov.free_checks}.
        </h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--muted)]">
          The full Agent Readiness scan live-fetches your site as six AI crawlers, checks robots.txt for 34, and adds rendering, structured-data, MCP,
          commerce and visual checks — the parts a robots.txt can&apos;t tell you.
        </p>
        <div className="mt-5">
          <Link
            href="/features/agent-readiness?utm_source=ai-readiness"
            className="inline-flex items-center gap-2 rounded-[3px] bg-[color:var(--accent)] px-6 py-3 text-[15px] font-semibold text-[color:var(--accent-ink)] transition-colors hover:bg-[color:var(--accent-hover)]"
          >
            Run the full Agent Readiness scan
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 10h12m0 0-4-4m4 4-4 4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </Link>
        </div>
      </div>
    </div>
  )
}

/**
 * "Share this result" — POSTs the scanned origin to api/ai_readiness_share.php, which
 * RE-RUNS the scan server-side (authentic, non-spoofable) and persists it under a
 * non-guessable id, then surfaces a public geotoolbox.ai/r/<id> link + copy.
 */
function ShareCard({ origin }: { origin: string }) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle")
  const [id, setId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const shareUrl = id ? `${siteConfig.url}/r/${id}` : ""

  async function createShare() {
    if (!origin) return
    setState("loading")
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 45000)
    try {
      const res = await fetch("/api/ai_readiness_share.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: origin }),
        signal: controller.signal,
      })
      const data = await res.json()
      if (data?.success && data?.id) { setId(data.id); setState("done") }
      else setState("error")
    } catch {
      setState("error")
    } finally {
      clearTimeout(timer)
    }
  }

  function copy() {
    if (!shareUrl) return
    navigator.clipboard?.writeText(shareUrl).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600) })
  }

  return (
    <div className="rounded-[8px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] p-5 sm:p-6">
      <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--muted)]">Share this result</p>
      <p className="mt-2 text-[13px] leading-relaxed text-[color:var(--muted)]">
        Creates a public report page anyone can open. It re-checks live on save, so the score it shows is always real — not a number you can edit.
      </p>

      {state !== "done" && (
        <div className="mt-3">
          <button
            type="button"
            onClick={createShare}
            disabled={state === "loading" || !origin}
            className="inline-flex items-center gap-2 rounded-[4px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] px-4 py-2.5 text-[14px] font-semibold text-[color:var(--white)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {state === "loading" ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
                </svg>
                Creating link…
              </>
            ) : "Create a share link"}
          </button>
          {state === "error" && (
            <p className="mt-2 text-[13px] text-[color:var(--fail)]">Couldn&apos;t create the link. Try again in a moment.</p>
          )}
        </div>
      )}

      {state === "done" && id && (
        <div className="mt-3 flex items-start gap-2">
          <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre rounded-[4px] bg-[color:var(--code-bg)] px-3 py-2 font-mono text-[12px] leading-relaxed text-[color:var(--text)] ring-1 ring-[color:var(--line-strong)]">{shareUrl}</code>
          <button type="button" onClick={copy} className="shrink-0 rounded-[4px] border border-[color:var(--line-strong)] px-2.5 py-2 text-[11px] font-medium text-[color:var(--muted)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]">
            {copied ? "Copied" : "Copy"}
          </button>
          <a href={shareUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-[40px] shrink-0 items-center rounded-[4px] border border-[color:var(--line-strong)] px-2.5 py-2 text-[11px] font-medium text-[color:var(--muted)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]">
            Open
          </a>
        </div>
      )}
    </div>
  )
}

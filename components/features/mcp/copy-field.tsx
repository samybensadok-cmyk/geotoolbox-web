"use client"

import { useState } from "react"
import s from "./mcp.module.css"

/**
 * One copyable value (connector URL, CLI command, JSON block). The value is shown in full and
 * selectable; the button copies it and confirms in place. No clipboard access → the button says so
 * and the text stays selectable by hand.
 */
export function CopyField({
  value,
  label,
  copyLabel,
  copiedLabel,
  failedLabel,
  block = false,
  wrap = false,
}: {
  value: string
  /** accessible name of the field, e.g. "Connector URL" */
  label: string
  copyLabel: string
  copiedLabel: string
  failedLabel: string
  /** multi-line code block (JSON) instead of a one-line field */
  block?: boolean
  /** let a long one-line value wrap at its spaces (a CLI command) instead of scrolling */
  wrap?: boolean
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle")

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setState("copied")
    } catch {
      setState("failed")
    }
    window.setTimeout(() => setState("idle"), 2200)
  }

  return (
    <div className={block ? `${s.copy} ${s.copyBlock}` : s.copy}>
      {block ? (
        <pre className={s.copyCode} aria-label={label} tabIndex={0}>
          <code>{value}</code>
        </pre>
      ) : (
        <code className={wrap ? `${s.copyValue} ${s.copyWrap}` : s.copyValue} aria-label={label}>
          {value}
        </code>
      )}
      <button type="button" onClick={copy} className={s.copyBtn} data-state={state}>
        <span aria-live="polite">{state === "copied" ? copiedLabel : state === "failed" ? failedLabel : copyLabel}</span>
        <span className="sr-only">: {label}</span>
      </button>
    </div>
  )
}

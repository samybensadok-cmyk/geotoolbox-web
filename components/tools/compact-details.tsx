"use client"

import { useRef, useState, type ReactNode } from "react"
import { useToolPlacement } from "@/components/tools/tool-placement"
import { bridgeBeacon } from "@/components/tools/bridge-beacon"

/**
 * Article compact view (2026-12-10). Inside a blog post a full report ran 10-20 phone
 * screens before the reader reached the next step. In article placement the detail sections fold
 * behind one toggle, so the summary is followed directly by the trial bridge. On /tools pages
 * (no provider) the children render exactly as before.
 */
export function CompactDetails({ children, tool, label = "full report" }: { children: ReactNode; tool: string; label?: string }) {
  const { placement } = useToolPlacement()
  const [open, setOpen] = useState(false)
  const counted = useRef(false)
  if (placement !== "article") return <>{children}</>
  return (
    <div className="space-y-5">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          if (!open && !counted.current) { counted.current = true; bridgeBeacon("details", tool) }
          setOpen(!open)
        }}
        className="flex min-h-[44px] w-full items-center justify-between border border-[color:var(--line-strong)] bg-[color:var(--surface-2)] px-4 py-2.5 text-left font-mono text-[12px] font-semibold uppercase tracking-[0.1em] text-[color:var(--white)] hover:bg-[color:var(--surface-hover)]"
      >
        <span>{open ? `Hide the ${label}` : `Show the ${label}`}</span>
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {open && <div className="space-y-5">{children}</div>}
    </div>
  )
}

"use client"

import { useRef, useState, type ReactNode } from "react"
import { useToolPlacement } from "@/components/tools/tool-placement"
import { bridgeBeacon } from "@/components/tools/bridge-beacon"
import { l10n, useWidgetLocale, widgetLocale, type L10n } from "@/components/tools/widget-i18n"

type What = "report" | "urls"
const COPY: L10n<Record<What, { show: string; hide: string }>> = l10n({
  en: { report: { show: "Show the full report", hide: "Hide the full report" }, urls: { show: "Show the extracted URLs and report", hide: "Hide the extracted URLs and report" } },
  fr: { report: { show: "Voir le rapport complet", hide: "Masquer le rapport complet" }, urls: { show: "Voir les URL extraites et le rapport", hide: "Masquer les URL extraites et le rapport" } },
  es: { report: { show: "Ver el informe completo", hide: "Ocultar el informe completo" }, urls: { show: "Ver las URL extraídas y el informe", hide: "Ocultar las URL extraídas y el informe" } },
  de: { report: { show: "Vollständigen Bericht anzeigen", hide: "Vollständigen Bericht ausblenden" }, urls: { show: "Extrahierte URLs und Bericht anzeigen", hide: "Extrahierte URLs und Bericht ausblenden" } },
})

/**
 * Article compact view (2026-12-10). Inside a blog post a full report ran 10-20 phone
 * screens before the reader reached the next step. In article placement the detail sections fold
 * behind one toggle, so the summary is followed directly by the trial bridge. On /tools pages
 * (no provider) the children render exactly as before.
 */
export function CompactDetails({ children, tool, what = "report" }: { children: ReactNode; tool: string; what?: What }) {
  const { placement, article = "", locale = "en" } = useToolPlacement()
  const [open, setOpen] = useState(false)
  const counted = useRef(false)
  const wl = useWidgetLocale()
  const c = COPY[wl][what]
  if (placement !== "article") return <>{children}</>
  return (
    <div className="space-y-5">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          if (!open && !counted.current) { counted.current = true; bridgeBeacon("details", tool, { locale: widgetLocale(locale), slug: article }) }
          setOpen(!open)
        }}
        className="flex min-h-[44px] w-full items-center justify-between border border-[color:var(--line-strong)] bg-[color:var(--surface-2)] px-4 py-2.5 text-left font-mono text-[12px] font-semibold uppercase tracking-[0.1em] text-[color:var(--white)] hover:bg-[color:var(--surface-hover)]"
      >
        <span>{open ? c.hide : c.show}</span>
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {open && <div className="space-y-5">{children}</div>}
    </div>
  )
}

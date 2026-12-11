"use client"

import { useId, useRef, useState } from "react"
import { trackEvent } from "@/lib/analytics"
import { useToolPlacement } from "@/components/tools/tool-placement"
import { l10n, useWidgetLocale, type L10n } from "@/components/tools/widget-i18n"
import { PLAN_PICKER_PAGES } from "@/lib/plan-picker-data"
import { frenchTypography } from "@/lib/french-typography"
import { slugify } from "@/lib/utils"
import s from "./plan-picker.module.css"

/**
 * "Which plan do I need?" (wave 4, 2026-12-11). Article-only: the options are the host post's own
 * ladder and the result is a receipt (plan, price as the post states it, what you get, where and when
 * the price was checked), then one line to the post's own section on why the price matters for a brand.
 * Data and rules: lib/plan-picker-data.ts. No network call, no input stored.
 */
const COPY: L10n<{ q: string; yours: string; noPrice: string; api: string; keep: string }> = l10n({
  en: {
    q: "Which line sounds most like you?",
    yours: "Your plan",
    noPrice: "Price: see the plan table above (we could not re-check it this month)",
    api: "No subscription: you pay per token your software uses.",
    keep: "Nothing forces you to switch yet, and switching cannot be undone.",
  },
  fr: {
    q: "Quelle phrase vous ressemble le plus ?",
    yours: "Votre formule",
    noPrice: "Prix : voir le tableau des formules plus haut (nous n'avons pas pu le revérifier ce mois-ci)",
    api: "Pas d'abonnement : vous payez au token ce que consomme votre logiciel.",
    keep: "Rien ne vous oblige encore à changer, et le passage est irréversible.",
  },
  es: {
    q: "¿Qué frase se parece más a ti?",
    yours: "Tu plan",
    noPrice: "Precio: consulta la tabla de planes de más arriba (no hemos podido volver a comprobarlo este mes)",
    api: "Sin suscripción: pagas por los tokens que consume tu software.",
    keep: "Nada te obliga a cambiarte todavía, y el cambio no se puede deshacer.",
  },
  de: {
    q: "Welcher Satz passt am besten zu dir?",
    yours: "Dein Tarif",
    noPrice: "Preis: siehe Tariftabelle weiter oben (diesen Monat konnten wir ihn nicht erneut prüfen)",
    api: "Kein Abo: Du zahlst pro Token, den deine Software verbraucht.",
    keep: "Noch zwingt dich nichts zum Wechsel, und er lässt sich nicht rückgängig machen.",
  },
})

export function planPickerKey(locale: string | undefined, slug: string | undefined): string {
  return `${locale || "en"}/${slug || ""}`
}

export function PlanPickerWidget() {
  const { locale, article } = useToolPlacement()
  const wl = useWidgetLocale()
  const page = PLAN_PICKER_PAGES[planPickerKey(locale, article)]
  const [sel, setSel] = useState<number | null>(null)
  // One usage event per page view (Neon/advisor): changing the answer is not a new use of the tool.
  const tracked = useRef(false)
  const qid = useId()
  if (!page) return null
  const typo = (t: string) => (wl === "fr" ? frenchTypography(t) : t)
  const c = COPY[wl]
  const r = sel === null ? null : page.rungs[sel]
  return (
    <div className={s.picker}>
      {/* Native radios (Sol r1): one tab stop, arrow keys move the choice, screen readers announce the group. */}
      <fieldset className={s.opts}>
        <legend id={qid} className={s.q}>{c.q}</legend>
        {page.rungs.map((x, i) => (
          <label key={i} className={s.opt} data-checked={sel === i || undefined}>
            <input
              type="radio"
              name={`${qid}-plan`}
              className={s.radio}
              checked={sel === i}
              onChange={() => {
                setSel(i)
                if (!tracked.current) {
                  tracked.current = true
                  trackEvent("free_tool_used", { tool: "plan_picker", vendor: page.vendor, plan: x.plan, placement: "article", article: article ?? "", locale: locale ?? "en" })
                }
              }}
            />
            <span>{typo(x.label)}</span>
          </label>
        ))}
      </fieldset>
      {/* The live region is always mounted, so the first result is announced too. */}
      <div aria-live="polite">
        {r && (
          <div className={s.receipt}>
            <p className={s.rk}>{c.yours}</p>
            <p className={s.plan}>{typo(r.plan)}</p>
            {r.price ? (
              <p className={s.priceRow}>
                {/* Inner inline span: a flex item is blockified, so the marker must sit on an inline box to follow each line (wave 4b long prices). */}
                <span className={s.price}><span className={s.priceText}>{typo(r.price)}</span></span>
                {r.price2 && !r.price2Label && <span className={s.price2}>{typo(r.price2)}</span>}
              </p>
            ) : r.kind === "note" ? null : (
              <p className={s.priceMissing}>{r.kind === "api" ? c.api : r.kind === "keep" ? c.keep : c.noPrice}</p>
            )}
            {r.detail && <p className={s.detail}>{typo(r.detail)}</p>}
            {/* After the plan's own detail, so Standard's allowance never reads as the Premium seats' (Neon r2). */}
            {r.price2 && r.price2Label && (
              <p className={s.detail}>
                {typo(r.price2Label)} <span className={s.price2Inline}>{typo(r.price2)}</span>
              </p>
            )}
            {r.note && <p className={s.note}>{typo(r.note)}</p>}
            <p className={s.src}>{typo(page.source)}</p>
            <a className={s.brand} href={`#${slugify(page.brandHeading)}`}>
              {typo(page.brandHeading)} <span aria-hidden="true">↓</span>
            </a>
          </div>
        )}
      </div>
    </div>
  )
}

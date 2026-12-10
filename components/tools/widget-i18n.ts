"use client"

import { useToolPlacement } from "@/components/tools/tool-placement"
import { frenchTypography } from "@/lib/french-typography"

/**
 * Widget UI translations (2026-12-10, wave 3). The free-tool widgets render English on /tools and in
 * EN posts; inside a FR/ES/DE post (ToolPlacementProvider locale) they render that locale.
 *
 * Every dictionary is `L10n<T>` = one full `T` per locale, so a missing key is a TYPE ERROR and the
 * build fails: no silent fallback to English. Strings may be functions for interpolation.
 * `l10n()` applies French typography (narrow no-break spaces before ; : ? !, typographic apostrophe,
 * "0 €" spacing) to every FR string once, so dictionary authors write plain spaces.
 */
export const WIDGET_UI_LOCALES = ["en", "fr", "es", "de"] as const
export type WidgetLocale = (typeof WIDGET_UI_LOCALES)[number]
export type L10n<T> = Record<WidgetLocale, T>

export function widgetLocale(l?: string | null): WidgetLocale {
  return l === "fr" || l === "es" || l === "de" ? l : "en"
}

/** The locale a widget renders in: the article's locale inside a post, English elsewhere. */
export function useWidgetLocale(): WidgetLocale {
  return widgetLocale(useToolPlacement().locale)
}

/** BCP 47 tag for Intl number formatting. */
export const NUMBER_LOCALE: L10n<string> = { en: "en-US", fr: "fr-FR", es: "es-ES", de: "de-DE" }

type Deep = unknown
function frTypo(v: Deep): Deep {
  if (typeof v === "string") return frenchTypography(v)
  if (typeof v === "function") {
    const f = v as (...a: unknown[]) => unknown
    return (...a: unknown[]) => frTypo(f(...a))
  }
  if (Array.isArray(v)) return v.map(frTypo)
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, frTypo(x)]))
  return v
}

/** Declare a dictionary. FR strings get French typography; other locales pass through unchanged. */
export function l10n<T>(d: L10n<T>): L10n<T> {
  return { ...d, fr: frTypo(d.fr) as T }
}

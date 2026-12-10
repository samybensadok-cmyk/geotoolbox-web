"use client"

import { createContext, useContext } from "react"

/**
 * Where a free-tool widget is mounted. The /tools pages render widgets without a provider (empty
 * params, so their `free_tool_used` events are unchanged); <ArticleWidget> wraps them with
 * { placement: "article", article: <slug>, locale } so GA4 can split article runs from tool-page runs.
 */
export type ToolPlacement = { placement?: string; article?: string; locale?: string }

const Ctx = createContext<ToolPlacement>({})

export const ToolPlacementProvider = Ctx.Provider

export function useToolPlacement(): ToolPlacement {
  return useContext(Ctx)
}

import type { Post } from "./content"
import { injectArticleWidget, type ArticleWidgetTool } from "./article-widgets"
import { CLAUDE_CONNECTOR_PRICING_KEYS, injectClaudeConnectorCard } from "./claude-connector-cards"
import { injectBrandBattleWidget, type BrandBattleEngine } from "./brand-battle-widgets"
import { injectApiCostCalculator } from "./api-cost-placements"
import type { ApiCostPresetId } from "./api-cost-data"
import { injectInlineCta } from "./inline-cta"

export type ArticleBodyComposition = {
  source: string
  widget: { injected: boolean; tool?: ArticleWidgetTool }
  connector: { injected: boolean }
  brandBattle: { injected: boolean; engines?: readonly [BrandBattleEngine, BrandBattleEngine] }
  apiCost: { injected: boolean; preset?: ApiCostPresetId }
  inlineCta: { injected: boolean }
}

/**
 * Single source of truth for blog post MDX render-time injections (ArticleWidget, ClaudeConnectorCard,
 * BrandBattleWidget, ApiCostCalculator, InlineCta). Shared between app/[locale]/blog/[slug]/page.tsx,
 * scripts/check-article-widgets.mjs, and unit test scripts so build checks exercise the exact runtime path.
 */
export function composeArticleBody(
  post: Post,
  ready?: (tool: ArticleWidgetTool, post: Pick<Post, "slug" | "locale">, source: string) => boolean,
  opts?: { ignoreEnvKillSwitch?: boolean }
): ArticleBodyComposition {
  const widget = injectArticleWidget(post, post.content, ready)
  const hasHandWidget = /<([A-Z][A-Za-z]*Widget|ClaudeConnectorCard|ApiCostCalculator)\b/.test(post.content)
  const hasWidget = widget.injected || hasHandWidget
  const key = `${post.locale}/${post.slug}`

  // Comparison pages get at most 1 interactive card/widget; only the 4 mapped Claude pricing keys
  // co-place Plan Picker + ClaudeConnectorCard (>=3 H2s apart) and suppress InlineCta.
  const connectorAllowed =
    !hasHandWidget &&
    (!hasWidget || (widget.injected && widget.tool === "plan-picker" && CLAUDE_CONNECTOR_PRICING_KEYS.has(key)))

  const connector = connectorAllowed
    ? injectClaudeConnectorCard(post, widget.source, opts)
    : { source: widget.source, injected: false }

  if (connector.injected) {
    return {
      source: connector.source,
      widget: { injected: widget.injected, tool: widget.tool },
      connector: { injected: true },
      brandBattle: { injected: false },
      apiCost: { injected: false },
      inlineCta: { injected: false },
    }
  }

  // Brand Battle widget: only on posts with no ArticleWidget, no hand-embedded widget, and no ClaudeConnectorCard.
  const brandBattle = !hasWidget
    ? injectBrandBattleWidget(post, widget.source, opts)
    : { source: widget.source, injected: false }

  if (brandBattle.injected) {
    return {
      source: brandBattle.source,
      widget: { injected: false },
      connector: { injected: false },
      brandBattle: { injected: true, engines: brandBattle.engines },
      apiCost: { injected: false },
      inlineCta: { injected: false },
    }
  }

  // API Cost Calculator: only on posts with no other widget or card. Its bridge replaces InlineCta.
  const apiCost: { source: string; injected: boolean; preset?: ApiCostPresetId } = !hasWidget
    ? injectApiCostCalculator(post, widget.source, opts)
    : { source: widget.source, injected: false }

  if (apiCost.injected) {
    return {
      source: apiCost.source,
      widget: { injected: false },
      connector: { injected: false },
      brandBattle: { injected: false },
      apiCost: { injected: true, preset: apiCost.preset },
      inlineCta: { injected: false },
    }
  }

  if (widget.injected && widget.tool === "plan-picker") {
    const cta = injectInlineCta({ ...post, content: widget.source })
    return {
      source: cta.source,
      widget: { injected: true, tool: widget.tool },
      connector: { injected: false },
      brandBattle: { injected: false },
      apiCost: { injected: false },
      inlineCta: { injected: cta.injected },
    }
  }

  if (hasWidget) {
    return {
      source: widget.source,
      widget: { injected: widget.injected, tool: widget.tool },
      connector: { injected: false },
      brandBattle: { injected: false },
      apiCost: { injected: false },
      inlineCta: { injected: false },
    }
  }

  const cta = injectInlineCta(post)
  return {
    source: cta.source,
    widget: { injected: false },
    connector: { injected: false },
    brandBattle: { injected: false },
    apiCost: { injected: false },
    inlineCta: { injected: cta.injected },
  }
}

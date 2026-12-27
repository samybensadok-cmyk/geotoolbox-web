import type { Post } from "./content"
import { injectArticleWidget, type ArticleWidgetTool } from "./article-widgets"
import { CLAUDE_CONNECTOR_PRICING_KEYS, injectClaudeConnectorCard } from "./claude-connector-cards"
import { injectInlineCta } from "./inline-cta"

export type ArticleBodyComposition = {
  source: string
  widget: { injected: boolean; tool?: ArticleWidgetTool }
  connector: { injected: boolean }
  inlineCta: { injected: boolean }
}

/**
 * Single source of truth for blog post MDX render-time injections (ArticleWidget, ClaudeConnectorCard,
 * InlineCta). Shared between app/[locale]/blog/[slug]/page.tsx, scripts/check-article-widgets.mjs, and
 * scripts/test-claude-connector.mjs so build checks test the exact runtime composition.
 */
export function composeArticleBody(
  post: Post,
  ready?: (tool: ArticleWidgetTool, post: Pick<Post, "slug" | "locale">, source: string) => boolean,
  opts?: { ignoreEnvKillSwitch?: boolean }
): ArticleBodyComposition {
  const widget = injectArticleWidget(post, post.content, ready)
  const hasHandWidget = /<[A-Z][A-Za-z]*Widget\b/.test(post.content)
  const hasWidget = widget.injected || hasHandWidget
  const key = `${post.locale}/${post.slug}`

  // Comparison pages get at most 1 interactive card; only the 4 mapped Claude pricing keys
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
      inlineCta: { injected: false },
    }
  }

  if (widget.injected && widget.tool === "plan-picker") {
    const cta = injectInlineCta({ ...post, content: widget.source })
    return {
      source: cta.source,
      widget: { injected: true, tool: widget.tool },
      connector: { injected: false },
      inlineCta: { injected: cta.injected },
    }
  }

  if (hasWidget) {
    return {
      source: widget.source,
      widget: { injected: widget.injected, tool: widget.tool },
      connector: { injected: false },
      inlineCta: { injected: false },
    }
  }

  const cta = injectInlineCta(post)
  return {
    source: cta.source,
    widget: { injected: false },
    connector: { injected: false },
    inlineCta: { injected: cta.injected },
  }
}

import type { Post } from "./content"

// ---------------------------------------------------------------------------
// Curated browse taxonomy for the blog index.
//
// Raw frontmatter tags are METADATA (102 of them, mostly one-offs) used for
// related-posts and per-article chips. They are NOT navigation. These ~6
// editorial topics are what the index filters on.
//
// Each post is assigned to exactly ONE primary topic (first match in the order
// below), so counts partition cleanly and no post is double-listed. The order
// is "most specific first" -> the universal "geo"/"ai-visibility" tags only
// matter for the GEO Fundamentals catch-all at the end.
// ---------------------------------------------------------------------------

export type Topic = {
  slug: string
  tags: string[]
}

export const TOPICS: Topic[] = [
  {
    slug: "comparisons",
    tags: [
      "ai-comparison", "comparison", "comparisons", "agency-vs-software", "chinese-ai-models",
      "claude-vs-chatgpt", "claude-vs-gemini", "gemini-vs-chatgpt", "mistral-vs-chatgpt",
      "grok-vs-chatgpt", "grok-vs-claude", "grok-vs-gemini", "chatgpt-vs-perplexity",
      "microsoft-copilot-vs-chatgpt", "copilot-vs-chatgpt", "copilot-vs-gemini",
      "claude-vs-copilot", "github-copilot", "copilot",
      "gemini-flash-vs-flash-lite", "kimi-k3-vs-claude", "llm-comparison", "best-ai-model", "llm-rankings",
      "claude-models-compared", "sonnet-vs-opus", "perplexity-vs-claude", "claude-vs-perplexity",
      "semrush-vs-ahrefs", "seo-tools", "okf-vs-rag", "ollama-vs-lm-studio",
      "ai seo agency", "geo agency", "generative engine optimization", "seo-agency", "saas seo agency",
    ],
  },
  {
    slug: "how-ai-works",
    tags: [
      "transformer", "tokens", "tokenization", "vector-embeddings", "rag",
      "temperature", "ai-temperature", "llm-temperature", "sampling",
      "constitutional-ai", "content-chunking", "query-fan-out", "ai-mode", "google-ai-mode",
      "how-does-chatgpt-work", "how-does-claude-work",
      "how-ai-works", "interpretability", "ai-consciousness", "mechanistic-interpretability",
      "local-llm", "run-llm-locally", "ollama", "self-host-llm", "vllm",
    ],
  },
  {
    slug: "crawlers-agents",
    tags: [
      "ai-crawlers", "gptbot", "robots-txt", "llms-txt", "sitemap", "xml-sitemap", "technical-seo", "bing-webmaster-tools", "indexnow",
      "agentic-ai", "ai-agents", "agent-ready-website", "agentic-browsing",
      "agentic-commerce", "agentic-payments", "what-is-agentic-ai", "x402",
      "ai-browser", "comet", "perplexity-comet",
      "claude-code", "context-window", "agentic-seo", "ai-employees",
    ],
  },
  {
    slug: "tools-tracking",
    tags: [
      "tools", "measurement", "metrics", "rank-tracking", "audit",
      "share-of-voice", "ai-citation", "ai-overviews", "reddit", "reddit-seo", "pricing", "review",
      "ai-brand-sentiment", "brand-sentiment", "sentiment-analysis",
      "link building", "link building platforms", "backlinks", "digital pr",
      "gemini-pricing", "gemini-api", "gemini-api-pricing", "api-pricing", "vertex-ai", "ai-pricing", "copilot-pricing", "chatgpt-pricing", "claude-pricing", "deepseek-pricing", "kimi-pricing",
      "ai-token-cost", "llm-api-pricing", "token-pricing", "openai-api-pricing",
      "black friday", "ai deals", "deals",
    ],
  },
  {
    slug: "ai-engines",
    tags: [
      "claude-fable-5-1", "fable-5-1", "claude-fable-5-2", "fable-5-2",
      "chatgpt", "chatgpt-search", "gemini", "google-gemini", "gemini-ai", "gemini-gems", "gemini-seo", "gemini-omni", "gemini-4-argon", "gemini-4-hydrogen", "gemini-4-neon",
      "claude", "claude-seo", "claude-fable-5", "claude-mythos", "claude-sonnet-5", "sonnet-5", "claude-opus-5", "opus-5", "claude-opus-5-6", "opus-5-6",
      "grok", "grok-ai", "grok-5", "grok-5-release-date", "grok-4.5", "grok-4.6", "grok-imagine", "xai", "spacexai",
      "perplexity", "deepseek", "deepseek-r1", "deepseek-v4", "kimi-ai", "kimi-k2", "kimi-k3",
      "inkling", "inkling-ai", "thinking-machines-lab", "mira-murati",
      "moonshot-ai", "qwen", "qwen3", "qwen3-8-max", "qwen4", "qwen4-max", "tongyi-qianwen", "alibaba",
      "glm", "glm-5-2", "zhipu-ai", "z-ai", "openai", "anthropic", "gpt-5-6", "gpt-6", "astra",
      "copilot", "microsoft-copilot", "copilot-ai", "copilot-seo",
      "copilot-studio", "microsoft-copilot-studio", "copilot-agents",
      "meta-ai", "meta", "llama", "muse-spark", "meta-ai-vs-chatgpt",
      "elon-musk", "chinese-ai", "ai-assistant", "ai-news", "open-weights",
      "mistral", "mistral-ai", "mistral-large", "vibe", "le-chat", "cest-quoi-mistral", "ia-francaise",
      "what-is-claude-ai", "what-is-gemini", "what-is-grok", "what-is-copilot",
      "what-is-deepseek", "what-is-kimi-ai", "what-is-qwen", "what-is-glm-5-3",
      "jev", "typesafe-ai", "system-one-model", "rlcd",
      "amazon-ergo",
    ],
  },
  {
    // Catch-all: foundational GEO/AEO concept posts. Its tag list includes the
    // universal "geo"/"ai-visibility"/"llm" tags so every post that did not
    // match a more specific topic lands here.
    slug: "geo-fundamentals",
    tags: [
      "aeo", "llmo", "llm-seo", "llm", "generative-ai", "eeat",
      "schema-markup", "structured-data", "technical-seo", "content-strategy",
      "content", "writing", "ecommerce", "seo", "checklist", "ai-search",
      "geo", "ai-visibility", "ai-seo", "generative-engine-optimization",
      "zero-click", "zero-click-search",
    ],
  },
]

const FALLBACK: Topic = TOPICS[TOPICS.length - 1]

/** The single primary topic a post belongs to (first match, else GEO Fundamentals). */
export function primaryTopic(post: Post): Topic {
  for (const t of TOPICS) {
    if (post.tags.some((tag) => t.tags.includes(tag))) return t
  }
  return FALLBACK
}

export function topicBySlug(slug: string): Topic | undefined {
  return TOPICS.find((t) => t.slug === slug)
}

/** Post count per topic slug, using the mutually-exclusive primary assignment. */
export function topicCounts(posts: Post[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const t of TOPICS) counts[t.slug] = 0
  for (const p of posts) counts[primaryTopic(p).slug]++
  return counts
}

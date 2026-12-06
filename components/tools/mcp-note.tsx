import Link from "next/link"
import tk from "./tools-dark.module.css"

/** Quiet pointer from a free web check to the same check inside Claude (MCP connector, 2026-12-06). EN-only like the tool pages. */
export function McpNote({ tool }: { tool: string }) {
  return (
    <p className={tk.mcpNote}>
      Prefer to ask in Claude? This check also runs there through our free MCP connector (<code>{tool}</code>), no account
      needed.{" "}
      <Link href="/features/mcp-connector?ref=tool-mcp-note" prefetch={false}>
        Set it up →
      </Link>
    </p>
  )
}

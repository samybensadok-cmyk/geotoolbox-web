import { mcpDemo } from "./demo-data"
import s from "./mcp.module.css"

export type DemoCopy = {
  head: string
  youAsk: string
  prompt: string
  calls: string
  returns: string
  checked: string
  allowed: string
  blocked: string
  colCrawler: string
  colResult: string
  colRule: string
  statusAllowed: string
  statusBlocked: string
  caption: string
}

/**
 * The hero proof: one real check_ai_crawler_access result (generated file, never hand-typed), laid out
 * as the three moments of a call: the question, the tool call, the structured answer.
 */
export function McpDemoPanel({ copy, dateLabel }: { copy: DemoCopy; dateLabel: string }) {
  const d = mcpDemo
  return (
    <figure className={s.demo}>
      <div className={s.demoHead}>
        <span>{copy.head}</span>
        <span className={s.demoLive}>{dateLabel}</span>
      </div>

      <div className={s.demoStep}>
        <p className={s.demoKicker}>{copy.youAsk}</p>
        <p className={s.demoPrompt}>{copy.prompt.replace("{site}", d.site)}</p>
      </div>

      <div className={s.demoStep}>
        <p className={s.demoKicker}>{copy.calls}</p>
        <p className={s.demoCall}>
          <span className={s.demoFn}>{d.tool}</span>
          <span className={s.demoArg}>({`url: "${d.site}"`})</span>
        </p>
      </div>

      <div className={s.demoStep}>
        <p className={s.demoKicker}>{copy.returns}</p>
        <dl className={s.demoStats}>
          <div>
            <dt>{copy.checked}</dt>
            <dd>{d.summary.checked}</dd>
          </div>
          <div>
            <dt>{copy.allowed}</dt>
            <dd>{d.summary.allowed}</dd>
          </div>
          <div className={s.demoStatHot}>
            <dt>{copy.blocked}</dt>
            <dd>{d.summary.blocked}</dd>
          </div>
        </dl>
        <table className={s.demoTable}>
          <thead>
            <tr>
              <th scope="col">{copy.colCrawler}</th>
              <th scope="col">{copy.colResult}</th>
              <th scope="col">{copy.colRule}</th>
            </tr>
          </thead>
          <tbody>
            {d.rows.map((r) => (
              <tr key={r.crawler}>
                <th scope="row">
                  {r.crawler}
                  {r.rule ? <span className={s.demoRuleInline}>{r.rule}</span> : null}
                </th>
                <td>
                  <span className={r.status === "blocked" ? s.tagBlocked : s.tagAllowed}>
                    {r.status === "blocked" ? copy.statusBlocked : copy.statusAllowed}
                  </span>
                </td>
                <td className={s.demoRule}>{r.rule ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <figcaption className={s.demoCap}>{copy.caption.replace("{site}", d.site)}</figcaption>
    </figure>
  )
}

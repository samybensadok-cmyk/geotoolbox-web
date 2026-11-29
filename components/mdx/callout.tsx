import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import styles from "./callout.module.css"

export type CalloutType = "info" | "warning" | "tip" | "danger" | "note"

type CalloutProps = {
  type?: CalloutType
  title?: string
  children: ReactNode
}

const variantClasses: Record<CalloutType, string> = {
  info: styles.info,
  warning: styles.warning,
  tip: styles.tip,
  danger: styles.danger,
  note: styles.note,
}

function CalloutIcon({ type }: { type: CalloutType }) {
  switch (type) {
    case "note":
      return (
        <svg
          className={styles.svg}
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M3.75 2.25h5.5l3 3v8.5h-8.5v-11.5Z" />
          <path d="M9.25 2.25v3h3" />
          <path d="M5.75 8.5h4.5M5.75 11h2.75" />
        </svg>
      )
    case "tip":
      return (
        <svg
          className={styles.svg}
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M6 10.25c0-1.1-1.75-1.9-1.75-4a3.75 3.75 0 1 1 7.5 0c0 2.1-1.75 2.9-1.75 4H6Z" />
          <path d="M6.25 12.25h3.5M7 13.75h2" />
        </svg>
      )
    case "warning":
      return (
        <svg
          className={styles.svg}
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.55"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M7.47 3.16Q8 2.2 8.53 3.16l5.04 9.08Q14.1 13.2 13 13.2H3q-1.1 0-.57-.96l5.04-9.08Z" />
          <path d="M8 6.2v3.05" />
          <circle cx="8" cy="11.2" r="0.75" fill="currentColor" stroke="none" />
        </svg>
      )
    case "danger":
      return (
        <svg
          className={styles.svg}
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.55"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M5.62 2.25h4.76l3.37 3.37v4.76l-3.37 3.37H5.62l-3.37-3.37V5.62l3.37-3.37Z" />
          <path d="M8 5.2v3.35" />
          <circle cx="8" cy="10.8" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      )
    case "info":
    default:
      return (
        <svg
          className={styles.svg}
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.55"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="8" cy="8" r="5.75" />
          <path d="M8 7.4v3.35" />
          <circle cx="8" cy="5.1" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      )
  }
}

export function Callout({ type = "info", title, children }: CalloutProps) {
  const resolvedType: CalloutType =
    type in variantClasses ? type : "info"
  const hasTitle = Boolean(title && title.trim().length > 0)

  if (hasTitle) {
    return (
      <div
        role="note"
        className={cn(styles.callout, variantClasses[resolvedType], styles.hasTitle)}
      >
        <div className={styles.header}>
          <span className={styles.icon} aria-hidden="true">
            <CalloutIcon type={resolvedType} />
          </span>
          <div className={styles.title}>{title}</div>
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    )
  }

  return (
    <div
      role="note"
      className={cn(styles.callout, variantClasses[resolvedType])}
    >
      <span className={styles.icon} aria-hidden="true">
        <CalloutIcon type={resolvedType} />
      </span>
      <div className={styles.body}>{children}</div>
    </div>
  )
}

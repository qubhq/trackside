import type { ReactNode } from "react"

export type BadgeProps = {
  title?: string
  children: ReactNode
}

export function Badge({ title, children }: BadgeProps) {
  return (
    <span className="badge" title={title}>
      {children}
    </span>
  )
}

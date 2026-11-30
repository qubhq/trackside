import Tag from "@jetbrains/ring-ui-built/components/tag/tag"

import { Badge, type BadgeProps } from "./badge"

export function TextBadge({ title, children }: BadgeProps) {
  return (
    <Badge title={title}>
      <Tag readOnly interactive={false}>
        {children}
      </Tag>
    </Badge>
  )
}

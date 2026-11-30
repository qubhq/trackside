import { FieldValueBadge } from "./field_value_badge"
import type { IssueBadgeProps } from "./types"

export function StateBadge({ issue: { state } }: IssueBadgeProps) {
  return state && <FieldValueBadge value={state} />
}

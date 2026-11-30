import { FieldValueBadge } from "./field_value_badge"
import type { IssueFactProps } from "./types"

export function StateBadge({ issue: { state } }: IssueFactProps) {
  return state && <FieldValueBadge value={state} />
}

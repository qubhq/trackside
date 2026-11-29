import type { FieldValue } from "~/youtrack/types"

export function FieldValueBadge({ value }: { value: FieldValue }) {
  const { name, color } = value

  return (
    <span
      className="ch-badge"
      style={{
        backgroundColor: color?.background,
        borderColor: color?.background,
        color: color?.foreground
      }}>
      {name}
    </span>
  )
}

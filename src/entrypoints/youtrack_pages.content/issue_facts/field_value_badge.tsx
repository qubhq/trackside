import Tag from "@jetbrains/ring-ui-built/components/tag/tag"

import type { FieldValue } from "~/utils/youtrack_api/types"

import { Badge } from "./badge"

export function FieldValueBadge({ value }: { value: FieldValue }) {
  const { name, color } = value

  return (
    <Badge>
      <Tag
        readOnly
        interactive={false}
        backgroundColor={color?.background}
        textColor={color?.foreground}>
        {name}
      </Tag>
    </Badge>
  )
}

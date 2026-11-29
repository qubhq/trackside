export type FieldColor = {
  background: string
  foreground: string
}

export type FieldValue = {
  name: string
  color: FieldColor | null
}

export type Issue = {
  state: FieldValue | null
  priority: FieldValue | null
}

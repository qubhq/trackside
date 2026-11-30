export type FieldColor = {
  background: string
  foreground: string
}

export type FieldValue = {
  name: string
  color: FieldColor | null
}

export type SubtaskProgress = {
  resolvedCount: number
  subtaskCount: number
}

export type Blocker = {
  issueId: string
  summary: string | null
}

export type FoundIssue = {
  issueId: string
  summary: string | null
}

export type User = {
  name: string
  avatarURL: string
}

export type Issue = {
  state: FieldValue | null
  priority: FieldValue | null
  subtaskProgress: SubtaskProgress | null
  blockers: Blocker[]
  assignee: User | null
}

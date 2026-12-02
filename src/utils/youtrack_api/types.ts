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

export type Parent = {
  issueId: string
  summary: string | null
}

export type Subtask = {
  issueId: string
  summary: string | null
  isResolved: boolean
}

export type UncategorizedCard = {
  issueId: string
  isResolved: boolean
  parent: Parent | null
}

export type Board = {
  boardId: string
  sprintId: string
  filter: string
}

export type FoundIssue = {
  issueId: string
  summary: string | null
}

export type User = {
  name: string
  avatarURL: string
}

export type StateChange = {
  stateName: string | null
  changedAt: number
}

export type Issue = {
  id: string
  state: FieldValue | null
  priority: FieldValue | null
  subtaskProgress: SubtaskProgress | null
  blockers: Blocker[]
  assignee: User | null
  isResolved: boolean
  createdAt: number
  updatedAt: number
}

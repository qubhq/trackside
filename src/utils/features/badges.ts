export const BADGES = {
  priority: { name: "Priority" },
  state: { name: "State" },
  time_in_state: {
    name: "Time in state",
    description: "How long an unresolved issue has been in its state"
  },
  blocked: {
    name: "Blocked",
    description: "Depends on an issue that is not resolved"
  },
  subtask_progress: {
    name: "Subtask progress",
    description: "How many of its subtasks are resolved"
  },
  assignee: { name: "Assignee" }
}

export type BadgeId = keyof typeof BADGES

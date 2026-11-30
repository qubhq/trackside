type Fact = {
  name: string
  description?: string
}

const facts = {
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

export type FactId = keyof typeof facts

export const FACTS: Readonly<Record<FactId, Fact>> = facts

export const FACT_IDS = Object.keys(facts).filter(isFactId)

function isFactId(id: string): id is FactId {
  return id in facts
}

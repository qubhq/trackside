import Text from "@jetbrains/ring-ui-built/components/text/text"
import type { ReactNode } from "react"

import { AssigneeBadge } from "~/entrypoints/youtrack_pages.content/issue_facts/assignee_badge"
import { Badge } from "~/entrypoints/youtrack_pages.content/issue_facts/badge"
import { BlockedBadge } from "~/entrypoints/youtrack_pages.content/issue_facts/blocked_badge"
import { FieldValueBadge } from "~/entrypoints/youtrack_pages.content/issue_facts/field_value_badge"
import { StateBadge } from "~/entrypoints/youtrack_pages.content/issue_facts/state_badge"
import { SubtaskCount } from "~/entrypoints/youtrack_pages.content/issue_facts/subtask_count"
import { TextBadge } from "~/entrypoints/youtrack_pages.content/issue_facts/text_badge"
import type { FactId } from "~/utils/features/facts"
import type { Issue } from "~/utils/youtrack_api/types"

const SAMPLE_PRIORITY = {
  name: "Major",
  color: { background: "#FED277", foreground: "#734803" }
}

const SAMPLE_SUBTASK_PROGRESS = { resolvedCount: 6, subtaskCount: 7 }

const SAMPLE_ASSIGNEE = { name: "Jane Doe", avatarURL: "" }

const SAMPLE_ISSUE: Issue = {
  id: "",
  state: {
    name: "In Progress",
    color: { background: "#A2BEF8", foreground: "#203C72" }
  },
  priority: SAMPLE_PRIORITY,
  subtaskProgress: SAMPLE_SUBTASK_PROGRESS,
  blockers: [{ issueId: "", summary: null }],
  assignee: SAMPLE_ASSIGNEE,
  isResolved: false,
  createdAt: 0,
  updatedAt: 0
}

export const SAMPLE_BADGES: Record<FactId, ReactNode> = {
  priority: <FieldValueBadge value={SAMPLE_PRIORITY} />,
  state: <StateBadge issue={SAMPLE_ISSUE} />,
  time_in_state: <TextBadge>12d</TextBadge>,
  blocked: <BlockedBadge issue={SAMPLE_ISSUE} />,
  subtask_progress: (
    <Badge>
      <Text info size={Text.Size.S}>
        <SubtaskCount progress={SAMPLE_SUBTASK_PROGRESS} />
      </Text>
    </Badge>
  ),
  assignee: <AssigneeBadge issue={SAMPLE_ISSUE} />
}

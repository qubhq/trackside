import { FeatureGroup } from "~/utils/features/feature_group"

export const FEATURE_GROUPS = {
  swimlanes: new FeatureGroup("Board swimlanes", [
    { id: "swimlane_priority", name: "Priority" },
    { id: "swimlane_state", name: "State" },
    {
      id: "swimlane_time_in_state",
      name: "Time in state",
      description: "How long an unresolved issue has been in its state"
    },
    {
      id: "swimlane_blocked",
      name: "Blocked",
      description: "Depends on an issue that is not resolved"
    },
    {
      id: "swimlane_subtask_progress",
      name: "Subtask progress",
      description: "How many of its subtasks are resolved"
    },
    { id: "swimlane_assignee", name: "Assignee" }
  ]),
  linkedIssues: new FeatureGroup("Linked issues", [
    { id: "linked_issue_state", name: "State" },
    {
      id: "linked_issue_time_in_state",
      name: "Time in state",
      description: "How long an unresolved issue has been in its state"
    },
    {
      id: "linked_issue_blocked",
      name: "Blocked",
      description: "Depends on an issue that is not resolved"
    },
    { id: "linked_issue_assignee", name: "Assignee" }
  ]),
  browser: new FeatureGroup("Browser", [
    {
      id: "address_bar_search",
      name: "Address bar search",
      description: "Type yt and an issue or words in the address bar"
    },
    {
      id: "toolbar_connection_error",
      name: "Connection error on the icon",
      description: "When the token is rejected or the address has no YouTrack"
    }
  ])
}

export type FeatureIdInGroup<Group> =
  Group extends FeatureGroup<infer Id> ? Id : never

export type FeatureId = FeatureIdInGroup<
  (typeof FEATURE_GROUPS)[keyof typeof FEATURE_GROUPS]
>

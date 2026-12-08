import { factFeature } from "~/utils/features/fact_feature"
import { FeatureGroup } from "~/utils/features/feature_group"

export const FEATURE_GROUPS = {
  swimlanes: new FeatureGroup("Board swimlanes", [
    factFeature("swimlane_priority", "priority"),
    factFeature("swimlane_state", "state"),
    factFeature("swimlane_time_in_state", "time_in_state"),
    factFeature("swimlane_blocked", "blocked"),
    factFeature("swimlane_subtask_progress", "subtask_progress"),
    factFeature("swimlane_assignee", "assignee")
  ]),
  cards: new FeatureGroup("Board cards", [
    factFeature("card_time_in_state", "time_in_state"),
    factFeature("card_blocked", "blocked")
  ]),
  linkedIssues: new FeatureGroup("Linked issues", [
    factFeature("linked_issue_state", "state"),
    factFeature("linked_issue_time_in_state", "time_in_state"),
    factFeature("linked_issue_blocked", "blocked"),
    factFeature("linked_issue_subtask_progress", "subtask_progress"),
    factFeature("linked_issue_assignee", "assignee")
  ]),
  issuePage: new FeatureGroup("Issue page", [
    factFeature("issue_time_in_state", "time_in_state"),
    factFeature("issue_blocked", "blocked"),
    factFeature("issue_subtask_progress", "subtask_progress")
  ]),
  swimlaneCollapsing: new FeatureGroup("Collapsing swimlanes", [
    {
      id: "collapse_all_swimlanes",
      name: "Button for all swimlanes",
      description: "On the toolbar of a board, to collapse and expand them"
    },
    {
      id: "collapse_resolved_swimlanes",
      name: "Resolved swimlanes",
      description: "Are collapsed when their issue is resolved",
      isOffByDefault: true
    },
    {
      id: "collapse_empty_swimlanes",
      name: "Empty swimlanes",
      description: "Are collapsed while they have no cards",
      isOffByDefault: true
    }
  ]),
  uncategorizedCards: new FeatureGroup("Uncategorized cards", [
    {
      id: "uncategorized_card_progress",
      name: "Progress",
      description: "How many of the uncategorized cards are resolved"
    },
    {
      id: "uncategorized_subtasks",
      name: "Subtasks",
      description: "How many of them are subtasks, and a filter for those"
    },
    {
      id: "uncategorized_card_parent",
      name: "Parent",
      description: "On the card of a subtask, whose parent has no swimlane"
    }
  ]),
  tableOfContents: new FeatureGroup("Table of contents", [
    {
      id: "issue_table_of_contents",
      name: "Headings of an issue",
      description: "Beside its description, or in a menu where there is no room"
    }
  ]),
  browser: new FeatureGroup("Browser", [
    {
      id: "address_bar_search",
      name: "Address bar search",
      description: "Type yt and an issue or words in the address bar"
    },
    {
      id: "toolbar_connection_error",
      name: "Errors on the icon",
      description: "When the facts of a page or the token do not work"
    }
  ])
}

export type FeatureIdInGroup<Group> =
  Group extends FeatureGroup<infer Id> ? Id : never

export type FeatureId = FeatureIdInGroup<
  (typeof FEATURE_GROUPS)[keyof typeof FEATURE_GROUPS]
>

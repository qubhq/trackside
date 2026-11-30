import warningIcon from "@jetbrains/icons/warning-empty"
import Icon, { Color } from "@jetbrains/ring-ui-built/components/icon/icon"
import Link from "@jetbrains/ring-ui-built/components/link/link"
import Text from "@jetbrains/ring-ui-built/components/text/text"
import { Fragment, use } from "react"

import { FEATURE_GROUPS } from "~/utils/features/feature_groups"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import { FactHosts } from "./fact_hosts"
import { FeatureGroupFacts } from "./feature_group_facts"
import { IssueAddress } from "./issue_address"
import { SettingsContext } from "./settings_context"
import type { FactsByFeatureId, IssueFactProps } from "./types"
import {
  isUnresolvedInState,
  type UnresolvedIssue,
  useTimeInState
} from "./use_time_in_state"

type IssuePageFacts = FactsByFeatureId<typeof FEATURE_GROUPS.issuePage>

const SUBTASKS_TITLE = /^Parent for\s*\d+$/

const INFO_LINE_HOSTS = new FactHosts(
  ":has(> [data-test=reporter-info])",
  () => IssueAddress.issueId(location.href),
  "sentences"
)

const SUBTASKS_TITLE_HOSTS = new FactHosts(
  "[data-test=tab-titles] button",
  (anchor) =>
    SUBTASKS_TITLE.test(anchor.textContent.trim())
      ? IssueAddress.issueId(location.href)
      : null,
  "sentences"
)

const INFO_LINE_FACTS = {
  issue_time_in_state: TimeInStateSentence,
  issue_blocked: BlockedSentence
} satisfies Partial<IssuePageFacts>

const SUBTASKS_TITLE_FACTS: Omit<IssuePageFacts, keyof typeof INFO_LINE_FACTS> =
  { issue_subtask_progress: ResolvedSubtaskCount }

export function IssuePage() {
  return (
    <>
      <FeatureGroupFacts
        featureGroup={FEATURE_GROUPS.issuePage}
        factsByFeatureId={INFO_LINE_FACTS}
        factHosts={INFO_LINE_HOSTS}
      />
      <FeatureGroupFacts
        featureGroup={FEATURE_GROUPS.issuePage}
        factsByFeatureId={SUBTASKS_TITLE_FACTS}
        factHosts={SUBTASKS_TITLE_HOSTS}
      />
    </>
  )
}

function TimeInStateSentence({ issue }: IssueFactProps) {
  return isUnresolvedInState(issue) && <UnresolvedSentence issue={issue} />
}

function UnresolvedSentence({ issue }: { issue: UnresolvedIssue }) {
  const timeInState = useTimeInState(issue)

  return (
    timeInState && (
      <span className="sentence" title={timeInState.start}>
        <Text info>{timeInState.stateName} for</Text> {timeInState.longDuration}
      </span>
    )
  )
}

function BlockedSentence({ issue: { blockers } }: IssueFactProps) {
  const { baseURL } = use(SettingsContext)
  if (blockers.length === 0) return null

  const youtrack = new BaseURL(baseURL)

  return (
    <span className="sentence">
      <Icon className="sentence-icon" glyph={warningIcon} color={Color.RED} />
      <Text info>Blocked by</Text>{" "}
      {blockers.map(({ issueId, summary }, index) => (
        <Fragment key={issueId}>
          {index > 0 && ", "}
          <Link
            href={youtrack.issuePageURL(issueId).href}
            title={summary ?? undefined}>
            {issueId}
          </Link>
        </Fragment>
      ))}
    </span>
  )
}

function ResolvedSubtaskCount({ issue: { subtaskProgress } }: IssueFactProps) {
  return (
    subtaskProgress && (
      <Text info>{`(${subtaskProgress.resolvedCount} resolved)`}</Text>
    )
  )
}

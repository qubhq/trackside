import warningIcon from "@jetbrains/icons/warning-empty"
import Icon, { Color } from "@jetbrains/ring-ui-built/components/icon/icon"
import Link from "@jetbrains/ring-ui-built/components/link/link"
import Text from "@jetbrains/ring-ui-built/components/text/text"
import { Fragment } from "react"

import { FEATURE_GROUPS } from "~/utils/features/feature_groups"

import { PageHosts } from "../page_hosts"
import { useConnectedPage } from "../use_connected_page"
import { FeatureGroupFacts } from "./feature_group_facts"
import { IssueAddress } from "./issue_address"
import type { FactsByFeatureId, IssueFactProps } from "./types"
import {
  isUnresolvedInState,
  type UnresolvedIssue,
  useTimeInState
} from "./use_time_in_state"

type IssuePageFacts = FactsByFeatureId<typeof FEATURE_GROUPS.issuePage>

const SUBTASKS_TITLE = /^Parent for\s*\d+$/

const INFO_LINE_HOSTS = new PageHosts({
  elementName: "issue-facts",
  place: "issue",
  anchorSelector: ":has(> [data-test=reporter-info])",
  subjectOfAnchor: () => IssueAddress.issueId(location.href)
})

const SUBTASKS_TITLE_HOSTS = new PageHosts({
  elementName: "issue-facts",
  place: "issue",
  anchorSelector: "[data-test=tab-titles] button",
  subjectOfAnchor: (anchor) =>
    SUBTASKS_TITLE.test(anchor.textContent.trim())
      ? IssueAddress.issueId(location.href)
      : null
})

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
        hosts={INFO_LINE_HOSTS}
      />
      <FeatureGroupFacts
        featureGroup={FEATURE_GROUPS.issuePage}
        factsByFeatureId={SUBTASKS_TITLE_FACTS}
        hosts={SUBTASKS_TITLE_HOSTS}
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
  const { baseURL } = useConnectedPage()
  if (blockers.length === 0) return null

  return (
    <span className="sentence">
      <Icon className="sentence-icon" glyph={warningIcon} color={Color.RED} />
      <Text info>Blocked by</Text>{" "}
      {blockers.map(({ issueId, summary }, index) => (
        <Fragment key={issueId}>
          {index > 0 && ", "}
          <Link
            href={baseURL.issuePageURL(issueId).href}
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
      <Text info className="count">
        {`(${subtaskProgress.resolvedCount} resolved)`}
      </Text>
    )
  )
}

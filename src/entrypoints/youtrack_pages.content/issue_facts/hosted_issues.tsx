import { memo, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import useSWR from "swr"

import { ISSUE_REQUEST } from "~/utils/page_requests/issue_request"

import type { PageHosts } from "../page_hosts"
import { REQUEST_WHILE_MOUNTED } from "../request_while_mounted"
import { usePageYoutrack } from "../use_page_youtrack"
import type { FeatureFact } from "./types"

type HostedIssuesProps = {
  hosts: PageHosts
  facts: FeatureFact[]
}

export function HostedIssues({ hosts, facts }: HostedIssuesProps) {
  const issueHosts = useSyncExternalStore(hosts.subscribe, hosts.snapshot)

  return issueHosts.map(({ id, subject: issueId, shadowRoot }) =>
    createPortal(
      <HostedIssue issueId={issueId} facts={facts} />,
      shadowRoot,
      id
    )
  )
}

type HostedIssueProps = {
  issueId: string
  facts: FeatureFact[]
}

const HostedIssue = memo(function HostedIssue({
  issueId,
  facts
}: HostedIssueProps) {
  const issue = useIssue(issueId)

  return (
    issue &&
    facts.map(({ featureId, Fact }) => <Fact key={featureId} issue={issue} />)
  )
})

function useIssue(issueId: string) {
  const { baseURL, revision } = usePageYoutrack()
  const { data: issue } = useSWR(
    { issueId, revision },
    () => ISSUE_REQUEST.send(baseURL, { issueId }),
    REQUEST_WHILE_MOUNTED
  )

  return issue
}

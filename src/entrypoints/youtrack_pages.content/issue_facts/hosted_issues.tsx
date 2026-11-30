import { memo, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import useSWR from "swr"

import { ISSUE_REQUEST } from "~/utils/page_requests/issue_request"

import { REQUEST_WHILE_MOUNTED } from "../request_while_mounted"
import { useConnectedPage } from "../use_connected_page"
import type { FactHosts } from "./fact_hosts"
import type { FeatureFact } from "./types"

type HostedIssuesProps = {
  factHosts: FactHosts
  facts: FeatureFact[]
}

export function HostedIssues({ factHosts, facts }: HostedIssuesProps) {
  const hosts = useSyncExternalStore(factHosts.subscribe, factHosts.snapshot)

  return hosts.map(({ id, issueId, shadowRoot }) =>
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
  const { revision } = useConnectedPage()
  const { data: issue } = useSWR(
    { issueId, revision },
    () => ISSUE_REQUEST.send({ issueId }),
    REQUEST_WHILE_MOUNTED
  )

  return issue
}

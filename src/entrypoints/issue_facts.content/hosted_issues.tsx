import { memo, use, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import useSWR, { type SWRConfiguration } from "swr"

import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import type { FactHosts } from "./fact_hosts"
import { reportRequestError } from "./report_request_error"
import { SettingsContext } from "./settings_context"
import type { FeatureFact } from "./types"

export const REQUEST_INTERVAL_MS = 60_000

const REQUEST_WHILE_MOUNTED: SWRConfiguration = {
  refreshInterval: REQUEST_INTERVAL_MS,
  shouldRetryOnError: false,
  onError: reportRequestError
}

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
  const settings = use(SettingsContext)
  const { data: issue } = useSWR(
    { issueId, ...settings },
    requestIssue,
    REQUEST_WHILE_MOUNTED
  )

  return issue
}

type IssueRequest = Settings & { issueId: string }

function requestIssue({ issueId, baseURL, youtrackToken }: IssueRequest) {
  return new YoutrackClient(new BaseURL(baseURL), youtrackToken).issue(issueId)
}

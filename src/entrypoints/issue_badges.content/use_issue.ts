import { use } from "react"
import useSWR, { type SWRConfiguration } from "swr"

import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import { SettingsContext } from "./settings_context"

const REQUEST_ONCE_PER_MOUNT: SWRConfiguration = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
  onError: (error) => reportError(error)
}

export function useIssue(issueId: string) {
  const settings = use(SettingsContext)
  const { data: issue } = useSWR(
    settings && { issueId, ...settings },
    requestIssue,
    REQUEST_ONCE_PER_MOUNT
  )

  return issue
}

type IssueRequest = Settings & { issueId: string }

function requestIssue({ issueId, baseURL, youtrackToken }: IssueRequest) {
  return new YoutrackClient(new BaseURL(baseURL), youtrackToken).issue(issueId)
}

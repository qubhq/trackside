import { useEffect, useState } from "react"
import useSWR, { type SWRConfiguration } from "swr"

import { SettingsStore } from "~settings/settings_store"
import type { Settings } from "~settings/types"
import { YoutrackClient } from "~youtrack/youtrack_client"

type IssueRequest = Settings & { issueId: string }

const REQUEST_ONCE_PER_MOUNT: SWRConfiguration = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
  onError: (error) => reportError(error)
}

export function useIssue(issueId: string | undefined) {
  const [settings, setSettings] = useState<Settings>()
  useEffect(() => SettingsStore.watch(setSettings), [])

  const issueRequest =
    issueId && settings?.baseURL && settings.youtrackToken
      ? { issueId, ...settings }
      : null
  const { data: issue } = useSWR(
    issueRequest,
    requestIssue,
    REQUEST_ONCE_PER_MOUNT
  )

  return issue
}

function requestIssue({ issueId, baseURL, youtrackToken }: IssueRequest) {
  return new YoutrackClient(baseURL, youtrackToken).issue(issueId)
}

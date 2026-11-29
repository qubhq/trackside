import useSWR, { type SWRConfiguration } from "swr"

import { useStorage } from "@plasmohq/storage/hook"

import { BASE_URL_KEY, YOUTRACK_TOKEN_KEY } from "~youtrack/storage_keys"
import { YoutrackClient } from "~youtrack/youtrack_client"

type IssueRequest = {
  issueId: string
  baseURL: string
  youtrackToken: string
}

const REQUEST_ONCE_PER_MOUNT: SWRConfiguration = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
  onError: (error) => reportError(error)
}

export function useIssue(issueId: string | undefined) {
  const [baseURL] = useStorage<string>(BASE_URL_KEY)
  const [youtrackToken] = useStorage<string>(YOUTRACK_TOKEN_KEY)

  const issueRequest =
    issueId && baseURL && youtrackToken
      ? { issueId, baseURL, youtrackToken }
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

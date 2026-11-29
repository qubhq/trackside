import { IssueRequestError } from "~/youtrack/issue_request_error"
import type { Issue } from "~/youtrack/types"

type IssueResponse = {
  customFields: { name: string; value: { name: string } | null }[]
}

const ISSUE_FIELDS = "customFields(name,value(name))"

export class YoutrackClient {
  private readonly baseURL: string

  constructor(
    baseURL: string,
    private readonly youtrackToken: string
  ) {
    this.baseURL = baseURL.endsWith("/") ? baseURL.slice(0, -1) : baseURL
  }

  async issue(issueId: string): Promise<Issue> {
    const response = await fetch(
      `${this.baseURL}/youtrack/api/issues/${issueId}?$top=-1&$topLinks=0&fields=${ISSUE_FIELDS}`,
      {
        headers: {
          Authorization: `Bearer ${this.youtrackToken}`,
          "Content-Type": "application/json"
        }
      }
    )
    if (!response.ok) throw new IssueRequestError(issueId, response.status)

    const issueResponse: IssueResponse = await response.json()
    return {
      state: this.fieldValueName(issueResponse, "State"),
      priority: this.fieldValueName(issueResponse, "Priority")
    }
  }

  private fieldValueName({ customFields }: IssueResponse, fieldName: string) {
    return (
      customFields.find(({ name }) => name === fieldName)?.value?.name ?? null
    )
  }
}

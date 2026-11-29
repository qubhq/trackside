import { IssueRequestError } from "~/utils/youtrack_api/issue_request_error"
import type { FieldColor, FieldValue, Issue } from "~/utils/youtrack_api/types"

type FieldColorResponse = FieldColor & { id: string }

type FieldValueResponse = {
  name: string
  color?: FieldColorResponse
}

type IssueResponse = {
  customFields: {
    name: string
    value: FieldValueResponse | FieldValueResponse[] | string | number | null
  }[]
}

const ISSUE_FIELDS =
  "customFields(name,value(name,color(id,background,foreground)))"

// YouTrack gives a value without a color the color id "0", with the background #fff and the foreground #444.
const NO_COLOR_ID = "0"

export class YoutrackClient {
  private readonly baseURL: string

  constructor(
    baseURL: string,
    private readonly youtrackToken: string
  ) {
    this.baseURL = baseURL.endsWith("/") ? baseURL.slice(0, -1) : baseURL
  }

  async issue(issueId: string): Promise<Issue> {
    const url = new URL(
      `${this.baseURL}/youtrack/api/issues/${encodeURIComponent(issueId)}`
    )
    url.searchParams.set("fields", ISSUE_FIELDS)

    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${this.youtrackToken}`
      }
    })
    if (!response.ok) throw new IssueRequestError(issueId, response.status)

    const issueResponse: IssueResponse = await response.json()
    return {
      state: this.fieldValue(issueResponse, "State"),
      priority: this.fieldValue(issueResponse, "Priority")
    }
  }

  private fieldValue(
    { customFields }: IssueResponse,
    fieldName: string
  ): FieldValue | null {
    const value = customFields.find(({ name }) => name === fieldName)?.value
    if (!value || typeof value !== "object" || Array.isArray(value)) return null

    return { name: value.name, color: this.fieldColor(value.color) }
  }

  private fieldColor(color?: FieldColorResponse): FieldColor | null {
    if (!color || color.id === NO_COLOR_ID) return null

    const { background, foreground } = color
    return { background, foreground }
  }
}

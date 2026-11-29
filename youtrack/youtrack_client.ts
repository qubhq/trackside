import { IssueRequestError } from "~youtrack/issue_request_error"

type Issue = {
  state: string | null
  priority: string | null
}

type IssueResponse = {
  fields: { name: string; value: { name: string } | null }[]
}

const ISSUE_FIELDS =
  "fields($type,hasStateMachine,id,isUpdatable,name," +
  "projectCustomField($type,bundle(id),canBeEmpty,emptyFieldText," +
  "field(fieldType(isMultiValue,valueType),id,localizedName,name,ordinal)," +
  "id,isEstimation,isPublic,isSpentTime,ordinal,size),value($type,archived," +
  "avatarUrl,buildIntegration,buildLink,color(background,id),description," +
  "fullName,id,isResolved,localizedName,login,minutes,name,presentation,ringId,text))"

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

  private fieldValueName({ fields }: IssueResponse, fieldName: string) {
    return fields.find(({ name }) => name === fieldName)?.value?.name ?? null
  }
}

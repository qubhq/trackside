type FieldSelection = Map<string, FieldSelection>

type FakeIssue = {
  customFields: object[]
  resolved?: number | null
  subtasks?: { issues: object[] }
  links?: object[]
}

type FakeUser = { fullName: string; avatarUrl: string }

type ReceivedRequest = { issueId: string; authorization: string | null }

const ISSUE_PATH = "/youtrack/api/issues/:issueId"
const CURRENT_USER_PATH = "/youtrack/api/users/me"
const ISSUE_WITHOUT_LINKS = {
  resolved: null,
  subtasks: { issues: [] },
  links: []
}
const FIELD_TOKEN = /[^(),]+|[()]/g

export class FakeYoutrack {
  readonly receivedRequests: ReceivedRequest[] = []

  private readonly issuesById: Record<string, FakeIssue | undefined>
  private readonly usersByToken = new Map<string, FakeUser>()

  constructor(
    private readonly baseURL: string,
    issuesById: Record<string, FakeIssue>
  ) {
    this.issuesById = { ...issuesById }
  }

  changeIssue(issueId: string, issue: FakeIssue) {
    this.issuesById[issueId] = issue
  }

  deleteIssue(issueId: string) {
    this.issuesById[issueId] = undefined
  }

  addUser(youtrackToken: string, user: FakeUser) {
    this.usersByToken.set(youtrackToken, user)
  }

  deleteUser(youtrackToken: string) {
    this.usersByToken.delete(youtrackToken)
  }

  readonly fetch = async (input: URL, init: RequestInit) => {
    const authorization = new Headers(init.headers).get("Authorization")
    if (new URLPattern(CURRENT_USER_PATH, this.baseURL).test(input)) {
      return this.currentUserResponse(input, authorization)
    }

    const request = new URLPattern(ISSUE_PATH, this.baseURL).exec(input)
    if (!request) throw new Error(`Unexpected request to ${input}`)

    const issueId = decodeURIComponent(request.pathname.groups.issueId ?? "")
    this.receivedRequests.push({ issueId, authorization })

    const issue = this.issuesById[issueId]
    if (!issue) return new Response(null, { status: 404 })

    return this.responseInFields(input, { ...ISSUE_WITHOUT_LINKS, ...issue })
  }

  private currentUserResponse(input: URL, authorization: string | null) {
    const youtrackToken = authorization?.replace(/^Bearer /, "") ?? ""
    const user = this.usersByToken.get(youtrackToken)

    return user
      ? this.responseInFields(input, user)
      : new Response(null, { status: 401 })
  }

  private responseInFields(input: URL, body: object) {
    const selection = this.selectionInFields(
      input.searchParams.get("fields") ?? ""
    )
    return Response.json(this.selectedFields(body, selection))
  }

  private selectionInFields(fields: string) {
    const root: FieldSelection = new Map()
    const parents = [root]
    let latest = root

    for (const token of fields.match(FIELD_TOKEN) ?? []) {
      if (token === "(") parents.push(latest)
      else if (token === ")") parents.pop()
      else {
        latest = new Map()
        parents.at(-1)?.set(token, latest)
      }
    }

    return root
  }

  private selectedFields(value: unknown, selection: FieldSelection): unknown {
    if (Array.isArray(value)) {
      return value.map((item) => this.selectedFields(item, selection))
    }
    if (typeof value !== "object" || value === null) return value

    return Object.fromEntries(
      Object.entries(value).flatMap(([name, field]) => {
        const fieldSelection = selection.get(name)
        return fieldSelection
          ? [[name, this.selectedFields(field, fieldSelection)]]
          : []
      })
    )
  }
}

type FieldSelection = Map<string, FieldSelection>

type FakeIssue = {
  customFields: object[]
  resolved?: number | null
  subtasks?: { issues: object[] }
  links?: object[]
  created?: number
  updated?: number
  activities?: object[]
}

type FakeFoundIssue = { idReadable: string; summary: string | null }

type FakeUser = { fullName: string; avatarUrl: string }

type ReceivedRequest = { issueId: string; authorization: string | null }

const ISSUE_PATH = "/youtrack/api/issues/:issueId"
const ACTIVITIES_PATH = "/youtrack/api/issues/:issueId/activities"
const ISSUES_PATH = "/youtrack/api/issues"
const CURRENT_USER_PATH = "/youtrack/api/users/me"
const ISSUE_WITHOUT_LINKS = {
  created: 0,
  updated: 0,
  resolved: null,
  subtasks: { issues: [] },
  links: []
}
const FIELD_TOKEN = /[^(),]+|[()]/g

export class FakeYoutrack {
  readonly receivedRequests: ReceivedRequest[] = []
  readonly receivedQueries: string[] = []
  readonly receivedHistoryRequests: string[] = []

  private readonly issuesById: Record<string, FakeIssue | undefined>
  private readonly foundIssuesByQuery = new Map<string, FakeFoundIssue[]>()
  private readonly invalidQueries = new Set<string>()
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

  addSearch(query: string, foundIssues: FakeFoundIssue[]) {
    this.foundIssuesByQuery.set(query, foundIssues)
  }

  addInvalidQuery(query: string) {
    this.invalidQueries.add(query)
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

    const history = new URLPattern(ACTIVITIES_PATH, this.baseURL).exec(input)
    if (history) {
      return this.historyResponse(input, history.pathname.groups.issueId ?? "")
    }

    if (new URLPattern(ISSUES_PATH, this.baseURL).test(input)) {
      return this.searchResponse(input, authorization)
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
    const user = this.userInAuthorization(authorization)

    return user
      ? this.responseInFields(input, user)
      : new Response(null, { status: 401 })
  }

  private historyResponse(input: URL, issueId: string) {
    this.receivedHistoryRequests.push(issueId)

    const { searchParams } = input
    if (searchParams.get("categories") !== "CustomFieldCategory") {
      return new Response(null, { status: 400 })
    }

    const newestFirst = this.issuesById[issueId]?.activities ?? []
    const activities =
      searchParams.get("reverse") === "true"
        ? newestFirst
        : newestFirst.toReversed()
    const skippedCount = Number(searchParams.get("$skip"))
    const end = skippedCount + Number(searchParams.get("$top"))

    return this.responseInFields(input, activities.slice(skippedCount, end))
  }

  private searchResponse(input: URL, authorization: string | null) {
    const query = input.searchParams.get("query") ?? ""
    this.receivedQueries.push(query)

    if (!this.userInAuthorization(authorization)) {
      return new Response(null, { status: 401 })
    }
    if (this.invalidQueries.has(query)) {
      return new Response(null, { status: 400 })
    }

    const count = Number(input.searchParams.get("$top"))
    const foundIssues = this.foundIssuesByQuery.get(query) ?? []
    return this.responseInFields(input, foundIssues.slice(0, count))
  }

  private userInAuthorization(authorization: string | null) {
    return this.usersByToken.get(authorization?.replace(/^Bearer /, "") ?? "")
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

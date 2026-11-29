type FieldSelection = Map<string, FieldSelection>

type FakeIssue = {
  customFields: object[]
  resolved?: number | null
  subtasks?: { issues: object[] }
  links?: object[]
}

type ReceivedRequest = { issueId: string; authorization: string | null }

const ISSUE_PATH = "/youtrack/api/issues/:issueId"
const ISSUE_WITHOUT_LINKS = {
  resolved: null,
  subtasks: { issues: [] },
  links: []
}
const FIELD_TOKEN = /[^(),]+|[()]/g

export class FakeYoutrack {
  readonly receivedRequests: ReceivedRequest[] = []

  private readonly issuesById: Record<string, FakeIssue | undefined>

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

  readonly fetch = async (input: URL, init: RequestInit) => {
    const request = new URLPattern(ISSUE_PATH, this.baseURL).exec(input)
    if (!request) throw new Error(`Unexpected request to ${input}`)

    const issueId = decodeURIComponent(request.pathname.groups.issueId ?? "")
    const authorization = new Headers(init.headers).get("Authorization")
    this.receivedRequests.push({ issueId, authorization })

    const issue = this.issuesById[issueId]
    if (!issue) return new Response(null, { status: 404 })

    const selection = this.selectionInFields(
      input.searchParams.get("fields") ?? ""
    )
    return Response.json(
      this.selectedFields({ ...ISSUE_WITHOUT_LINKS, ...issue }, selection)
    )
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

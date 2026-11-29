type JSONValue = string | number | null | JSONValue[] | JSONObject
type JSONObject = { [name: string]: JSONValue }
type FieldSelection = Map<string, FieldSelection>

type ReceivedRequest = { issueId: string; authorization: string | null }

const ISSUE_PATH = /^\/youtrack\/api\/issues\/([^/]+)$/
const FIELD_TOKEN = /[^(),]+|[()]/g

export class FakeYoutrack {
  readonly receivedRequests: ReceivedRequest[] = []

  constructor(
    private readonly baseURL: string,
    private readonly customFieldsByIssueId: Record<string, JSONObject[]>
  ) {}

  readonly fetch = async (input: URL, init: RequestInit) => {
    const { origin, pathname, searchParams } = input
    const issueId = decodeURIComponent(pathname.match(ISSUE_PATH)?.[1] ?? "")
    if (origin !== this.baseURL || !issueId) {
      throw new Error(`Unexpected request to ${input}`)
    }

    const authorization = new Headers(init.headers).get("Authorization")
    this.receivedRequests.push({ issueId, authorization })

    const customFields = this.customFieldsByIssueId[issueId]
    if (!customFields) return new Response(null, { status: 404 })

    const selection = this.selectionInFields(searchParams.get("fields") ?? "")
    return Response.json(this.selectedFields({ customFields }, selection))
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

  private selectedFields(
    value: JSONValue,
    selection: FieldSelection
  ): JSONValue {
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

import * as z from "zod/mini"

import type { BaseURL } from "~/utils/youtrack_api/base_url"
import { IssueRequestError } from "~/utils/youtrack_api/issue_request_error"
import { IssueResponseError } from "~/utils/youtrack_api/issue_response_error"
import type {
  Blocker,
  FieldColor,
  FieldValue,
  Issue,
  SubtaskProgress
} from "~/utils/youtrack_api/types"

const ISSUE_FIELDS = [
  "customFields(name,value(name,color(id,background,foreground)))",
  "resolved",
  "subtasks(issues(resolved))",
  "links(direction,linkType(targetToSource),issues(idReadable,summary,resolved))"
].join()

// YouTrack gives a value without a color the color id "0", with the background #fff and the foreground #444.
const NO_COLOR_ID = "0"

const colorResponseSchema = z.object({
  id: z.string(),
  background: z.nullable(z.string()),
  foreground: z.nullable(z.string())
})

const namedValueResponseSchema = z.object({
  name: z.string(),
  color: z.nullish(colorResponseSchema)
})

const namelessValueResponseSchema = z.pipe(
  z.union([
    z.undefined(),
    z.null(),
    z.string(),
    z.number(),
    z.boolean(),
    z.array(z.unknown()),
    z.object({ name: z.optional(z.undefined()) })
  ]),
  z.transform(() => null)
)

const valueResponseSchema = z.union([
  namedValueResponseSchema,
  namelessValueResponseSchema
])

const resolvedResponseSchema = z.nullable(z.number())

const subtaskResponseSchema = z.object({ resolved: resolvedResponseSchema })

const linkedIssueResponseSchema = z.object({
  idReadable: z.string(),
  summary: z.nullable(z.string()),
  resolved: resolvedResponseSchema
})

const linkResponseSchema = z.object({
  direction: z.string(),
  linkType: z.nullable(z.object({ targetToSource: z.nullable(z.string()) })),
  issues: z.array(linkedIssueResponseSchema)
})

const issueResponseSchema = z.object({
  customFields: z.array(z.record(z.string(), z.unknown())),
  resolved: resolvedResponseSchema,
  subtasks: z.object({ issues: z.array(subtaskResponseSchema) }),
  links: z.array(linkResponseSchema)
})

type ColorResponse = z.infer<typeof colorResponseSchema>
type LinkResponse = z.infer<typeof linkResponseSchema>
type IssueResponse = z.infer<typeof issueResponseSchema>

export class YoutrackClient {
  constructor(
    private readonly baseURL: BaseURL,
    private readonly youtrackToken: string
  ) {}

  async issue(issueId: string): Promise<Issue> {
    const url = this.baseURL.issueURL(issueId)
    url.searchParams.set("fields", ISSUE_FIELDS)

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${this.youtrackToken}` }
    })
    if (!response.ok) throw new IssueRequestError(issueId, response.status)

    try {
      return this.issueInResponse(await response.json())
    } catch (error) {
      throw new IssueResponseError(issueId, error)
    }
  }

  private issueInResponse(body: unknown): Issue {
    const issueResponse = issueResponseSchema.parse(body)

    return {
      state: this.fieldValue(issueResponse, "State"),
      priority: this.fieldValue(issueResponse, "Priority"),
      subtaskProgress: this.subtaskProgress(issueResponse),
      blockers: this.blockers(issueResponse)
    }
  }

  private fieldValue(
    { customFields }: IssueResponse,
    fieldName: string
  ): FieldValue | null {
    const field = customFields.find(({ name }) => name === fieldName)
    const value = valueResponseSchema.parse(field?.value)
    if (!value) return null

    return { name: value.name, color: this.fieldColor(value.color) }
  }

  private fieldColor(
    color: ColorResponse | null | undefined
  ): FieldColor | null {
    if (!color || color.id === NO_COLOR_ID) return null

    const { background, foreground } = color
    return background && foreground ? { background, foreground } : null
  }

  private subtaskProgress({
    subtasks: { issues: subtasks }
  }: IssueResponse): SubtaskProgress | null {
    if (subtasks.length === 0) return null

    const resolvedSubtasks = subtasks.filter((subtask) =>
      this.isResolved(subtask)
    )
    return {
      resolvedCount: resolvedSubtasks.length,
      subtaskCount: subtasks.length
    }
  }

  private blockers(issueResponse: IssueResponse): Blocker[] {
    if (this.isResolved(issueResponse)) return []

    return issueResponse.links
      .filter((link) => this.isDependency(link))
      .flatMap(({ issues }) => issues)
      .filter((dependency) => !this.isResolved(dependency))
      .map(({ idReadable, summary }) => ({ issueId: idReadable, summary }))
  }

  private isDependency({ direction, linkType }: LinkResponse) {
    return direction === "INWARD" && linkType?.targetToSource === "depends on"
  }

  private isResolved({ resolved }: Pick<IssueResponse, "resolved">) {
    return resolved !== null
  }
}

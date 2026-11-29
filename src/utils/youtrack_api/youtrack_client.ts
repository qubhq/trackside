import * as z from "zod/mini"

import { IssueRequestError } from "~/utils/youtrack_api/issue_request_error"
import { IssueResponseError } from "~/utils/youtrack_api/issue_response_error"
import type { FieldColor, FieldValue, Issue } from "~/utils/youtrack_api/types"

const ISSUE_FIELDS =
  "customFields(name,value(name,color(id,background,foreground)))"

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

const issueResponseSchema = z.object({
  customFields: z.array(z.record(z.string(), z.unknown()))
})

type ColorResponse = z.infer<typeof colorResponseSchema>
type IssueResponse = z.infer<typeof issueResponseSchema>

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
      priority: this.fieldValue(issueResponse, "Priority")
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
}

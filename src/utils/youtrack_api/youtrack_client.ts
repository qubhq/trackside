import * as z from "zod/mini"

import type { BaseURL } from "~/utils/youtrack_api/base_url"
import { InvalidQueryError } from "~/utils/youtrack_api/invalid_query_error"
import { IssueRequestError } from "~/utils/youtrack_api/issue_request_error"
import { IssueResponseError } from "~/utils/youtrack_api/issue_response_error"
import { SearchRequestError } from "~/utils/youtrack_api/search_request_error"
import { SearchResponseError } from "~/utils/youtrack_api/search_response_error"
import { StateHistoryRequestError } from "~/utils/youtrack_api/state_history_request_error"
import { StateHistoryResponseError } from "~/utils/youtrack_api/state_history_response_error"
import { SubtasksRequestError } from "~/utils/youtrack_api/subtasks_request_error"
import { SubtasksResponseError } from "~/utils/youtrack_api/subtasks_response_error"
import { TokenRejectedError } from "~/utils/youtrack_api/token_rejected_error"
import type {
  Blocker,
  Board,
  FieldColor,
  FieldValue,
  FoundIssue,
  Issue,
  StateChange,
  Subtask,
  SubtaskProgress,
  UncategorizedCard,
  User
} from "~/utils/youtrack_api/types"
import { UncategorizedCardsRequestError } from "~/utils/youtrack_api/uncategorized_cards_request_error"
import { UncategorizedCardsResponseError } from "~/utils/youtrack_api/uncategorized_cards_response_error"
import { UserRequestError } from "~/utils/youtrack_api/user_request_error"
import { UserResponseError } from "~/utils/youtrack_api/user_response_error"
import { YoutrackNotFoundError } from "~/utils/youtrack_api/youtrack_not_found_error"
import { YoutrackUnreachableError } from "~/utils/youtrack_api/youtrack_unreachable_error"

const ISSUE_FIELDS = [
  "customFields(name,value(name,fullName,avatarUrl,color(id,background,foreground)))",
  "created",
  "updated",
  "resolved",
  "subtasks(issues(resolved))",
  "links(direction,linkType(targetToSource),issues(idReadable,summary,resolved))"
].join()

const FIELD_CHANGE_FIELDS = "timestamp,field(name),added(name)"
const HISTORY_PAGE_SIZE = 100

const SUBTASKS_FIELDS = "subtasks(issues(idReadable,summary,resolved))"

const UNCATEGORIZED_CARDS_FIELDS =
  "board(orphanRow(cells(issues(idReadable,resolved,parent(issues(idReadable,summary))))))"

const FOUND_ISSUE_FIELDS = "idReadable,summary"

const USER_FIELDS = "fullName,avatarUrl"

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

const userResponseSchema = z.object({
  fullName: z.string(),
  avatarUrl: z.string()
})

const simpleValueResponseSchema = z.union([
  z.undefined(),
  z.null(),
  z.string(),
  z.number(),
  z.boolean(),
  z.array(z.unknown())
])

const namelessValueResponseSchema = z.pipe(
  z.union([
    simpleValueResponseSchema,
    z.object({ name: z.optional(z.undefined()) })
  ]),
  z.transform(() => null)
)

const userlessValueResponseSchema = z.pipe(
  z.union([
    simpleValueResponseSchema,
    z.object({ fullName: z.optional(z.undefined()) })
  ]),
  z.transform(() => null)
)

const valueResponseSchema = z.union([
  namedValueResponseSchema,
  namelessValueResponseSchema
])

const userValueResponseSchema = z.union([
  userResponseSchema,
  userlessValueResponseSchema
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
  created: z.number(),
  updated: z.number(),
  resolved: resolvedResponseSchema,
  subtasks: z.object({ issues: z.array(subtaskResponseSchema) }),
  links: z.array(linkResponseSchema)
})

const fieldChangesResponseSchema = z.array(
  z.object({
    timestamp: z.number(),
    field: z.nullable(z.object({ name: z.string() })),
    added: z.unknown()
  })
)

const subtasksResponseSchema = z.object({
  subtasks: z.object({ issues: z.array(linkedIssueResponseSchema) })
})

const uncategorizedCardResponseSchema = z.object({
  idReadable: z.string(),
  resolved: resolvedResponseSchema,
  parent: z.object({
    issues: z.array(
      z.object({ idReadable: z.string(), summary: z.nullable(z.string()) })
    )
  })
})

const uncategorizedCardsResponseSchema = z.object({
  board: z.object({
    orphanRow: z.object({
      cells: z.array(
        z.object({ issues: z.array(uncategorizedCardResponseSchema) })
      )
    })
  })
})

const addedStatesResponseSchema = z.array(z.object({ name: z.string() }))

const foundIssuesResponseSchema = z.array(
  z.object({ idReadable: z.string(), summary: z.nullable(z.string()) })
)

type ColorResponse = z.infer<typeof colorResponseSchema>
type UserResponse = z.infer<typeof userResponseSchema>
type LinkResponse = z.infer<typeof linkResponseSchema>
type IssueResponse = z.infer<typeof issueResponseSchema>
type FieldChangesResponse = z.infer<typeof fieldChangesResponseSchema>
type UncategorizedCardResponse = z.infer<typeof uncategorizedCardResponseSchema>

export class YoutrackClient {
  constructor(
    private readonly baseURL: BaseURL,
    private readonly youtrackToken: string | null
  ) {}

  async issue(issueId: string): Promise<Issue> {
    const url = this.baseURL.issueURL(issueId)
    url.searchParams.set("fields", ISSUE_FIELDS)

    const response = await this.response(url)
    if (response.status === 401) throw new TokenRejectedError()
    if (!response.ok) throw new IssueRequestError(issueId, response.status)

    try {
      return this.issueInResponse(issueId, await response.json())
    } catch (error) {
      throw new IssueResponseError(issueId, error)
    }
  }

  async latestStateChange(
    issueId: string,
    skippedCount = 0
  ): Promise<StateChange | null> {
    const url = this.baseURL.issueActivitiesURL(issueId)
    url.searchParams.set("categories", "CustomFieldCategory")
    url.searchParams.set("reverse", "true")
    url.searchParams.set("fields", FIELD_CHANGE_FIELDS)
    url.searchParams.set("$skip", String(skippedCount))
    url.searchParams.set("$top", String(HISTORY_PAGE_SIZE))

    const response = await this.response(url)
    if (response.status === 401) throw new TokenRejectedError()
    if (!response.ok) {
      throw new StateHistoryRequestError(issueId, response.status)
    }

    const { stateChange, isLastPage } = await this.historyPage(
      issueId,
      response
    )
    return stateChange || isLastPage
      ? stateChange
      : this.latestStateChange(issueId, skippedCount + HISTORY_PAGE_SIZE)
  }

  async subtasks(issueId: string): Promise<Subtask[]> {
    const url = this.baseURL.issueURL(issueId)
    url.searchParams.set("fields", SUBTASKS_FIELDS)

    const response = await this.response(url)
    if (response.status === 401) throw new TokenRejectedError()
    if (!response.ok) throw new SubtasksRequestError(issueId, response.status)

    try {
      return this.subtasksInResponse(await response.json())
    } catch (error) {
      throw new SubtasksResponseError(issueId, error)
    }
  }

  async uncategorizedCards({
    boardId,
    sprintId,
    filter
  }: Board): Promise<UncategorizedCard[]> {
    const url = this.baseURL.sprintURL(boardId, sprintId)
    url.searchParams.set("issuesQuery", filter)
    url.searchParams.set("fields", UNCATEGORIZED_CARDS_FIELDS)

    const response = await this.response(url)
    if (response.status === 401) throw new TokenRejectedError()
    if (!response.ok) {
      throw new UncategorizedCardsRequestError(boardId, response.status)
    }

    try {
      return this.uncategorizedCardsInResponse(await response.json())
    } catch (error) {
      throw new UncategorizedCardsResponseError(boardId, error)
    }
  }

  async issuesForQuery(query: string, count: number): Promise<FoundIssue[]> {
    const url = this.baseURL.issuesURL
    url.searchParams.set("query", query)
    url.searchParams.set("fields", FOUND_ISSUE_FIELDS)
    url.searchParams.set("$top", String(count))

    const response = await this.response(url)
    if (response.status === 400) throw new InvalidQueryError(query)
    if (!response.ok) {
      throw (
        this.connectionError(response.status) ??
        new SearchRequestError(response.status)
      )
    }

    try {
      return this.foundIssuesInResponse(await response.json())
    } catch (error) {
      throw new SearchResponseError(error)
    }
  }

  async currentUser(): Promise<User> {
    const url = this.baseURL.currentUserURL
    url.searchParams.set("fields", USER_FIELDS)

    const response = await this.response(url)
    if (!response.ok) {
      throw (
        this.connectionError(response.status) ??
        new UserRequestError(response.status)
      )
    }

    try {
      return this.user(userResponseSchema.parse(await response.json()))
    } catch (error) {
      throw new UserResponseError(error)
    }
  }

  private response(url: URL) {
    const headers: HeadersInit = this.youtrackToken
      ? { Authorization: `Bearer ${this.youtrackToken}` }
      : {}

    return fetch(url, { headers }).catch((error: unknown) => {
      throw new YoutrackUnreachableError(this.baseURL.origin, error)
    })
  }

  private foundIssuesInResponse(body: unknown): FoundIssue[] {
    return foundIssuesResponseSchema
      .parse(body)
      .map(({ idReadable, summary }) => ({ issueId: idReadable, summary }))
  }

  private subtasksInResponse(body: unknown): Subtask[] {
    const { subtasks } = subtasksResponseSchema.parse(body)

    return subtasks.issues.map((subtask) => ({
      issueId: subtask.idReadable,
      summary: subtask.summary,
      isResolved: this.isResolved(subtask)
    }))
  }

  private uncategorizedCardsInResponse(body: unknown) {
    const { board } = uncategorizedCardsResponseSchema.parse(body)

    return board.orphanRow.cells
      .flatMap(({ issues }) => issues)
      .map((card) => this.uncategorizedCard(card))
  }

  private uncategorizedCard(
    card: UncategorizedCardResponse
  ): UncategorizedCard {
    const [parent] = card.parent.issues

    return {
      issueId: card.idReadable,
      isResolved: this.isResolved(card),
      parent: parent
        ? { issueId: parent.idReadable, summary: parent.summary }
        : null
    }
  }

  private async historyPage(issueId: string, response: Response) {
    try {
      const fieldChanges = fieldChangesResponseSchema.parse(
        await response.json()
      )

      return {
        stateChange: this.stateChange(fieldChanges),
        isLastPage: fieldChanges.length < HISTORY_PAGE_SIZE
      }
    } catch (error) {
      throw new StateHistoryResponseError(issueId, error)
    }
  }

  private stateChange(fieldChanges: FieldChangesResponse): StateChange | null {
    const stateChange = fieldChanges.find(
      ({ field }) => field?.name === "State"
    )
    if (!stateChange) return null

    const [state] = addedStatesResponseSchema.parse(stateChange.added)
    return { stateName: state?.name ?? null, changedAt: stateChange.timestamp }
  }

  private issueInResponse(issueId: string, body: unknown): Issue {
    const issueResponse = issueResponseSchema.parse(body)

    return {
      id: issueId,
      state: this.fieldValue(issueResponse, "State"),
      priority: this.fieldValue(issueResponse, "Priority"),
      subtaskProgress: this.subtaskProgress(issueResponse),
      blockers: this.blockers(issueResponse),
      assignee: this.assignee(issueResponse),
      isResolved: this.isResolved(issueResponse),
      createdAt: issueResponse.created,
      updatedAt: issueResponse.updated
    }
  }

  private fieldValue(
    issueResponse: IssueResponse,
    fieldName: string
  ): FieldValue | null {
    const value = valueResponseSchema.parse(
      this.customFieldValue(issueResponse, fieldName)
    )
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

  private assignee(issueResponse: IssueResponse): User | null {
    const value = userValueResponseSchema.parse(
      this.customFieldValue(issueResponse, "Assignee")
    )

    return value && this.user(value)
  }

  private user({ fullName, avatarUrl }: UserResponse): User {
    return { name: fullName, avatarURL: this.baseURL.avatarURL(avatarUrl).href }
  }

  private connectionError(status: number) {
    switch (status) {
      case 401:
      case 403:
        return new TokenRejectedError()
      // youtrack.cloud returns 404 for a subdomain that no YouTrack has.
      case 404:
        return new YoutrackNotFoundError(this.baseURL.origin)
      default:
        return null
    }
  }

  private customFieldValue({ customFields }: IssueResponse, fieldName: string) {
    return customFields.find(({ name }) => name === fieldName)?.value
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

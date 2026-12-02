import * as z from "zod/mini"

const issueResponseSchema = z.object({ idReadable: z.string() })

const linkedIssuesResponseSchema = z.object({
  links: z.array(z.object({ issues: z.array(issueResponseSchema) })),
  mentionedIn: z.array(z.object({ container: issueResponseSchema }))
})

const boardResponseSchema = z.object({
  currentSprint: z.object({ id: z.string() })
})

const sprintBoardResponseSchema = z.object({
  swimlanes: z.array(
    z.object({
      issue: z.object({
        ...issueResponseSchema.shape,
        resolved: z.nullable(z.number())
      }),
      cells: z.array(z.object({ issues: z.array(z.unknown()) })),
      collapsed: z.boolean()
    })
  )
})

const uncategorizedCardsResponseSchema = z.object({
  orphanRow: z.object({
    cells: z.array(
      z.object({
        issues: z.array(
          z.object({
            ...issueResponseSchema.shape,
            resolved: z.nullable(z.number()),
            parent: z.object({
              issues: z.array(
                z.object({ ...issueResponseSchema.shape, summary: z.string() })
              )
            })
          })
        )
      })
    )
  })
})

export class PublicYoutrack {
  static readonly origin = "https://youtrack.jetbrains.com"

  static async swimlanes(boardId: string) {
    const { swimlanes } = sprintBoardResponseSchema.parse(
      await this.boardOfCurrentSprint(
        boardId,
        "swimlanes(issue(idReadable,resolved),cells(issues(id)),collapsed)"
      )
    )

    return swimlanes.map(({ issue, cells, collapsed }) => ({
      issueId: issue.idReadable,
      isResolved: issue.resolved !== null,
      isEmpty: cells.every(({ issues }) => issues.length === 0),
      isCollapsedInYoutrack: collapsed
    }))
  }

  static async uncategorizedCards(boardId: string) {
    const { orphanRow } = uncategorizedCardsResponseSchema.parse(
      await this.boardOfCurrentSprint(
        boardId,
        "orphanRow(cells(issues(idReadable,resolved,parent(issues(idReadable,summary)))))"
      )
    )

    return orphanRow.cells
      .flatMap(({ issues }) => issues)
      .map(({ idReadable, resolved, parent: { issues: parents } }) => ({
        issueId: idReadable,
        isResolved: resolved !== null,
        parent: parents[0]
          ? `${parents[0].idReadable} ${parents[0].summary}`
          : null
      }))
  }

  static async linkedIssueIds(issueId: string) {
    const { links, mentionedIn } = linkedIssuesResponseSchema.parse(
      await this.resource(
        `issues/${issueId}`,
        "links(issues(idReadable)),mentionedIn(container(idReadable))"
      )
    )

    const issueIdsOfLinks = links.flatMap(({ issues }) =>
      issues.map(({ idReadable }) => idReadable)
    )
    const mentioningIssueIds = mentionedIn
      .map(({ container }) => container.idReadable)
      .filter((mentioningId) => !issueIdsOfLinks.includes(mentioningId))

    return [...issueIdsOfLinks, ...new Set(mentioningIssueIds)]
  }

  static resourceURL(path: string) {
    return new URL(`/api/${path}`, this.origin)
  }

  private static async boardOfCurrentSprint(boardId: string, fields: string) {
    const { currentSprint } = boardResponseSchema.parse(
      await this.resource(`agiles/${boardId}`, "currentSprint(id)")
    )

    return this.resource(
      `agiles/${boardId}/sprints/${currentSprint.id}/board`,
      fields
    )
  }

  private static async resource(path: string, fields: string) {
    const url = this.resourceURL(path)
    url.searchParams.set("fields", fields)

    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(
        `Request for ${url} failed with status ${response.status}`
      )
    }

    return response.json() as Promise<unknown>
  }
}

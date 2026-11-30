import * as z from "zod/mini"

const issueResponseSchema = z.object({ idReadable: z.string() })

const linksResponseSchema = z.object({
  links: z.array(z.object({ issues: z.array(issueResponseSchema) }))
})

const boardResponseSchema = z.object({
  currentSprint: z.object({ id: z.string() })
})

const sprintBoardResponseSchema = z.object({
  swimlanes: z.array(z.object({ issue: issueResponseSchema }))
})

export class PublicYoutrack {
  static readonly origin = "https://youtrack.jetbrains.com"

  static async issueIdsInSwimlanes(boardId: string) {
    const { currentSprint } = boardResponseSchema.parse(
      await this.resource(`agiles/${boardId}`, "currentSprint(id)")
    )
    const { swimlanes } = sprintBoardResponseSchema.parse(
      await this.resource(
        `agiles/${boardId}/sprints/${currentSprint.id}/board`,
        "swimlanes(issue(idReadable))"
      )
    )

    return swimlanes.map(({ issue }) => issue.idReadable)
  }

  static async linkedIssueIds(issueId: string) {
    const { links } = linksResponseSchema.parse(
      await this.resource(`issues/${issueId}`, "links(issues(idReadable))")
    )

    return links.flatMap(({ issues }) =>
      issues.map(({ idReadable }) => idReadable)
    )
  }

  static resourceURL(path: string) {
    return new URL(`/api/${path}`, this.origin)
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

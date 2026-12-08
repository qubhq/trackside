import { MatchPattern } from "wxt/utils/match-patterns"
import * as z from "zod/mini"

import { YOUTRACK_CLOUD_PATTERN } from "../src/utils/youtrack_api/youtrack_cloud_pattern.ts"

const PROJECT = { name: "Web shop", shortName: "SHOP" }

type StateRole = "open" | "progress" | "done"

type AssigneeRole = "owner" | "reviewer"

type DemoIssue = {
  key: string
  summary: string
  type: string
  priority: string
  state: StateRole
  assignee: AssigneeRole
  description?: string
  parent?: string
  dependsOn?: string
}

const DEMO_ISSUES: DemoIssue[] = [
  {
    key: "checkout",
    summary: "Checkout with saved cards",
    type: "Epic",
    priority: "Critical",
    state: "progress",
    assignee: "owner"
  },
  {
    key: "history",
    summary: "Order history on the phone",
    type: "Epic",
    priority: "Major",
    state: "open",
    assignee: "reviewer",
    dependsOn: "checkout",
    description:
      "Customers find their past orders in the app, see where each one is, and order the same things again.\n\n## Problem\n\nCustomers call support to ask where an order is, and order again item by item.\n\n## Goal\n\nEvery order of the last two years is one tap away, and one more tap orders it again.\n\n## Out of scope\n\nReturns and refunds stay on the website."
  },
  {
    key: "search",
    summary: "Faster product search",
    type: "Epic",
    priority: "Normal",
    state: "progress",
    assignee: "reviewer"
  },
  {
    key: "addresses",
    summary: "Address book",
    type: "Epic",
    priority: "Normal",
    state: "done",
    assignee: "owner"
  },
  {
    key: "show_cards",
    summary: "Show saved cards in the checkout",
    type: "Feature",
    priority: "Critical",
    state: "open",
    assignee: "owner",
    parent: "checkout",
    dependsOn: "provider"
  },
  {
    key: "remove_card",
    summary: "Remove a saved card",
    type: "Feature",
    priority: "Normal",
    state: "open",
    assignee: "owner",
    parent: "checkout"
  },
  {
    key: "provider",
    summary: "Store cards with the payment provider",
    type: "Feature",
    priority: "Critical",
    state: "progress",
    assignee: "reviewer",
    parent: "checkout"
  },
  {
    key: "expired",
    summary: "Expired cards cannot be picked",
    type: "Bug",
    priority: "Major",
    state: "progress",
    assignee: "reviewer",
    parent: "checkout"
  },
  {
    key: "consent",
    summary: "Consent text for saving a card",
    type: "Task",
    priority: "Normal",
    state: "done",
    assignee: "owner",
    parent: "checkout"
  },
  {
    key: "security_code",
    summary: "Security code prompt",
    type: "Feature",
    priority: "Major",
    state: "done",
    assignee: "owner",
    parent: "checkout"
  },
  {
    key: "brand_icons",
    summary: "Card brand icons",
    type: "Task",
    priority: "Normal",
    state: "done",
    assignee: "reviewer",
    parent: "checkout"
  },
  {
    key: "past_orders",
    summary: "Past orders",
    type: "Feature",
    priority: "Major",
    state: "open",
    assignee: "reviewer",
    parent: "history",
    dependsOn: "checkout"
  },
  {
    key: "reorder",
    summary: "Reorder with one tap",
    type: "Feature",
    priority: "Normal",
    state: "open",
    assignee: "owner",
    parent: "history"
  },
  {
    key: "invoice",
    summary: "Invoice as a PDF",
    type: "Feature",
    priority: "Major",
    state: "progress",
    assignee: "reviewer",
    parent: "history"
  },
  {
    key: "paging",
    summary: "Order list paging",
    type: "Task",
    priority: "Normal",
    state: "done",
    assignee: "reviewer",
    parent: "history"
  },
  {
    key: "search_index",
    summary: "Search index of product names",
    type: "Feature",
    priority: "Normal",
    state: "progress",
    assignee: "reviewer",
    parent: "search"
  },
  {
    key: "typos",
    summary: "Typos find the product",
    type: "Feature",
    priority: "Normal",
    state: "done",
    assignee: "reviewer",
    parent: "search"
  },
  {
    key: "as_you_type",
    summary: "Search as you type",
    type: "Feature",
    priority: "Major",
    state: "done",
    assignee: "owner",
    parent: "search"
  },
  {
    key: "profile",
    summary: "Addresses in the profile",
    type: "Feature",
    priority: "Normal",
    state: "done",
    assignee: "owner",
    parent: "addresses"
  },
  {
    key: "default_address",
    summary: "Default delivery address",
    type: "Feature",
    priority: "Normal",
    state: "done",
    assignee: "owner",
    parent: "addresses"
  },
  {
    key: "delivery",
    summary: "Delivery options",
    type: "Feature",
    priority: "Major",
    state: "progress",
    assignee: "reviewer"
  },
  {
    key: "delivery_date",
    summary: "Delivery date is off by one day",
    type: "Bug",
    priority: "Critical",
    state: "open",
    assignee: "owner",
    parent: "delivery"
  },
  {
    key: "delivery_window",
    summary: "Choose a delivery window",
    type: "Feature",
    priority: "Major",
    state: "progress",
    assignee: "reviewer",
    parent: "delivery"
  },
  {
    key: "payment_library",
    summary: "Update the payment library",
    type: "Task",
    priority: "Normal",
    state: "open",
    assignee: "owner"
  },
  {
    key: "banner",
    summary: "Banner covers the menu",
    type: "Bug",
    priority: "Normal",
    state: "done",
    assignee: "reviewer"
  },
  {
    key: "alt_texts",
    summary: "Alt texts of product photos",
    type: "Task",
    priority: "Normal",
    state: "done",
    assignee: "owner"
  }
]

const userSchema = z.object({ id: z.string(), login: z.string() })

const usersSchema = z.array(userSchema)

const teamSchema = z.array(z.object({ login: z.string() }))

const projectsSchema = z.array(
  z.object({ id: z.string(), shortName: z.string() })
)

const projectSchema = z.object({ id: z.string() })

const issueSchema = z.object({ idReadable: z.string() })

const projectFieldsSchema = z.array(
  z.object({
    field: z.object({ name: z.string() }),
    bundle: z.optional(
      z.nullable(
        z.object({
          values: z.optional(
            z.array(
              z.object({
                name: z.string(),
                isResolved: z.optional(z.boolean())
              })
            )
          ),
          aggregatedUsers: z.optional(z.array(z.object({ login: z.string() })))
        })
      )
    )
  })
)

type ProjectFields = z.infer<typeof projectFieldsSchema>

type Logins = Record<AssigneeRole, string>

class ReviewInstance {
  private readonly origin: string
  private readonly token: string

  constructor(address: string, token: string) {
    if (!new MatchPattern(YOUTRACK_CLOUD_PATTERN).includes(address)) {
      throw new Error(`${address} is not the address of a YouTrack Cloud`)
    }
    this.origin = new URL(address).origin
    this.token = token
  }

  async fill(reviewerLogin: string | undefined) {
    const owner = await this.get("/api/users/me", "id,login", userSchema)
    const projectId = await this.emptyProjectId(owner.id)
    if (reviewerLogin !== undefined)
      await this.addToTeam(projectId, reviewerLogin)
    const projectFields = await this.get(
      `/api/admin/projects/${projectId}/customFields`,
      "field(name),bundle(values(name,isResolved),aggregatedUsers(login))",
      projectFieldsSchema
    )
    const states = ReviewInstance.states(projectFields)
    const logins = {
      owner: owner.login,
      reviewer: reviewerLogin ?? owner.login
    }
    ReviewInstance.checkAssignees(projectFields, logins)
    const ids = new Map<string, string>()

    await ReviewInstance.inSequence(DEMO_ISSUES, async (issue) => {
      const { idReadable } = await this.post(
        "/api/issues",
        "idReadable",
        {
          project: { id: projectId },
          summary: issue.summary,
          description: issue.description
        },
        issueSchema
      )
      ids.set(issue.key, idReadable)
      await ReviewInstance.inSequence(
        ReviewInstance.fieldCommands(issue, projectFields, states, logins),
        (command) => this.command(idReadable, command)
      )
      console.log(`${idReadable} ${issue.summary}`)
    })
    await ReviewInstance.inSequence(
      DEMO_ISSUES,
      async ({ key, parent, dependsOn }) => {
        if (parent)
          await this.command(idOf(ids, key), `subtask of ${idOf(ids, parent)}`)
        if (dependsOn)
          await this.command(
            idOf(ids, key),
            `depends on ${idOf(ids, dependsOn)}`
          )
      }
    )
    return ids
  }

  private static inSequence<Item>(
    items: readonly Item[],
    step: (item: Item) => Promise<void>
  ) {
    return items.reduce<Promise<void>>(
      (previous, item) => previous.then(() => step(item)),
      Promise.resolve()
    )
  }

  private static fieldCommands(
    issue: DemoIssue,
    projectFields: ProjectFields,
    states: Record<StateRole, string>,
    logins: Logins
  ) {
    const commands = [`State ${states[issue.state]}`]
    if (ReviewInstance.hasValue(projectFields, "Type", issue.type))
      commands.push(`Type ${issue.type}`)
    if (ReviewInstance.hasValue(projectFields, "Priority", issue.priority))
      commands.push(`Priority ${issue.priority}`)
    if (projectFields.some(({ field }) => field.name === "Assignee"))
      commands.push(`Assignee ${logins[issue.assignee]}`)
    return commands
  }

  private static checkAssignees(projectFields: ProjectFields, logins: Logins) {
    const assignable = projectFields.find(
      ({ field }) => field.name === "Assignee"
    )?.bundle?.aggregatedUsers
    if (!assignable) return

    const unassignable = [...new Set(Object.values(logins))].filter(
      (login) => !assignable.some((user) => user.login === login)
    )
    if (unassignable.length > 0) {
      throw new Error(
        `${unassignable.join(" and ")} cannot be assigned issues of ${PROJECT.name}. Add them to its team, or run without REVIEWER_LOGIN. The logins that can: ${assignable.map(({ login }) => login).join(", ")}.`
      )
    }
  }

  private static states(
    projectFields: ProjectFields
  ): Record<StateRole, string> {
    const values = ReviewInstance.values(projectFields, "State")
    const unresolved = values
      .filter(({ isResolved }) => isResolved !== true)
      .map(({ name }) => name)
    const resolved = values
      .filter(({ isResolved }) => isResolved === true)
      .map(({ name }) => name)
    const open = unresolved.includes("Open") ? "Open" : unresolved[0]
    const progress = unresolved.includes("In Progress")
      ? "In Progress"
      : (unresolved[1] ?? open)
    const done = resolved.includes("Fixed") ? "Fixed" : resolved[0]
    if (open === undefined || progress === undefined || done === undefined) {
      throw new Error(
        "The project needs a State field with an unresolved and a resolved value"
      )
    }
    return { open, progress, done }
  }

  private static hasValue(
    projectFields: ProjectFields,
    fieldName: string,
    value: string
  ) {
    return ReviewInstance.values(projectFields, fieldName).some(
      ({ name }) => name === value
    )
  }

  private static values(projectFields: ProjectFields, fieldName: string) {
    return (
      projectFields.find(({ field }) => field.name === fieldName)?.bundle
        ?.values ?? []
    )
  }

  private async addToTeam(projectId: string, login: string) {
    const team = await this.get(
      `/api/admin/projects/${projectId}/team/users?$top=-1`,
      "login",
      teamSchema
    )
    if (team.some((member) => member.login === login)) return

    const users = await this.get("/api/users?$top=-1", "id,login", usersSchema)
    const user = users.find((candidate) => candidate.login === login)
    if (!user) {
      throw new Error(
        `No user of this YouTrack has the login ${login}. Create it in Administration > Users first.`
      )
    }
    await this.post(
      `/api/admin/projects/${projectId}/team/ownUsers`,
      "id,login",
      { id: user.id },
      userSchema
    )
    console.log(`${login} is in the team of ${PROJECT.name}`)
  }

  private async emptyProjectId(ownerId: string) {
    const projects = await this.get(
      "/api/admin/projects",
      "id,shortName",
      projectsSchema
    )
    const project = projects.find(
      ({ shortName }) => shortName === PROJECT.shortName
    )
    if (!project) {
      const created = await this.post(
        "/api/admin/projects",
        "id",
        { ...PROJECT, leader: { id: ownerId } },
        projectSchema
      )
      return created.id
    }

    const issues = await this.get(
      `/api/issues?query=${encodeURIComponent(`project: ${PROJECT.shortName}`)}&$top=1`,
      "idReadable",
      z.array(issueSchema)
    )
    if (issues.length > 0) {
      throw new Error(
        `${PROJECT.name} already has issues. Fill a project without issues.`
      )
    }
    return project.id
  }

  private async command(issueId: string, query: string) {
    await this.request("/api/commands", {
      method: "POST",
      body: JSON.stringify({ query, issues: [{ idReadable: issueId }] })
    })
  }

  private async get<Output>(
    path: string,
    fields: string,
    schema: z.ZodMiniType<Output>
  ) {
    return schema.parse(
      await this.request(ReviewInstance.withFields(path, fields))
    )
  }

  private async post<Output>(
    path: string,
    fields: string,
    body: object,
    schema: z.ZodMiniType<Output>
  ) {
    return schema.parse(
      await this.request(ReviewInstance.withFields(path, fields), {
        method: "POST",
        body: JSON.stringify(body)
      })
    )
  }

  private static withFields(path: string, fields: string) {
    return `${path}${path.includes("?") ? "&" : "?"}fields=${fields}`
  }

  private async request(
    path: string,
    init: RequestInit = {}
  ): Promise<unknown> {
    const response = await fetch(new URL(path, this.origin), {
      ...init,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json"
      }
    })
    const text = await response.text()
    if (!response.ok) {
      throw new Error(
        `${init.method ?? "GET"} ${path.split("?")[0]} was answered ${response.status}: ${text.slice(0, 300)}`
      )
    }
    return text === "" ? null : JSON.parse(text)
  }
}

function idOf(ids: Map<string, string>, key: string) {
  const id = ids.get(key)
  if (id === undefined) throw new Error(`No demo issue has the key ${key}`)
  return id
}

const [address] = process.argv.slice(2)
const token = process.env.YOUTRACK_TOKEN
if (address === undefined || token === undefined || token === "") {
  console.error(
    "Run: YOUTRACK_TOKEN=<token> node store/review_instance.ts https://<name>.youtrack.cloud"
  )
  process.exit(1)
}

try {
  const ids = await new ReviewInstance(address, token).fill(
    process.env.REVIEWER_LOGIN
  )
  console.log(`
Swimlanes: the issues of the type Epic.
The issue page to review: ${idOf(ids, "history")}, which depends on ${idOf(ids, "checkout")} and has subtasks.`)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}

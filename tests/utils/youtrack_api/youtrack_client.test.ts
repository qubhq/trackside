import { beforeEach, expect, test, vi } from "vitest"

import { BaseURL } from "~/utils/youtrack_api/base_url"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import { FakeYoutrack } from "../../support/fake_youtrack"

const BASE_URL = "https://first.youtrack.cloud"

const CREATED_AT = Date.UTC(2025, 0, 1)
const UPDATED_AT = Date.UTC(2025, 11, 1)
const RESOLVED_AT = Date.UTC(2026, 0, 1)

const DEPEND = { targetToSource: "depends on" }
const RELATES = { targetToSource: "relates to" }
const SUBTASK = { targetToSource: "subtask of" }

const FIRST_ISSUE = {
  idReadable: "FIRST-1",
  summary: "First summary",
  resolved: null
}
const SECOND_ISSUE = {
  idReadable: "SECOND-1",
  summary: "Second summary",
  resolved: null
}
const RESOLVED_ISSUE = {
  idReadable: "THIRD-1",
  summary: "Third summary",
  resolved: RESOLVED_AT
}
const ISSUE_WITHOUT_SUMMARY = {
  idReadable: "FOURTH-1",
  summary: null,
  resolved: null
}

const BOARD = { boardId: "153-1", sprintId: "current", filter: "" }

const USER = {
  fullName: "First User",
  avatarUrl: "https://hub.example.com/api/rest/avatar/1?s=48"
}

const ISSUES = {
  "COLOR-1": {
    customFields: [
      {
        name: "State",
        value: {
          name: "To Verify",
          color: { id: "13", background: "#FFAF0F", foreground: "#523402" }
        }
      },
      {
        name: "Priority",
        value: {
          name: "Show-stopper",
          color: { id: "20", background: "#DB3B4B", foreground: "#fff" }
        }
      }
    ]
  },
  "PLAIN-1": {
    customFields: [
      {
        name: "State",
        value: {
          name: "Duplicate",
          color: { id: "0", background: "#fff", foreground: "#444" }
        }
      },
      { name: "Priority", value: null }
    ]
  },
  "NULLS-1": {
    customFields: [
      {
        name: "State",
        value: {
          name: "Open",
          color: { id: "13", background: null, foreground: "#523402" }
        }
      },
      {
        name: "Priority",
        value: {
          name: "Major",
          color: { id: "20", background: "#DB3B4B", foreground: null }
        }
      }
    ]
  },
  "OTHER-1": {
    customFields: [{ name: "Type", value: { name: "Task" } }]
  },
  "SLASH/1?fields=id#": {
    customFields: [{ name: "State", value: { name: "Open" } }]
  },
  "PARENT-1": {
    customFields: [],
    subtasks: {
      issues: [
        { resolved: RESOLVED_AT },
        { resolved: null },
        { resolved: RESOLVED_AT }
      ]
    }
  },
  "UNRESOLVED-1": {
    customFields: [],
    subtasks: { issues: [{ resolved: null }] }
  },
  "BLOCKED-1": {
    customFields: [],
    links: [
      { direction: "BOTH", linkType: RELATES, issues: [FIRST_ISSUE] },
      { direction: "OUTWARD", linkType: DEPEND, issues: [FIRST_ISSUE] },
      {
        direction: "INWARD",
        linkType: DEPEND,
        issues: [SECOND_ISSUE, RESOLVED_ISSUE, ISSUE_WITHOUT_SUMMARY]
      },
      { direction: "INWARD", linkType: SUBTASK, issues: [FIRST_ISSUE] },
      { direction: "INWARD", linkType: null, issues: [FIRST_ISSUE] },
      {
        direction: "INWARD",
        linkType: { targetToSource: null },
        issues: [FIRST_ISSUE]
      }
    ]
  },
  "RESOLVED-1": {
    customFields: [],
    resolved: RESOLVED_AT,
    links: [{ direction: "INWARD", linkType: DEPEND, issues: [FIRST_ISSUE] }]
  },
  "ASSIGNED-1": {
    customFields: [
      {
        name: "Assignee",
        value: {
          name: "first-user",
          fullName: "First User",
          avatarUrl: "/hub/api/rest/avatar/1?s=48"
        }
      }
    ]
  },
  "ASSIGNED-2": {
    customFields: [
      {
        name: "Assignee",
        value: {
          name: "first-user",
          fullName: "First User",
          avatarUrl: "https://hub.example.com/api/rest/avatar/1?s=48"
        }
      }
    ]
  },
  "USER-1": {
    customFields: [{ name: "State", value: { name: "First assignee" } }]
  }
}

const ISSUE_RESPONSE = {
  customFields: [],
  created: CREATED_AT,
  updated: UPDATED_AT,
  resolved: null,
  subtasks: { issues: [] },
  links: []
}

const client = new YoutrackClient(new BaseURL(BASE_URL), "first-token")

beforeEach(() => {
  vi.stubGlobal("fetch", new FakeYoutrack(BASE_URL, ISSUES).fetch)
})

test("returns the state and the priority in the colors of the project", async () => {
  expect(await client.issue("COLOR-1")).toMatchObject({
    state: {
      name: "To Verify",
      color: { background: "#FFAF0F", foreground: "#523402" }
    },
    priority: {
      name: "Show-stopper",
      color: { background: "#DB3B4B", foreground: "#fff" }
    }
  })
})

test("returns a value that is without a color in the project", async () => {
  const { state } = await client.issue("PLAIN-1")

  expect(state).toEqual({ name: "Duplicate", color: null })
})

test("returns a value without a color when a part of its color is null", async () => {
  expect(await client.issue("NULLS-1")).toMatchObject({
    state: { name: "Open", color: null },
    priority: { name: "Major", color: null }
  })
})

test("returns no value for a field that is empty", async () => {
  const { priority } = await client.issue("PLAIN-1")

  expect(priority).toBeNull()
})

test("returns no values for an issue without a state and a priority", async () => {
  expect(await client.issue("OTHER-1")).toMatchObject({
    state: null,
    priority: null
  })
})

test("returns a value of a type that is always without a color", async () => {
  const { state } = await client.issue("USER-1")

  expect(state).toEqual({ name: "First assignee", color: null })
})

test("returns how many of the subtasks of an issue are resolved", async () => {
  const { subtaskProgress } = await client.issue("PARENT-1")

  expect(subtaskProgress).toEqual({ resolvedCount: 2, subtaskCount: 3 })
})

test("returns the subtask progress of an issue without a resolved subtask", async () => {
  const { subtaskProgress } = await client.issue("UNRESOLVED-1")

  expect(subtaskProgress).toEqual({ resolvedCount: 0, subtaskCount: 1 })
})

test("returns no subtask progress for an issue without subtasks", async () => {
  const { subtaskProgress } = await client.issue("COLOR-1")

  expect(subtaskProgress).toBeNull()
})

test("returns the unresolved issues that an issue depends on as its blockers", async () => {
  const { blockers } = await client.issue("BLOCKED-1")

  expect(blockers).toEqual([
    { issueId: "SECOND-1", summary: "Second summary" },
    { issueId: "FOURTH-1", summary: null }
  ])
})

test("returns no blockers for a resolved issue", async () => {
  const { blockers } = await client.issue("RESOLVED-1")

  expect(blockers).toEqual([])
})

test.each([
  [
    "relative",
    "ASSIGNED-1",
    "https://first.youtrack.cloud/hub/api/rest/avatar/1?s=48"
  ],
  ["absolute", "ASSIGNED-2", "https://hub.example.com/api/rest/avatar/1?s=48"]
])(
  "returns the user who is the assignee of an issue, with an avatar whose address is %s",
  async (_, issueId, avatarURL) => {
    const { assignee } = await client.issue(issueId)

    expect(assignee).toEqual({ name: "First User", avatarURL })
  }
)

test.each([
  ["is missing", {}],
  ["is null", { value: null }],
  ["is text", { value: "First User" }],
  ["is a number", { value: 5 }],
  ["is true", { value: true }],
  ["is a list", { value: [USER] }],
  ["is no user", { value: { name: "First team" } }]
])("returns no assignee when the assignee %s", async (_, assignee) => {
  const customFields = [{ name: "Assignee", ...assignee }]
  vi.stubGlobal("fetch", async () =>
    Response.json({ ...ISSUE_RESPONSE, customFields })
  )

  expect((await client.issue("COLOR-1")).assignee).toBeNull()
})

test("requests an issue whose id contains the separators of a URL", async () => {
  const { state } = await client.issue("SLASH/1?fields=id#")

  expect(state).toEqual({ name: "Open", color: null })
})

test.each([
  ["a page", "<!doctype html>"],
  ["no object", "null"],
  [
    "no custom fields",
    JSON.stringify({ ...ISSUE_RESPONSE, customFields: undefined })
  ],
  [
    "custom fields that are no objects",
    JSON.stringify({ ...ISSUE_RESPONSE, customFields: [1] })
  ],
  [
    "a state whose name is not text",
    JSON.stringify({
      ...ISSUE_RESPONSE,
      customFields: [{ name: "State", value: { name: 1 } }]
    })
  ],
  [
    "a priority with an incomplete color",
    JSON.stringify({
      ...ISSUE_RESPONSE,
      customFields: [
        { name: "Priority", value: { name: "Major", color: { id: "20" } } }
      ]
    })
  ],
  [
    "no list of subtasks",
    JSON.stringify({ ...ISSUE_RESPONSE, subtasks: undefined })
  ],
  [
    "a subtask that is neither resolved nor unresolved",
    JSON.stringify({ ...ISSUE_RESPONSE, subtasks: { issues: [{}] } })
  ],
  [
    "an assignee without an avatar",
    JSON.stringify({
      ...ISSUE_RESPONSE,
      customFields: [
        { name: "Assignee", value: { ...USER, avatarUrl: undefined } }
      ]
    })
  ],
  [
    "an assignee whose full name is not text",
    JSON.stringify({
      ...ISSUE_RESPONSE,
      customFields: [{ name: "Assignee", value: { ...USER, fullName: 1 } }]
    })
  ],
  ["no time of creation", JSON.stringify({ ...ISSUE_RESPONSE, created: null })],
  [
    "no time of the update",
    JSON.stringify({ ...ISSUE_RESPONSE, updated: null })
  ],
  ["no links", JSON.stringify({ ...ISSUE_RESPONSE, links: undefined })],
  [
    "an issue that is neither resolved nor unresolved",
    JSON.stringify({ ...ISSUE_RESPONSE, resolved: undefined })
  ],
  [
    "a linked issue without an id",
    JSON.stringify({
      ...ISSUE_RESPONSE,
      links: [
        {
          direction: "INWARD",
          linkType: DEPEND,
          issues: [{ ...FIRST_ISSUE, idReadable: undefined }]
        }
      ]
    })
  ]
])("rejects with the issue id when the response is %s", async (_, body) => {
  vi.stubGlobal("fetch", async () => new Response(body))

  await expect(client.issue("COLOR-1")).rejects.toMatchObject({
    name: "IssueResponseError",
    message: "The response for issue COLOR-1 could not be read",
    cause: expect.any(Error)
  })
})

test.each([
  ["has no name", { value: null }],
  ["has null as its name", { name: null, value: null }],
  ["has no value", { name: "Spent time" }],
  ["has a value of an unknown type", { name: "Spent time", value: { a: 1 } }]
])("returns the issue when another of its fields %s", async (_, field) => {
  const customFields = [field, { name: "State", value: { name: "Open" } }]
  vi.stubGlobal("fetch", async () =>
    Response.json({ ...ISSUE_RESPONSE, customFields })
  )

  expect(await client.issue("COLOR-1")).toMatchObject({
    state: { name: "Open", color: null },
    priority: null
  })
})

test.each([
  ["is missing", {}],
  ["is null", { value: null }],
  ["is text", { value: "Open" }],
  ["is a number", { value: 5 }],
  ["is true", { value: true }],
  ["is a list", { value: [{ name: "Open" }] }],
  ["is a period, without a name", { value: { minutes: 90 } }]
])("returns the priority when the state %s", async (_, state) => {
  const priority = { name: "Priority", value: { name: "Major", color: null } }
  const customFields = [{ name: "State", ...state }, priority]
  vi.stubGlobal("fetch", async () =>
    Response.json({ ...ISSUE_RESPONSE, customFields })
  )

  expect(await client.issue("COLOR-1")).toMatchObject({
    state: null,
    priority: { name: "Major", color: null }
  })
})

test("rejects with the issue id and the status of a failed request", async () => {
  await expect(client.issue("MISSING-1")).rejects.toThrow(
    "Request for issue MISSING-1 failed with status 404"
  )
})

test("rejects when the request for an issue fails because of the token", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 401 }))

  await expect(client.issue("COLOR-1")).rejects.toMatchObject({
    name: "TokenRejectedError"
  })
})

test("rejects with the issue id when the token has no access to an issue", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 403 }))

  await expect(client.issue("COLOR-1")).rejects.toMatchObject({
    name: "IssueRequestError"
  })
})

test("returns the user of the token", async () => {
  const youtrack = new FakeYoutrack(BASE_URL, {})
  youtrack.addUser("first-token", {
    fullName: "First user",
    avatarUrl: "/hub/api/rest/avatar/1"
  })
  vi.stubGlobal("fetch", youtrack.fetch)

  expect(await client.currentUser()).toEqual({
    name: "First user",
    avatarURL: "https://first.youtrack.cloud/hub/api/rest/avatar/1"
  })
})

test.each([
  [401, "TokenRejectedError", "YouTrack rejected the token"],
  [403, "TokenRejectedError", "YouTrack rejected the token"],
  [404, "YoutrackNotFoundError", `There is no YouTrack at ${BASE_URL}`],
  [
    500,
    "UserRequestError",
    "Request for the current user failed with status 500"
  ]
])(
  "rejects when the request for the user of the token fails with status %s",
  async (status, name, message) => {
    vi.stubGlobal("fetch", async () => new Response(null, { status }))

    await expect(client.currentUser()).rejects.toMatchObject({ name, message })
  }
)

test.each([
  ["no JSON", "<!doctype html>"],
  ["null", "null"],
  ["a user without a name", JSON.stringify({ avatarUrl: "/avatar" })],
  ["a user without an avatar", JSON.stringify({ fullName: "First user" })]
])(
  "rejects when the response for the user of the token is %s",
  async (_, body) => {
    vi.stubGlobal("fetch", async () => new Response(body))

    await expect(client.currentUser()).rejects.toMatchObject({
      name: "UserResponseError",
      message: "The response for the current user could not be read",
      cause: expect.any(Error)
    })
  }
)

test("rejects as unreachable, with the cause, when no response arrives for the user of the token", async () => {
  const networkError = new TypeError("Failed to fetch")
  vi.stubGlobal("fetch", async () => {
    throw networkError
  })

  await expect(client.currentUser()).rejects.toMatchObject({
    name: "YoutrackUnreachableError",
    cause: networkError
  })
})

test("returns the issues that a query finds, up to a count", async () => {
  const youtrack = new FakeYoutrack(BASE_URL, {})
  youtrack.addUser("first-token", USER)
  youtrack.addSearch("first words", [
    { idReadable: "FIRST-1", summary: "First summary" },
    { idReadable: "SECOND-1", summary: null },
    { idReadable: "THIRD-1", summary: "Third summary" }
  ])
  vi.stubGlobal("fetch", youtrack.fetch)

  expect(await client.issuesForQuery("first words", 2)).toEqual([
    { issueId: "FIRST-1", summary: "First summary" },
    { issueId: "SECOND-1", summary: null }
  ])
})

test.each([
  [400, "InvalidQueryError", 'YouTrack cannot read the query "words"'],
  [401, "TokenRejectedError", "YouTrack rejected the token"],
  [403, "TokenRejectedError", "YouTrack rejected the token"],
  [404, "YoutrackNotFoundError", `There is no YouTrack at ${BASE_URL}`],
  [500, "SearchRequestError", "Request for a search failed with status 500"]
])(
  "rejects when a search fails with status %s",
  async (status, name, message) => {
    vi.stubGlobal("fetch", async () => new Response(null, { status }))

    await expect(client.issuesForQuery("words", 2)).rejects.toMatchObject({
      name,
      message
    })
  }
)

test.each([
  ["a page", "<!doctype html>"],
  ["no list", "{}"],
  ["an issue without an id", '[{"summary":"First summary"}]'],
  ["an issue whose summary is not text", '[{"idReadable":"A-1","summary":1}]']
])("rejects when the response to a search is %s", async (_, body) => {
  vi.stubGlobal("fetch", async () => new Response(body))

  await expect(client.issuesForQuery("words", 2)).rejects.toMatchObject({
    name: "SearchResponseError",
    message: "The response to a search could not be read",
    cause: expect.any(Error)
  })
})

test.each([
  ["an unresolved issue", null, false],
  ["a resolved issue", RESOLVED_AT, true]
])("returns the id and the times of %s", async (_, resolved, isResolved) => {
  vi.stubGlobal("fetch", async () =>
    Response.json({ ...ISSUE_RESPONSE, resolved })
  )

  expect(await client.issue("FIRST-1")).toMatchObject({
    id: "FIRST-1",
    isResolved,
    createdAt: CREATED_AT,
    updatedAt: UPDATED_AT
  })
})

test("returns the latest change of the state of an issue", async () => {
  stubHistory([
    fieldChange("Assignee", [{ name: "First User" }], 4),
    fieldChange("Estimation", "PT1H", 3),
    fieldChange("State", [{ name: "In Progress" }], 2),
    fieldChange("State", [{ name: "Open" }], 1)
  ])

  expect(await client.latestStateChange("FIRST-1")).toEqual({
    stateName: "In Progress",
    changedAt: 2
  })
})

test("returns the latest change of the state behind a full page of other changes", async () => {
  const otherChanges = Array.from({ length: 100 }, () =>
    fieldChange("Sprints", [], 3)
  )
  const youtrack = stubHistory([
    ...otherChanges,
    fieldChange("State", [{ name: "Open" }], 1)
  ])

  expect(await client.latestStateChange("FIRST-1")).toEqual({
    stateName: "Open",
    changedAt: 1
  })
  expect(youtrack.receivedHistoryRequests).toHaveLength(2)
})

test.each([
  ["without changes", []],
  ["whose other fields changed", [fieldChange("Assignee", [], 1)]],
  [
    "with a change of no field",
    [{ timestamp: 1, field: null, added: "First text" }]
  ]
])("returns no change of the state of an issue %s", async (_, activities) => {
  stubHistory(activities)

  expect(await client.latestStateChange("FIRST-1")).toBeNull()
})

test("returns no name for a state that was cleared", async () => {
  stubHistory([fieldChange("State", [], 1)])

  expect(await client.latestStateChange("FIRST-1")).toEqual({
    stateName: null,
    changedAt: 1
  })
})

test.each([
  [401, "TokenRejectedError", "YouTrack rejected the token"],
  [
    403,
    "StateHistoryRequestError",
    "Request for the states of issue FIRST-1 failed with status 403"
  ],
  [
    404,
    "StateHistoryRequestError",
    "Request for the states of issue FIRST-1 failed with status 404"
  ]
])(
  "rejects when the request for the states of an issue fails with status %s",
  async (status, name, message) => {
    vi.stubGlobal("fetch", async () => new Response(null, { status }))

    await expect(client.latestStateChange("FIRST-1")).rejects.toMatchObject({
      name,
      message
    })
  }
)

test.each([
  ["a page", "<!doctype html>"],
  ["no list", "{}"],
  ["a change without a time", JSON.stringify([{ field: null, added: null }])],
  ["a state that is no list", JSON.stringify([fieldChange("State", "Open", 1)])]
])(
  "rejects when the response for the states of an issue is %s",
  async (_, body) => {
    vi.stubGlobal("fetch", async () => new Response(body))

    await expect(client.latestStateChange("FIRST-1")).rejects.toMatchObject({
      name: "StateHistoryResponseError",
      message: "The response for the states of issue FIRST-1 could not be read",
      cause: expect.any(Error)
    })
  }
)

test("returns the subtasks of an issue in the order of YouTrack", async () => {
  const youtrack = new FakeYoutrack(BASE_URL, {
    "PARENT-1": {
      customFields: [],
      subtasks: {
        issues: [SECOND_ISSUE, RESOLVED_ISSUE, ISSUE_WITHOUT_SUMMARY]
      }
    }
  })
  vi.stubGlobal("fetch", youtrack.fetch)

  expect(await client.subtasks("PARENT-1")).toEqual([
    { issueId: "SECOND-1", summary: "Second summary", isResolved: false },
    { issueId: "THIRD-1", summary: "Third summary", isResolved: true },
    { issueId: "FOURTH-1", summary: null, isResolved: false }
  ])
})

test.each([
  [401, "TokenRejectedError", "YouTrack rejected the token"],
  [
    404,
    "SubtasksRequestError",
    "Request for the subtasks of issue FIRST-1 failed with status 404"
  ]
])(
  "rejects when the request for the subtasks of an issue fails with status %s",
  async (status, name, message) => {
    vi.stubGlobal("fetch", async () => new Response(null, { status }))

    await expect(client.subtasks("FIRST-1")).rejects.toMatchObject({
      name,
      message
    })
  }
)

test.each([
  ["a page", "<!doctype html>"],
  ["no subtasks", "{}"],
  ["a subtask without an id", '{"subtasks":{"issues":[{"resolved":null}]}}']
])(
  "rejects when the response for the subtasks of an issue is %s",
  async (_, body) => {
    vi.stubGlobal("fetch", async () => new Response(body))

    await expect(client.subtasks("FIRST-1")).rejects.toMatchObject({
      name: "SubtasksResponseError",
      message:
        "The response for the subtasks of issue FIRST-1 could not be read",
      cause: expect.any(Error)
    })
  }
)

test("returns the uncategorized cards of a board, with their parents", async () => {
  const youtrack = new FakeYoutrack(BASE_URL, {})
  youtrack.changeUncategorizedCards(
    BOARD,
    [
      card("FIRST-1", { resolved: null }),
      card("SECOND-1", { resolved: RESOLVED_AT })
    ],
    [],
    [
      card("THIRD-1", {
        resolved: null,
        parents: [
          { idReadable: "PARENT-1", summary: "Parent summary" },
          { idReadable: "PARENT-2", summary: "Second parent summary" }
        ]
      }),
      card("FOURTH-1", {
        resolved: null,
        parents: [{ idReadable: "PARENT-3", summary: null }]
      })
    ]
  )
  vi.stubGlobal("fetch", youtrack.fetch)

  expect(await client.uncategorizedCards(BOARD)).toEqual([
    { issueId: "FIRST-1", isResolved: false, parent: null },
    { issueId: "SECOND-1", isResolved: true, parent: null },
    {
      issueId: "THIRD-1",
      isResolved: false,
      parent: { issueId: "PARENT-1", summary: "Parent summary" }
    },
    {
      issueId: "FOURTH-1",
      isResolved: false,
      parent: { issueId: "PARENT-3", summary: null }
    }
  ])
})

test("returns the uncategorized cards that the filter of a board leaves", async () => {
  const filter = "for: me & has: {Subtask of}"
  const youtrack = new FakeYoutrack(BASE_URL, {})
  youtrack.changeUncategorizedCards(BOARD, [card("FIRST-1")])
  youtrack.changeUncategorizedCards({ ...BOARD, filter }, [card("SECOND-1")])
  vi.stubGlobal("fetch", youtrack.fetch)

  expect(await client.uncategorizedCards({ ...BOARD, filter })).toMatchObject([
    { issueId: "SECOND-1" }
  ])
})

test.each([
  [401, "TokenRejectedError", "YouTrack rejected the token"],
  [
    400,
    "UncategorizedCardsRequestError",
    "Request for the uncategorized cards of board 153-1 failed with status 400"
  ],
  [
    404,
    "UncategorizedCardsRequestError",
    "Request for the uncategorized cards of board 153-1 failed with status 404"
  ]
])(
  "rejects when the request for uncategorized cards fails with status %s",
  async (status, name, message) => {
    vi.stubGlobal("fetch", async () => new Response(null, { status }))

    await expect(client.uncategorizedCards(BOARD)).rejects.toMatchObject({
      name,
      message
    })
  }
)

test.each([
  ["a page", "<!doctype html>"],
  ["no board", "{}"],
  [
    "a card without an id",
    boardBody({ resolved: null, parent: { issues: [] } })
  ],
  [
    "a card without a parent link",
    boardBody({ idReadable: "A-1", resolved: 1 })
  ],
  [
    "a card whose parent has no id",
    boardBody({
      idReadable: "A-1",
      resolved: null,
      parent: { issues: [{ summary: "First summary" }] }
    })
  ]
])(
  "rejects when the response for uncategorized cards is %s",
  async (_, body) => {
    vi.stubGlobal("fetch", async () => new Response(body))

    await expect(client.uncategorizedCards(BOARD)).rejects.toMatchObject({
      name: "UncategorizedCardsResponseError",
      message:
        "The response for the uncategorized cards of board 153-1 could not be read",
      cause: expect.any(Error)
    })
  }
)

type CardFields = {
  resolved?: number | null
  parents?: { idReadable: string; summary: string | null }[]
}

function card(
  idReadable: string,
  { resolved = null, parents = [] }: CardFields = {}
) {
  return { idReadable, resolved, parent: { issues: parents } }
}

function boardBody(uncategorizedCard: object) {
  return JSON.stringify({
    board: { orphanRow: { cells: [{ issues: [uncategorizedCard] }] } }
  })
}

function fieldChange(name: string, added: unknown, timestamp: number) {
  return { timestamp, field: { name }, added }
}

function stubHistory(activities: object[]) {
  const youtrack = new FakeYoutrack(BASE_URL, {
    "FIRST-1": { customFields: [], activities }
  })
  vi.stubGlobal("fetch", youtrack.fetch)
  return youtrack
}

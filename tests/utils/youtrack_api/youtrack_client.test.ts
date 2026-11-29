import { beforeEach, expect, test, vi } from "vitest"

import { BaseURL } from "~/utils/youtrack_api/base_url"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import { FakeYoutrack } from "../../support/fake_youtrack"

const BASE_URL = "https://first.youtrack.cloud"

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
    customFields: [{ name: "Assignee", value: { name: "First assignee" } }]
  },
  "SLASH/1?fields=id#": {
    customFields: [{ name: "State", value: { name: "Open" } }]
  },
  "USER-1": {
    customFields: [{ name: "State", value: { name: "First assignee" } }]
  }
}

const client = new YoutrackClient(new BaseURL(BASE_URL), "first-token")

beforeEach(() => {
  vi.stubGlobal("fetch", new FakeYoutrack(BASE_URL, ISSUES).fetch)
})

test("returns the state and the priority in the colors of the project", async () => {
  expect(await client.issue("COLOR-1")).toEqual({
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
  expect(await client.issue("NULLS-1")).toEqual({
    state: { name: "Open", color: null },
    priority: { name: "Major", color: null }
  })
})

test("returns no value for a field that is empty", async () => {
  const { priority } = await client.issue("PLAIN-1")

  expect(priority).toBeNull()
})

test("returns no values for an issue without a state and a priority", async () => {
  expect(await client.issue("OTHER-1")).toEqual({ state: null, priority: null })
})

test("returns a value of a type that is always without a color", async () => {
  const { state } = await client.issue("USER-1")

  expect(state).toEqual({ name: "First assignee", color: null })
})

test("requests an issue whose id contains the separators of a URL", async () => {
  const { state } = await client.issue("SLASH/1?fields=id#")

  expect(state).toEqual({ name: "Open", color: null })
})

test.each([
  ["a page", "<!doctype html>"],
  ["no object", "null"],
  ["no custom fields", "{}"],
  ["custom fields that are no objects", '{"customFields":[1]}'],
  [
    "a state whose name is not text",
    '{"customFields":[{"name":"State","value":{"name":1}}]}'
  ],
  [
    "a priority with an incomplete color",
    '{"customFields":[{"name":"Priority","value":{"name":"Major","color":{"id":"20"}}}]}'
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
  vi.stubGlobal("fetch", async () => Response.json({ customFields }))

  expect(await client.issue("COLOR-1")).toEqual({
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
  vi.stubGlobal("fetch", async () => Response.json({ customFields }))

  expect(await client.issue("COLOR-1")).toEqual({
    state: null,
    priority: { name: "Major", color: null }
  })
})

test("rejects with the issue id and the status of a failed request", async () => {
  await expect(client.issue("MISSING-1")).rejects.toThrow(
    "Request for issue MISSING-1 failed with status 404"
  )
})

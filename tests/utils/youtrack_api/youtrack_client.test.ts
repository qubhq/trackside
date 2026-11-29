import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import { FakeYoutrack } from "../../support/fake_youtrack"

const BASE_URL = "https://first.youtrack.cloud"

const CUSTOM_FIELDS = {
  "COLOR-1": [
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
  ],
  "PLAIN-1": [
    {
      name: "State",
      value: {
        name: "Duplicate",
        color: { id: "0", background: "#fff", foreground: "#444" }
      }
    },
    { name: "Priority", value: null }
  ],
  "NULLS-1": [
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
  ],
  "OTHER-1": [{ name: "Assignee", value: { name: "First assignee" } }],
  "TYPES-1": [
    { name: "State", value: [{ name: "Open" }] },
    { name: "Priority", value: 5 }
  ],
  "TEXT-1": [{ name: "State", value: "Open" }],
  "PERIOD-1": [
    { name: "Spent time", value: { minutes: 90 } },
    { name: "Resolved", value: true },
    { name: "State", value: { name: "Open" } }
  ],
  "SLASH/1?fields=id#": [{ name: "State", value: { name: "Open" } }],
  "USER-1": [{ name: "State", value: { name: "First assignee" } }]
}

const client = new YoutrackClient(`${BASE_URL}/`, "first-token")

beforeEach(() => {
  vi.stubGlobal("fetch", new FakeYoutrack(BASE_URL, CUSTOM_FIELDS).fetch)
})

afterEach(() => {
  vi.unstubAllGlobals()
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

test("returns no value for a field that holds text", async () => {
  expect(await client.issue("TEXT-1")).toEqual({ state: null, priority: null })
})

test("returns no values for fields that hold a list or a number", async () => {
  expect(await client.issue("TYPES-1")).toEqual({ state: null, priority: null })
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
  ["a custom field without a name", '{"customFields":[{"value":null}]}'],
  [
    "a state without a name",
    '{"customFields":[{"name":"State","value":{"id":"1"}}]}'
  ],
  [
    "a priority with an incomplete color",
    '{"customFields":[{"name":"Priority","value":{"name":"Major","color":{"id":"20"}}}]}'
  ]
])("rejects with the issue id when the response is %s", async (_, body) => {
  vi.stubGlobal("fetch", async () => new Response(body))

  const error = await client.issue("COLOR-1").catch((reason: unknown) => reason)

  expect(error).toMatchObject({
    name: "IssueResponseError",
    message: "The response for issue COLOR-1 could not be read",
    cause: expect.any(Error)
  })
})

test("returns the issue when another of its fields has a value of an unknown type", async () => {
  expect(await client.issue("PERIOD-1")).toMatchObject({
    state: { name: "Open" },
    priority: null
  })
})

test("rejects with the issue id and the status of a failed request", async () => {
  await expect(client.issue("MISSING-1")).rejects.toThrow(
    "Request for issue MISSING-1 failed with status 404"
  )
})

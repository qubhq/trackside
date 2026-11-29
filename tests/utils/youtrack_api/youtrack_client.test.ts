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
  "OTHER-1": [{ name: "Assignee", value: { name: "First assignee" } }],
  "TYPES-1": [
    { name: "State", value: [{ name: "Open" }] },
    { name: "Priority", value: 5 }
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

test("returns no value for a field that is empty", async () => {
  const { priority } = await client.issue("PLAIN-1")

  expect(priority).toBeNull()
})

test("returns no values for an issue without a state and a priority", async () => {
  expect(await client.issue("OTHER-1")).toEqual({ state: null, priority: null })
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

test("rejects with the issue id and the status of a failed request", async () => {
  await expect(client.issue("MISSING-1")).rejects.toThrow(
    "Request for issue MISSING-1 failed with status 404"
  )
})

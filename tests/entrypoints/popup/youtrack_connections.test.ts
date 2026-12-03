import { expect, test, vi } from "vitest"

import { YoutrackConnections } from "~/entrypoints/popup/youtrack_connections"

const FIRST = {
  origin: "https://first.youtrack.cloud",
  youtrackToken: "first-token"
}
const SECOND = {
  origin: "https://second.youtrack.cloud",
  youtrackToken: "second-token"
}

test.each([
  [401, { status: "rejected" }],
  [403, { status: "rejected" }],
  [404, { status: "not_found" }]
])("takes a response with status %s for %j", async (status, connection) => {
  vi.stubGlobal("fetch", async () => new Response(null, { status }))

  expect(await YoutrackConnections.request([FIRST])).toEqual(
    new Map([[FIRST.origin, connection]])
  )
})

test.each([
  [
    "a response with status 500",
    () => Promise.resolve(new Response(null, { status: 500 }))
  ],
  ["no response", () => Promise.reject(new TypeError("Failed to fetch"))]
])("takes %s for a failed check, and reports it", async (_, respond) => {
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  vi.stubGlobal("fetch", respond)

  expect(await YoutrackConnections.request([FIRST])).toEqual(
    new Map([[FIRST.origin, { status: "failed" }]])
  )
  expect(reportError).toHaveBeenCalledOnce()
})

test("checks every YouTrack on its own", async () => {
  vi.spyOn(globalThis, "reportError").mockReturnValue()
  vi.stubGlobal("fetch", async (input: URL) =>
    input.origin === FIRST.origin
      ? Response.json({ fullName: "First user", avatarUrl: "/avatar/1" })
      : Promise.reject(new TypeError("Failed to fetch"))
  )

  expect(await YoutrackConnections.request([FIRST, SECOND])).toEqual(
    new Map([
      [
        FIRST.origin,
        {
          status: "connected",
          user: {
            name: "First user",
            avatarURL: "https://first.youtrack.cloud/avatar/1"
          }
        }
      ],
      [SECOND.origin, { status: "failed" }]
    ])
  )
})

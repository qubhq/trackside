import { createRoot, type Root } from "react-dom/client"
import { mutate, unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { page } from "vitest/browser"

import { Connection } from "~/entrypoints/popup/connection"
import type { Settings } from "~/utils/settings/types"

import { FakeYoutrack } from "../../support/fake_youtrack"

const SETTINGS = {
  baseURL: "https://first.youtrack.cloud",
  youtrackToken: "first-token"
}

const USER = { fullName: "First user", avatarUrl: "/hub/api/avatar" }

let root: Root

beforeEach(() => {
  const container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  root.unmount()
  document.body.replaceChildren()
  unload({ revalidate: false })
})

test("shows the user of the token", async () => {
  const youtrack = new FakeYoutrack(SETTINGS.baseURL, {})
  youtrack.addUser(SETTINGS.youtrackToken, USER)
  vi.stubGlobal("fetch", youtrack.fetch)

  showConnection(SETTINGS)

  await expect.element(page.getByText("Connected as First user.")).toBeVisible()
})

test("shows that the user is requested", async () => {
  const { promise: response, resolve: respond } =
    Promise.withResolvers<Response>()
  vi.stubGlobal("fetch", () => response)

  showConnection(SETTINGS)

  await expect.element(page.getByText("Connecting to YouTrack…")).toBeVisible()
  respond(Response.json(USER))
  await expect.element(page.getByText("Connected as First user.")).toBeVisible()
})

test.each([
  [401, "YouTrack rejected this token"],
  [403, "YouTrack rejected this token"],
  [404, "There is no YouTrack at this address"],
  [500, "The connection could not be checked"]
])(
  "explains a response with status %s, and reports it",
  async (status, title) => {
    vi.stubGlobal("fetch", async () => new Response(null, { status }))
    const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()

    showConnection(SETTINGS)

    await expect.element(page.getByText(title)).toBeVisible()
    expect(reportError).toHaveBeenCalledOnce()
  }
)

test("explains a request without a response", async () => {
  const networkError = new TypeError("Failed to fetch")
  vi.stubGlobal("fetch", async () => {
    throw networkError
  })
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()

  showConnection(SETTINGS)

  await expect
    .element(page.getByText("The connection could not be checked"))
    .toBeVisible()
  expect(reportError).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ cause: networkError })
  )
})

test("explains that a token was rejected after it was accepted", async () => {
  vi.spyOn(globalThis, "reportError").mockReturnValue()
  const youtrack = new FakeYoutrack(SETTINGS.baseURL, {})
  youtrack.addUser(SETTINGS.youtrackToken, USER)
  vi.stubGlobal("fetch", youtrack.fetch)
  showConnection(SETTINGS)
  await expect.element(page.getByText("Connected as First user.")).toBeVisible()
  youtrack.deleteUser(SETTINGS.youtrackToken)

  await mutate(SETTINGS)

  await expect
    .element(page.getByText("YouTrack rejected this token"))
    .toBeVisible()
  await expect
    .element(page.getByText("Connected as First user."))
    .not.toBeInTheDocument()
})

test("shows the user while the user is requested again", async () => {
  vi.stubGlobal("fetch", async () => Response.json(USER))
  showConnection(SETTINGS)
  await expect.element(page.getByText("Connected as First user.")).toBeVisible()
  const { promise: response, resolve: respond } =
    Promise.withResolvers<Response>()
  vi.stubGlobal("fetch", () => response)

  const requested = mutate(SETTINGS)

  await expect.element(page.getByText("Connected as First user.")).toBeVisible()
  await expect
    .element(page.getByText("Connecting to YouTrack…"))
    .not.toBeInTheDocument()
  respond(Response.json(USER))
  await requested
})

test.each([
  ["an address", { ...SETTINGS, baseURL: "" }],
  [
    "an address of youtrack.cloud",
    { ...SETTINGS, baseURL: "https://first.example.com" }
  ],
  ["a token", { ...SETTINGS, youtrackToken: "" }]
])("requests no user without %s", async (_missing, settings) => {
  const fetch = vi.fn()
  vi.stubGlobal("fetch", fetch)

  showConnection(settings)

  await expect
    .element(
      page.getByText(
        "Badges use your login in YouTrack. Enter an address and a token to search from the address bar."
      )
    )
    .toBeVisible()
  expect(fetch).not.toHaveBeenCalled()
})

function showConnection(settings: Settings) {
  root.render(<Connection settings={settings} />)
}

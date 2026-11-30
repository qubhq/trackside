import { expect, test, vi } from "vitest"

import { BaseURL } from "~/utils/youtrack_api/base_url"

test.each([
  "https://first.youtrack.cloud",
  "https://first.youtrack.cloud/",
  "HTTPS://First.YouTrack.cloud",
  " https://first.youtrack.cloud ",
  "https://first.youtrack.cloud/youtrack",
  "https://first.youtrack.cloud/youtrack/agiles/1-2/current?query=a#tab",
  "https://first-user:first-password@first.youtrack.cloud"
])("builds the addresses of the YouTrack at %s", (text) => {
  const baseURL = new BaseURL(text)

  expect(baseURL.issueURL("PROJ-1").href).toBe(
    "https://first.youtrack.cloud/youtrack/api/issues/PROJ-1"
  )
  expect(baseURL.currentUserURL.href).toBe(
    "https://first.youtrack.cloud/youtrack/api/users/me"
  )
  expect(baseURL.accountSecurityURL.href).toBe(
    "https://first.youtrack.cloud/youtrack/users/me?tab=account-security"
  )
})

test("builds addresses with the port of the base URL", () => {
  const baseURL = new BaseURL("https://first.youtrack.cloud:8443")

  expect(baseURL.issueURL("PROJ-1").origin).toBe(
    "https://first.youtrack.cloud:8443"
  )
  expect(baseURL.accountSecurityURL.origin).toBe(
    "https://first.youtrack.cloud:8443"
  )
})

test.each([
  [
    "/hub/api/rest/avatar/1",
    "https://first.youtrack.cloud/hub/api/rest/avatar/1"
  ],
  ["https://hub.example.com/avatar/1", "https://hub.example.com/avatar/1"]
])("builds the address of an avatar at %s", (avatarAddress, avatarURL) => {
  const baseURL = new BaseURL("https://first.youtrack.cloud")

  expect(baseURL.avatarURL(avatarAddress).href).toBe(avatarURL)
})

test.each([
  ["PROJ-1", "https://first.youtrack.cloud/issue/PROJ-1"],
  ["../PROJ-1?a#b", "https://first.youtrack.cloud/issue/..%2FPROJ-1%3Fa%23b"]
])("builds the address of the page of the issue %s", (issueId, address) => {
  const baseURL = new BaseURL("https://first.youtrack.cloud")

  expect(baseURL.issuePageURL(issueId).href).toBe(address)
})

test.each([
  ["153-1", "current", "/youtrack/api/agiles/153-1/sprints/current"],
  ["../1?a#", "155/2", "/youtrack/api/agiles/..%2F1%3Fa%23/sprints/155%2F2"]
])(
  "builds the address of the board %s in the sprint %s",
  (boardId, sprintId, path) => {
    const baseURL = new BaseURL("https://first.youtrack.cloud")

    expect(baseURL.sprintURL(boardId, sprintId).href).toBe(
      `https://first.youtrack.cloud${path}`
    )
  }
)

test.each([
  ["first words", "https://first.youtrack.cloud/issues?q=first+words"],
  [
    "state: Open & #a",
    "https://first.youtrack.cloud/issues?q=state%3A+Open+%26+%23a"
  ]
])("builds the address of the page that searches for %s", (query, address) => {
  const baseURL = new BaseURL("https://first.youtrack.cloud")

  expect(baseURL.searchPageURL(query).href).toBe(address)
})

test("encodes the separators of a URL in an issue id", () => {
  const { pathname } = new BaseURL("https://first.youtrack.cloud").issueURL(
    "../users/me?fields=id#"
  )

  expect(pathname).toBe("/youtrack/api/issues/..%2Fusers%2Fme%3Ffields%3Did%23")
})

test.each([
  "",
  "first.youtrack.cloud",
  "http://first.youtrack.cloud",
  "javascript:alert(1)",
  "https://",
  "https://first.youtrack.cloud:99999",
  "https://first.example.com",
  "https://youtrack.cloud.example.com",
  "https://notyoutrack.cloud"
])("rejects %j", (text) => {
  expect(BaseURL.canParse(text)).toBe(false)
  expect(() => new BaseURL(text)).toThrow(
    `The base URL "${text}" is not an address like https://example.youtrack.cloud`
  )
})

test("can parse an address of youtrack.cloud", () => {
  expect(BaseURL.canParse("https://first.youtrack.cloud")).toBe(true)
})

test("can parse an address in a service worker, which has no Location", () => {
  vi.stubGlobal("Location", undefined)

  expect(BaseURL.canParse("https://first.youtrack.cloud")).toBe(true)
})

import { beforeEach, expect, test, vi } from "vitest"

import { AddressBarSearch } from "~/entrypoints/background/address_bar_search"
import { SavedYoutracks } from "~/utils/settings/saved_youtracks"

import { FakeYoutrack } from "../../support/fake_youtrack"

const BASE_URL = "https://first.youtrack.cloud"
const SECOND_URL = "https://second.youtrack.cloud"
const FIRST = { origin: BASE_URL, youtrackToken: "first-token" }
const SECOND = { origin: SECOND_URL, youtrackToken: "second-token" }
const USER = { fullName: "First User", avatarUrl: "/hub/avatar/1" }

const reportSearchError = vi.fn<(error: unknown) => void>()
const search = new AddressBarSearch(
  new SavedYoutracks([FIRST]),
  reportSearchError
)

let youtrack: FakeYoutrack
let secondYoutrack: FakeYoutrack

beforeEach(() => {
  reportSearchError.mockReset()
  youtrack = new FakeYoutrack(BASE_URL, {})
  youtrack.addUser("first-token", USER)
  secondYoutrack = new FakeYoutrack(SECOND_URL, {})
  secondYoutrack.addUser("second-token", USER)
  vi.stubGlobal("fetch", (input: URL, init: RequestInit) =>
    input.origin === SECOND_URL
      ? secondYoutrack.fetch(input, init)
      : youtrack.fetch(input, init)
  )
})

test("suggests the issues that the text finds", async () => {
  youtrack.addSearch("first words", [
    { idReadable: "PROJ-1", summary: "First summary" },
    { idReadable: "PROJ-2", summary: null }
  ])

  expect(await search.suggestions(" first words ")).toEqual([
    { content: "PROJ-1", description: "<url>PROJ-1</url> First summary" },
    { content: "PROJ-2", description: "<url>PROJ-2</url>" }
  ])
})

test("suggests at most five issues", async () => {
  youtrack.addSearch("words", foundIssues("PROJ", 8))

  expect(await search.suggestions("words")).toHaveLength(5)
})

test("suggests the issues of every YouTrack with a token in turn, each named by its YouTrack, and opened there", async () => {
  youtrack.addSearch("words", foundIssues("FIRST", 4))
  secondYoutrack.addSearch("words", foundIssues("SECOND", 2))
  const youtracks = new SavedYoutracks([
    FIRST,
    { origin: "https://third.youtrack.cloud", youtrackToken: "" },
    SECOND
  ])

  const suggestions = await new AddressBarSearch(
    youtracks,
    reportSearchError
  ).suggestions("words")

  expect(suggestions).toEqual([
    {
      content: "FIRST-0",
      description: "<url>FIRST-0</url> <dim>first.youtrack.cloud</dim>"
    },
    {
      content: "SECOND-0 second.youtrack.cloud",
      description: "<url>SECOND-0</url> <dim>second.youtrack.cloud</dim>"
    },
    {
      content: "FIRST-1",
      description: "<url>FIRST-1</url> <dim>first.youtrack.cloud</dim>"
    },
    {
      content: "SECOND-1 second.youtrack.cloud",
      description: "<url>SECOND-1</url> <dim>second.youtrack.cloud</dim>"
    },
    {
      content: "FIRST-2",
      description: "<url>FIRST-2</url> <dim>first.youtrack.cloud</dim>"
    }
  ])
})

test("reports a search that fails, and suggests the issues of the other YouTracks", async () => {
  secondYoutrack.addSearch("words", foundIssues("SECOND", 1))
  const youtracks = new SavedYoutracks([
    { ...FIRST, youtrackToken: "rejected-token" },
    SECOND
  ])

  const suggestions = await new AddressBarSearch(
    youtracks,
    reportSearchError
  ).suggestions("words")

  expect(suggestions.map(({ content }) => content)).toEqual([
    "SECOND-0 second.youtrack.cloud"
  ])
  expect(reportSearchError).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ name: "TokenRejectedError" })
  )
})

test("escapes a summary for the XML of a suggestion", async () => {
  youtrack.addSearch("words", [
    { idReadable: "PROJ-1", summary: `<b>"A" & 'B'</b>\u0008C` }
  ])

  const [suggestion] = await search.suggestions("words")

  expect(suggestion?.description).toBe(
    "<url>PROJ-1</url> &#60;b&#62;&#34;A&#34; &#38; &#39;B&#39;&#60;/b&#62; C"
  )
})

test.each(["", "   "])(
  "searches for nothing when the text is %j",
  async (text) => {
    expect(await search.suggestions(text)).toEqual([])
    expect(youtrack.receivedQueries).toEqual([])
  }
)

test("suggests nothing, and reports nothing, for a query that is not finished", async () => {
  youtrack.addInvalidQuery("state: Op")

  expect(await search.suggestions("state: Op")).toEqual([])
  expect(reportSearchError).not.toHaveBeenCalled()
})

test.each([
  ["PROJ-1", `${BASE_URL}/issue/PROJ-1`],
  ["proj-1", `${BASE_URL}/issue/proj-1`],
  [" PROJ-1 ", `${BASE_URL}/issue/PROJ-1`],
  ["first words", `${BASE_URL}/issues?q=first+words`],
  ["fix PROJ-1", `${BASE_URL}/issues?q=fix+PROJ-1`],
  ["PROJ-", `${BASE_URL}/issues?q=PROJ-`],
  ["1131", `${BASE_URL}/issues?q=1131`],
  ["-1", `${BASE_URL}/issues?q=-1`],
  ["PROJ-1 second.youtrack.cloud", `${SECOND_URL}/issue/PROJ-1`],
  [
    "PROJ-1 other.youtrack.cloud",
    `${BASE_URL}/issues?q=PROJ-1+other.youtrack.cloud`
  ],
  [
    "words second.youtrack.cloud",
    `${BASE_URL}/issues?q=words+second.youtrack.cloud`
  ]
])("opens %j at %s", (text, address) => {
  const youtracks = new SavedYoutracks([FIRST, SECOND])

  expect(
    new AddressBarSearch(youtracks, reportSearchError).pageURL(text)?.href
  ).toBe(address)
})

test("opens nothing while no YouTrack is saved", () => {
  expect(
    new AddressBarSearch(new SavedYoutracks(), reportSearchError).pageURL(
      "PROJ-1"
    )
  ).toBeNull()
})

function foundIssues(project: string, count: number) {
  return Array.from({ length: count }, (_, index) => ({
    idReadable: `${project}-${index}`,
    summary: null
  }))
}

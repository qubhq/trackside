import { beforeEach, expect, test, vi } from "vitest"

import { AddressBarSearch } from "~/entrypoints/background/address_bar_search"

import { FakeYoutrack } from "../../support/fake_youtrack"

const BASE_URL = "https://first.youtrack.cloud"
const SETTINGS = { baseURL: BASE_URL, youtrackToken: "first-token" }

const search = new AddressBarSearch(SETTINGS)

let youtrack: FakeYoutrack

beforeEach(() => {
  youtrack = new FakeYoutrack(BASE_URL, {})
  youtrack.addUser("first-token", {
    fullName: "First User",
    avatarUrl: "/hub/avatar/1"
  })
  vi.stubGlobal("fetch", youtrack.fetch)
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
  youtrack.addSearch(
    "words",
    Array.from({ length: 8 }, (_, index) => ({
      idReadable: `PROJ-${index}`,
      summary: null
    }))
  )

  expect(await search.suggestions("words")).toHaveLength(5)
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

test("suggests nothing for a query that is not finished", async () => {
  youtrack.addInvalidQuery("state: Op")

  expect(await search.suggestions("state: Op")).toEqual([])
})

test("rejects when a search fails", async () => {
  const otherSearch = new AddressBarSearch({
    ...SETTINGS,
    youtrackToken: "other-token"
  })

  await expect(otherSearch.suggestions("words")).rejects.toMatchObject({
    name: "TokenRejectedError"
  })
})

test.each([
  ["PROJ-1", `${BASE_URL}/issue/PROJ-1`],
  ["proj-1", `${BASE_URL}/issue/proj-1`],
  [" PROJ-1 ", `${BASE_URL}/issue/PROJ-1`],
  ["first words", `${BASE_URL}/issues?q=first+words`],
  ["fix PROJ-1", `${BASE_URL}/issues?q=fix+PROJ-1`],
  ["PROJ-", `${BASE_URL}/issues?q=PROJ-`],
  ["1131", `${BASE_URL}/issues?q=1131`],
  ["-1", `${BASE_URL}/issues?q=-1`]
])("opens %j at %s", (text, address) => {
  expect(search.pageURL(text).href).toBe(address)
})

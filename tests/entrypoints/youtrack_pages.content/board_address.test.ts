import { expect, test } from "vitest"

import { BoardAddress } from "~/entrypoints/youtrack_pages.content/board_address"

const ORIGIN = "https://first.youtrack.cloud"

test.each([
  ["/agiles/153-1/current", "153-1", "current", ""],
  ["/agiles/153-1/155-2", "153-1", "155-2", ""],
  ["/agiles/153-1", "153-1", "current", ""],
  ["/youtrack/agiles/153-1/current#a", "153-1", "current", ""],
  ["/agiles/153-1/current?query=for:%20me&a=b", "153-1", "current", "for: me"]
])("has the board of %s", (address, boardId, sprintId, filter) => {
  expect(BoardAddress.board(ORIGIN + address)).toEqual({
    boardId,
    sprintId,
    filter
  })
})

test.each(["/", "/agiles", "/agiles/", "/issue/PROJ-1", "/issues?q=/agiles/1"])(
  "has no board in %s",
  (address) => {
    expect(BoardAddress.board(ORIGIN + address)).toBeNull()
  }
)

test.each([
  ["/agiles/153-1/current", "/agiles/153-1/current?query=has%3A+votes"],
  ["/agiles/153-1/155-2?a=b", "/agiles/153-1/155-2?a=b&query=has%3A+votes"],
  ["/agiles/153-1/current?query=a", "/agiles/153-1/current?query=has%3A+votes"]
])("filters the board of %s", (address, filteredAddress) => {
  expect(BoardAddress.filteredAddress(ORIGIN + address, "has: votes")).toBe(
    ORIGIN + filteredAddress
  )
})

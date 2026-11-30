import { expect, test, vi } from "vitest"

import { CollapsedBoardsStore } from "~/entrypoints/youtrack_pages.content/swimlane_collapsing/collapsed_boards_store"

test("emits nothing when another board is collapsed", async () => {
  const onCollapsed = vi.fn()
  CollapsedBoardsStore.watch("first-board", onCollapsed)
  await vi.waitFor(() => expect(onCollapsed).toHaveBeenCalledOnce())

  await CollapsedBoardsStore.save("second-board", true)
  await CollapsedBoardsStore.save("first-board", true)

  await vi.waitFor(() => expect(onCollapsed).toHaveBeenLastCalledWith(true))
  expect(onCollapsed).toHaveBeenCalledTimes(2)
})

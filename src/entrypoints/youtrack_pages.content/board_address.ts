import type { Board } from "~/utils/youtrack_api/types"

const BOARD_PATH = /\/agiles\/([^/]+)(?:\/([^/]+))?/
const CURRENT_SPRINT_ID = "current"
const FILTER_PARAMETER = "query"

export class BoardAddress {
  static board(address: string): Board | null {
    const { pathname, searchParams } = new URL(address)
    const [, boardId, sprintId = CURRENT_SPRINT_ID] =
      BOARD_PATH.exec(pathname) ?? []
    if (!boardId) return null

    return {
      boardId,
      sprintId,
      filter: searchParams.get(FILTER_PARAMETER) ?? ""
    }
  }

  static filteredAddress(address: string, filter: string) {
    const url = new URL(address)
    url.searchParams.set(FILTER_PARAMETER, filter)

    return url.href
  }
}

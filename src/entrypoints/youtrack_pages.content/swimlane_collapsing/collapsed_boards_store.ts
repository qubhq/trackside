import { browser } from "wxt/browser"

import { watchSyncStorage } from "~/utils/sync_storage/watch_sync_storage"

export class CollapsedBoardsStore {
  static async isCollapsed(boardId: string) {
    const key = this.storageKey(boardId)
    const stored = await browser.storage.sync.get(key)

    return stored[key] === true
  }

  static async save(boardId: string, isCollapsed: boolean) {
    const key = this.storageKey(boardId)

    if (isCollapsed) await browser.storage.sync.set({ [key]: true })
    else await browser.storage.sync.remove(key)
  }

  static watch(boardId: string, onCollapsed: (isCollapsed: boolean) => void) {
    return watchSyncStorage(() => this.isCollapsed(boardId), onCollapsed)
  }

  private static storageKey(boardId: string) {
    return `collapsed_board_${boardId}`
  }
}

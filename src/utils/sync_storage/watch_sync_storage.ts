import { browser } from "wxt/browser"

export function watchSyncStorage<Stored>(
  read: () => Promise<Stored>,
  onStored: (stored: Stored) => void
) {
  const { onChanged } = browser.storage.sync
  const emitStored = () => {
    read().then(onStored).catch(reportError)
  }

  onChanged.addListener(emitStored)
  emitStored()

  return () => onChanged.removeListener(emitStored)
}

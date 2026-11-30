import { type Browser, browser } from "wxt/browser"

type Changes = Record<string, Browser.storage.StorageChange>

export class SyncStorage {
  static watch<Stored>(
    keys: string[],
    read: () => Promise<Stored>,
    onStored: (stored: Stored) => void
  ) {
    const emitStored = () => {
      read().then(onStored).catch(reportError)
    }

    const endListening = this.listen(keys, emitStored)
    emitStored()

    return endListening
  }

  private static listen(keys: string[], onChange: () => void) {
    const { onChanged } = browser.storage.sync
    const onChanges = (changes: Changes) => {
      if (keys.some((key) => key in changes)) onChange()
    }

    onChanged.addListener(onChanges)

    return () => onChanged.removeListener(onChanges)
  }
}

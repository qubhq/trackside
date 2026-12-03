import { PageFailureNotice } from "~/entrypoints/background/page_failure_notice"
import { PageRequests } from "~/entrypoints/background/page_requests"
import { SettingsChange } from "~/utils/settings/settings_change"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeMessages } from "./fake_messages"

export class FakeServiceWorker {
  static start(pageOrigin: string) {
    FakeMessages.sendFrom(pageOrigin)
    FakeMessages.openTab(pageOrigin)
    new PageRequests((error) => reportError(error)).listen()
    new PageFailureNotice().listen()
    SettingsStore.listen(() => {
      SettingsChange.announceToPages().catch(reportError)
    })
  }
}

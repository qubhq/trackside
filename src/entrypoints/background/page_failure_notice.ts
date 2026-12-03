import { browser } from "wxt/browser"

import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { PageFailureReport } from "~/utils/page_failures/page_failure_report"
import {
  type PageFailureRecord,
  PageFailureStore
} from "~/utils/page_failures/page_failure_store"

import { ErrorBadge } from "./error_badge"

export class PageFailureNotice {
  private latestShow = Promise.resolve()

  listen() {
    PageFailureReport.listen((failure, { tabId, origin }) => {
      this.enqueue(() => this.show(tabId, failure && { origin, failure }))
    })
    FeatureSwitchesStore.listen("toolbar_connection_error", () => {
      this.enqueue(() => this.showStored())
    })
  }

  private enqueue(show: () => Promise<void>) {
    this.latestShow = this.latestShow.then(show).catch(reportError)
  }

  private async show(tabId: number, record: PageFailureRecord | null) {
    await PageFailureStore.save(tabId, record)
    await this.showOnIcon(tabId, record !== null)
  }

  private async showStored() {
    const stored = await PageFailureStore.readAll()
    const tabs = await browser.tabs.query({})
    const openTabIds = new Set(tabs.map(({ id }) => id))

    await Promise.all(
      stored.map(({ tabId }) =>
        openTabIds.has(tabId)
          ? this.showOnIcon(tabId, true)
          : PageFailureStore.save(tabId, null)
      )
    )
  }

  private async showOnIcon(tabId: number, hasFailure: boolean) {
    const featureSwitches = await FeatureSwitchesStore.read()

    if (hasFailure && featureSwitches.isOn("toolbar_connection_error")) {
      await ErrorBadge.show(tabId)
    } else {
      await browser.action.setBadgeText({ tabId })
    }
  }
}

import { browser } from "wxt/browser"

import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import type { SavedYoutrack } from "~/utils/settings/saved_youtrack"
import { SettingsStore } from "~/utils/settings/settings_store"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { TokenRejectedError } from "~/utils/youtrack_api/token_rejected_error"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"
import { YoutrackNotFoundError } from "~/utils/youtrack_api/youtrack_not_found_error"

import { ErrorBadge } from "./error_badge"

const REQUESTS_TOGETHER_MS = 200

export class ConnectionCheck {
  private latestRun = 0
  private requestTimer: ReturnType<typeof setTimeout> | undefined

  request() {
    clearTimeout(this.requestTimer)
    this.requestTimer = setTimeout(() => {
      this.run().catch(reportError)
    }, REQUESTS_TOGETHER_MS)
  }

  async run() {
    this.latestRun += 1
    const run = this.latestRun
    const errorMessage = await this.connectionErrorMessage()

    if (run === this.latestRun) await this.showOnIcon(errorMessage)
  }

  private async connectionErrorMessage() {
    const youtracks = await SettingsStore.read()
    const featureSwitches = await FeatureSwitchesStore.read()
    if (!featureSwitches.isOn("toolbar_connection_error")) return null

    const checks = await Promise.allSettled(
      youtracks.withTokens.map((youtrack) =>
        this.connectionErrorMessageOf(youtrack)
      )
    )
    const errorMessage = checks.find(
      (check) => check.status === "fulfilled" && check.value !== null
    )
    if (errorMessage?.status === "fulfilled") return errorMessage.value

    const failedCheck = checks.find((check) => check.status === "rejected")
    if (failedCheck) throw failedCheck.reason
    return null
  }

  private async connectionErrorMessageOf({
    origin,
    youtrackToken
  }: SavedYoutrack) {
    try {
      await new YoutrackClient(new BaseURL(origin), youtrackToken).currentUser()
      return null
    } catch (error) {
      if (error instanceof TokenRejectedError) {
        return `YouTrack rejected the token of ${new BaseURL(origin).host}`
      }
      if (error instanceof YoutrackNotFoundError) return error.message
      throw error
    }
  }

  private async showOnIcon(errorMessage: string | null) {
    const { name } = browser.runtime.getManifest()
    const title = errorMessage ? `${name}: ${errorMessage}` : name

    if (errorMessage) await ErrorBadge.show()
    else await browser.action.setBadgeText({ text: "" })
    await browser.action.setTitle({ title })
  }
}

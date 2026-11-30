import { browser } from "wxt/browser"

import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { areSettingsComplete } from "~/utils/settings/are_settings_complete"
import { SettingsStore } from "~/utils/settings/settings_store"
import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { TokenRejectedError } from "~/utils/youtrack_api/token_rejected_error"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"
import { YoutrackNotFoundError } from "~/utils/youtrack_api/youtrack_not_found_error"

const ERROR_COLOR = "#cc3645"
const REQUESTS_TOGETHER_MS = 200

type ConnectionError = TokenRejectedError | YoutrackNotFoundError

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
    const connectionError = await this.connectionError()

    if (run === this.latestRun) await this.showOnIcon(connectionError)
  }

  private async connectionError() {
    const settings = await SettingsStore.read()
    const featureSwitches = await FeatureSwitchesStore.read()
    const canCheck =
      featureSwitches.isOn("toolbar_connection_error") &&
      areSettingsComplete(settings)

    return canCheck ? this.connectionErrorOfSettings(settings) : null
  }

  private async connectionErrorOfSettings({
    baseURL,
    youtrackToken
  }: Settings) {
    try {
      await new YoutrackClient(
        new BaseURL(baseURL),
        youtrackToken
      ).currentUser()
      return null
    } catch (error) {
      if (this.isConnectionError(error)) return error
      throw error
    }
  }

  private isConnectionError(error: unknown): error is ConnectionError {
    return (
      error instanceof TokenRejectedError ||
      error instanceof YoutrackNotFoundError
    )
  }

  private async showOnIcon(connectionError: ConnectionError | null) {
    const { name } = browser.runtime.getManifest()
    const title = connectionError ? `${name}: ${connectionError.message}` : name

    await browser.action.setBadgeBackgroundColor({ color: ERROR_COLOR })
    await browser.action.setBadgeText({ text: connectionError ? "!" : "" })
    await browser.action.setTitle({ title })
  }
}

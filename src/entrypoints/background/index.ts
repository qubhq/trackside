import { type Browser, browser } from "wxt/browser"
import { defineBackground } from "wxt/utils/define-background"

import { ConnectionCheckRequest } from "~/utils/connection/connection_check_request"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { areSettingsComplete } from "~/utils/settings/are_settings_complete"
import { SettingsChange } from "~/utils/settings/settings_change"
import { SettingsStore } from "~/utils/settings/settings_store"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { TokenRejectedError } from "~/utils/youtrack_api/token_rejected_error"

import { AddressBarSearch } from "./address_bar_search"
import { ConnectionCheck } from "./connection_check"
import { PageFailureNotice } from "./page_failure_notice"
import { PageRequests } from "./page_requests"

const PAUSE_IN_TYPING_MS = 200

export default defineBackground(() => {
  const connectionCheck = new ConnectionCheck()
  const reportRequestError = (error: unknown) => {
    reportError(error)
    if (error instanceof TokenRejectedError) connectionCheck.request()
  }

  listenToAddressBar(reportRequestError)
  new PageRequests(reportRequestError).listen()
  new PageFailureNotice().listen()
  listenToConnectionChecks(connectionCheck)
  listenToSettings()
  prepareSettings().catch(reportError)
})

function listenToAddressBar(reportRequestError: (error: unknown) => void) {
  let latestText = ""

  browser.omnibox
    .setDefaultSuggestion({ description: "Open or search YouTrack for %s" })
    .catch(reportError)
  browser.omnibox.onInputChanged.addListener((text, suggest) => {
    latestText = text
    setTimeout(() => {
      if (text === latestText) {
        suggestIssues(text, suggest).catch(reportRequestError)
      }
    }, PAUSE_IN_TYPING_MS)
  })
  browser.omnibox.onInputEntered.addListener((text, disposition) => {
    openPage(text, disposition).catch(reportError)
  })
}

function listenToConnectionChecks(connectionCheck: ConnectionCheck) {
  const requestCheck = () => connectionCheck.request()

  // Chrome keeps the badge and the title of the icon while it stops and starts the service worker.
  browser.runtime.onInstalled.addListener(requestCheck)
  browser.runtime.onStartup.addListener(requestCheck)
  ConnectionCheckRequest.listen(requestCheck)
  SettingsStore.listen(requestCheck)
  FeatureSwitchesStore.listen("toolbar_connection_error", requestCheck)
}

function listenToSettings() {
  SettingsStore.listen(() => {
    SettingsChange.announceToPages().catch(reportError)
  })
}

async function prepareSettings() {
  await SettingsStore.keepFromPages()
  await SettingsStore.moveOutOfSync()
}

async function suggestIssues(
  text: string,
  suggest: (suggestions: Browser.omnibox.SuggestResult[]) => void
) {
  const settings = await SettingsStore.read()
  const featureSwitches = await FeatureSwitchesStore.read()
  const canSearch =
    featureSwitches.isOn("address_bar_search") && areSettingsComplete(settings)
  if (!canSearch) return

  suggest(await new AddressBarSearch(settings).suggestions(text))
}

async function openPage(
  text: string,
  disposition: `${Browser.omnibox.OnInputEnteredDisposition}`
) {
  const settings = await SettingsStore.read()
  const featureSwitches = await FeatureSwitchesStore.read()
  const canOpen =
    featureSwitches.isOn("address_bar_search") &&
    BaseURL.canParse(settings.baseURL)
  const url = canOpen
    ? new AddressBarSearch(settings).pageURL(text).href
    : browser.runtime.getURL("/popup.html")

  switch (disposition) {
    case "currentTab":
      await browser.tabs.update({ url })
      break
    case "newForegroundTab":
      await browser.tabs.create({ url })
      break
    case "newBackgroundTab":
      await browser.tabs.create({ url, active: false })
      break
  }
}

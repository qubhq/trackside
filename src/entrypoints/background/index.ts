import { type Browser, browser } from "wxt/browser"
import { defineBackground } from "wxt/utils/define-background"

import { ConnectionCheckRequest } from "~/utils/connection/connection_check_request"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { areSettingsComplete } from "~/utils/settings/are_settings_complete"
import { SettingsStore } from "~/utils/settings/settings_store"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import { AddressBarSearch } from "./address_bar_search"
import { ConnectionCheck } from "./connection_check"

const PAUSE_IN_TYPING_MS = 200

export default defineBackground(() => {
  listenToAddressBar()
  listenToConnectionChecks()
})

function listenToAddressBar() {
  let latestText = ""

  browser.omnibox
    .setDefaultSuggestion({ description: "Open or search YouTrack for %s" })
    .catch(reportError)
  browser.omnibox.onInputChanged.addListener((text, suggest) => {
    latestText = text
    setTimeout(() => {
      if (text === latestText) suggestIssues(text, suggest).catch(reportError)
    }, PAUSE_IN_TYPING_MS)
  })
  browser.omnibox.onInputEntered.addListener((text, disposition) => {
    openPage(text, disposition).catch(reportError)
  })
}

function listenToConnectionChecks() {
  const connectionCheck = new ConnectionCheck()

  ConnectionCheckRequest.listen(() => connectionCheck.request())
  browser.storage.sync.onChanged.addListener(() => connectionCheck.request())
  connectionCheck.request()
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

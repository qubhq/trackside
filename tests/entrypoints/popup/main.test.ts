import { expect, test, vi } from "vitest"
import { page } from "vitest/browser"
import { browser } from "wxt/browser"

import { SettingsDraft } from "~/entrypoints/popup/settings_draft"
import { SettingsDraftStore } from "~/entrypoints/popup/settings_draft_store"
import { SettingsStore } from "~/utils/settings/settings_store"

test("opens with the settings that were typed and not saved", async () => {
  const storedSettings = {
    baseURL: "https://first.youtrack.cloud",
    youtrackToken: "first-token"
  }
  await SettingsStore.save(storedSettings)
  await SettingsDraftStore.save(
    new SettingsDraft(storedSettings).withSetting(
      "baseURL",
      "https://second.youtrack.cloud"
    )
  )
  vi.spyOn(browser.runtime, "getManifest").mockReturnValue({
    manifest_version: 3,
    name: "First name",
    version: "1"
  })
  document.body.innerHTML = '<div id="root"></div>'

  await import("~/entrypoints/popup/main")

  await expect
    .element(page.getByLabelText("YouTrack address"))
    .toHaveValue("https://second.youtrack.cloud")
  await expect
    .element(page.getByLabelText("Permanent token"))
    .toHaveValue("first-token")
})

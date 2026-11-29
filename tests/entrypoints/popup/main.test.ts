import { expect, test } from "vitest"
import { page } from "vitest/browser"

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
  document.body.innerHTML = '<div id="root"></div>'

  await import("~/entrypoints/popup/main")

  await expect
    .element(page.getByLabelText("Youtrack base URL"))
    .toHaveValue("https://second.youtrack.cloud")
  await expect
    .element(page.getByLabelText("Insert your youtrack token"))
    .toHaveValue("first-token")
})

import { expect, test } from "vitest"
import { page } from "vitest/browser"

import { SettingsDraft } from "~/entrypoints/popup/settings_draft"
import { SettingsStore } from "~/utils/settings/settings_store"

test("opens with the settings that were typed and not saved", async () => {
  await SettingsStore.save({
    baseURL: "https://first.youtrack.cloud",
    youtrackToken: "first-token"
  })
  await SettingsDraft.save({ baseURL: "https://second.youtrack.cloud" })
  document.body.innerHTML = '<div id="root"></div>'

  await import("~/entrypoints/popup/main")

  await expect
    .element(page.getByLabelText("Youtrack base URL"))
    .toHaveValue("https://second.youtrack.cloud")
  await expect
    .element(page.getByLabelText("Insert your youtrack token"))
    .toHaveValue("first-token")
})

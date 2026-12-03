import { expect, test, vi } from "vitest"
import { page } from "vitest/browser"
import { browser } from "wxt/browser"

import { YoutrackDraft } from "~/entrypoints/popup/youtrack_draft"
import { YoutrackDraftStore } from "~/entrypoints/popup/youtrack_draft_store"
import { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { SettingsStore } from "~/utils/settings/settings_store"

test("opens with the YouTrack that was being added", async () => {
  await SettingsStore.save(
    new SavedYoutracks([
      { origin: "https://first.youtrack.cloud", youtrackToken: "" }
    ])
  )
  await YoutrackDraftStore.save(
    YoutrackDraft.ofNewYoutrack("https://second.youtrack.cloud")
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
})

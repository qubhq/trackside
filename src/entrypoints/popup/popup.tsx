import { ThemeProvider } from "@jetbrains/ring-ui-built/components/global/theme"
import { H3 } from "@jetbrains/ring-ui-built/components/heading/heading"
import { useEffect, useState } from "react"
import { browser } from "wxt/browser"

import { SettingsStore } from "~/utils/settings/settings_store"

import { OpenYoutrack } from "./open_youtrack"
import type { SettingsDraft } from "./settings_draft"
import { SettingsDraftForm } from "./settings_draft_form"
import { SettingsDraftStore } from "./settings_draft_store"
import { SettingsError } from "./settings_error"
import { SettingsForm } from "./settings_form"

import "./popup.css"

const EMPTY_SETTINGS = { baseURL: "", youtrackToken: "" }

type Read =
  | { status: "pending" | "failed" }
  | { status: "succeeded"; draft: SettingsDraft }

export function Popup() {
  const [read, setRead] = useState<Read>({ status: "pending" })
  useEffect(() => {
    readDraft().then(
      (draft) => setRead({ status: "succeeded", draft }),
      (error: unknown) => {
        reportError(error)
        setRead({ status: "failed" })
      }
    )
  }, [])

  return (
    <ThemeProvider className="popup">
      <header className="popup-header">
        <img src="/icon/48.png" alt="" width={24} height={24} />
        <H3 className="popup-title">{browser.runtime.getManifest().name}</H3>
      </header>
      {read.status === "succeeded" ? (
        <SettingsDraftForm storedDraft={read.draft} />
      ) : (
        <SettingsForm
          settings={EMPTY_SETTINGS}
          message={
            read.status === "failed" && (
              <SettingsError>
                The settings could not be read. Open this popup again.
              </SettingsError>
            )
          }
          readOnly
        />
      )}
    </ThemeProvider>
  )
}

async function readDraft() {
  const storedSettings = await SettingsStore.read()
  const draft = await SettingsDraftStore.read(storedSettings)
  const hasBaseURL =
    storedSettings.baseURL !== "" || draft.settings.baseURL !== ""

  return hasBaseURL ? draft : withOpenYoutrack(draft)
}

async function withOpenYoutrack(draft: SettingsDraft) {
  try {
    const origin = await OpenYoutrack.origin()
    return origin ? draft.withSetting("baseURL", origin) : draft
  } catch (error) {
    reportError(error)
    return draft
  }
}

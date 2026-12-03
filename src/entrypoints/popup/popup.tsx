import { ThemeProvider } from "@jetbrains/ring-ui-built/components/global/theme"
import { H3 } from "@jetbrains/ring-ui-built/components/heading/heading"
import LoaderInline from "@jetbrains/ring-ui-built/components/loader-inline/loader-inline"
import { useEffect, useState } from "react"
import { browser } from "wxt/browser"

import type { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { SettingsStore } from "~/utils/settings/settings_store"

import { ErrorMessage } from "./error_message"
import { OpenYoutrack } from "./open_youtrack"
import { PopupPages } from "./popup_pages"
import type { SettingsDraft } from "./settings_draft"
import { SettingsDraftStore } from "./settings_draft_store"

import "./popup.css"

type Read =
  | { status: "pending" | "failed" }
  | {
      status: "succeeded"
      draft: SettingsDraft
      featureSwitches: FeatureSwitches
      openYoutrackOrigin: string | null
    }

export function Popup() {
  const [read, setRead] = useState<Read>({ status: "pending" })
  useEffect(() => {
    Promise.all([
      readDraft(),
      FeatureSwitchesStore.read(),
      readOpenYoutrackOrigin()
    ]).then(
      ([draft, featureSwitches, openYoutrackOrigin]) =>
        setRead({
          status: "succeeded",
          draft,
          featureSwitches,
          openYoutrackOrigin
        }),
      (error: unknown) => {
        reportError(error)
        setRead({ status: "failed" })
      }
    )
  }, [])

  return (
    <ThemeProvider className="popup">
      <header className="popup-header">
        <img src="/icons/48.png" alt="" width={24} height={24} />
        <H3 className="popup-title">{browser.runtime.getManifest().name}</H3>
      </header>
      {read.status === "succeeded" ? (
        <PopupPages
          storedDraft={read.draft}
          storedFeatureSwitches={read.featureSwitches}
          openYoutrackOrigin={read.openYoutrackOrigin}
        />
      ) : (
        <output className="popup-message">
          {read.status === "failed" ? (
            <ErrorMessage>
              The settings could not be read. Open this popup again.
            </ErrorMessage>
          ) : (
            <LoaderInline>Reading the settings…</LoaderInline>
          )}
        </output>
      )}
    </ThemeProvider>
  )
}

async function readDraft() {
  return SettingsDraftStore.read(await SettingsStore.read())
}

async function readOpenYoutrackOrigin() {
  try {
    return await OpenYoutrack.origin()
  } catch (error) {
    reportError(error)
    return null
  }
}

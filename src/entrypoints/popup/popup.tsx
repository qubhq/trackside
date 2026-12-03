import { ThemeProvider } from "@jetbrains/ring-ui-built/components/global/theme"
import { H3 } from "@jetbrains/ring-ui-built/components/heading/heading"
import LoaderInline from "@jetbrains/ring-ui-built/components/loader-inline/loader-inline"
import { useEffect, useState } from "react"
import { browser } from "wxt/browser"

import type { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import type { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { SettingsStore } from "~/utils/settings/settings_store"

import { ErrorMessage } from "./error_message"
import { OpenYoutrack } from "./open_youtrack"
import { PopupPages } from "./popup_pages"
import type { OpenYoutrackTab } from "./types"
import type { YoutrackDraft } from "./youtrack_draft"
import { YoutrackDraftStore } from "./youtrack_draft_store"

import "./popup.css"

type Read =
  | { status: "pending" | "failed" }
  | {
      status: "succeeded"
      youtracks: SavedYoutracks
      draft: YoutrackDraft | null
      featureSwitches: FeatureSwitches
      openYoutrack: OpenYoutrackTab | null
    }

export function Popup() {
  const [read, setRead] = useState<Read>({ status: "pending" })
  useEffect(() => {
    Promise.all([
      readYoutracks(),
      FeatureSwitchesStore.read(),
      readOpenYoutrack()
    ]).then(
      ([{ youtracks, draft }, featureSwitches, openYoutrack]) =>
        setRead({
          status: "succeeded",
          youtracks,
          draft,
          featureSwitches,
          openYoutrack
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
          storedYoutracks={read.youtracks}
          storedDraft={read.draft}
          storedFeatureSwitches={read.featureSwitches}
          openYoutrack={read.openYoutrack}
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

async function readYoutracks() {
  const youtracks = await SettingsStore.read()
  return { youtracks, draft: await YoutrackDraftStore.read(youtracks) }
}

async function readOpenYoutrack() {
  try {
    return await OpenYoutrack.tab()
  } catch (error) {
    reportError(error)
    return null
  }
}

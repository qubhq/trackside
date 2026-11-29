import { useEffect, useState } from "react"

import { SettingsStore } from "~/utils/settings/settings_store"

import type { SettingsDraft } from "./settings_draft"
import { SettingsDraftForm } from "./settings_draft_form"
import { SettingsDraftStore } from "./settings_draft_store"
import { SettingsForm } from "./settings_form"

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

  if (read.status === "succeeded") {
    return <SettingsDraftForm storedDraft={read.draft} />
  }

  return (
    <SettingsForm
      settings={EMPTY_SETTINGS}
      message={
        read.status === "failed"
          ? "The settings could not be read. Open this popup again."
          : null
      }
      readOnly
    />
  )
}

async function readDraft() {
  return SettingsDraftStore.read(await SettingsStore.read())
}

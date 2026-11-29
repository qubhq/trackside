import { Banner } from "@jetbrains/ring-ui-built/components/banner/banner"
import { startTransition, useActionState, useState } from "react"

import { SettingsStore } from "~/utils/settings/settings_store"
import type { Settings } from "~/utils/settings/types"

import { Connection } from "./connection"
import { PendingConnection } from "./pending_connection"
import { SettingsDraft } from "./settings_draft"
import { SettingsDraftStore } from "./settings_draft_store"
import { SettingsError } from "./settings_error"
import { SettingsForm } from "./settings_form"

import "./settings_draft_form.css"

type Save =
  | { status: "not-requested" | "succeeded" }
  | { status: "failed"; draft: SettingsDraft }

type SettingsDraftFormProps = { storedDraft: SettingsDraft }

export function SettingsDraftForm({ storedDraft }: SettingsDraftFormProps) {
  const [draft, setDraft] = useState(storedDraft)
  const [save, saveDraft, isSaving] = useActionState<Save>(
    async () => {
      try {
        await SettingsStore.save(draft.changedSettings)
        const storedSettings = await SettingsStore.read()
        startTransition(() => setDraft(new SettingsDraft(storedSettings)))
      } catch (error) {
        reportError(error)
        return { status: "failed", draft }
      }

      SettingsDraftStore.clear().catch(reportError)
      return { status: "succeeded" }
    },
    { status: "not-requested" }
  )

  const changeSetting = (name: keyof Settings, setting: string) => {
    const changedDraft = draft.withSetting(name, setting)
    setDraft(changedDraft)
    SettingsDraftStore.save(changedDraft).catch(reportError)
  }

  return (
    <>
      <SettingsForm
        settings={draft.settings}
        message={isSaving ? "Saving…" : saveMessage(draft, save)}
        readOnly={isSaving}
        action={saveDraft}
        changeSetting={changeSetting}
      />
      <output className="settings-draft-connection" aria-label="Connection">
        {isSaving ? <PendingConnection /> : <DraftConnection draft={draft} />}
      </output>
    </>
  )
}

function DraftConnection({ draft }: { draft: SettingsDraft }) {
  return draft.hasChanges ? (
    <Banner inline withIcon mode="grey">
      Save to check the connection.
    </Banner>
  ) : (
    <Connection settings={draft.storedSettings} />
  )
}

function saveMessage(draft: SettingsDraft, save: Save) {
  if (!draft.hasChanges) {
    return save.status === "succeeded" ? "Settings saved." : null
  }
  return save.status === "failed" && save.draft === draft ? (
    <SettingsError>The settings could not be saved. Try again.</SettingsError>
  ) : (
    "These settings are not saved yet."
  )
}

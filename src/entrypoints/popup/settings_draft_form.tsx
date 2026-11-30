import type { Settings } from "~/utils/settings/types"

import { ErrorMessage } from "./error_message"
import type { SettingsDraft } from "./settings_draft"
import { SettingsForm } from "./settings_form"
import type { SettingsDraftSave } from "./types"

type SettingsDraftFormProps = {
  draft: SettingsDraft
  save: SettingsDraftSave
  saveDraft: () => void
  changeSetting: (name: keyof Settings, setting: string) => void
}

export function SettingsDraftForm({
  draft,
  save,
  saveDraft,
  changeSetting
}: SettingsDraftFormProps) {
  return (
    <SettingsForm
      settings={draft.settings}
      message={saveMessage(draft, save)}
      readOnly={save.status === "pending"}
      action={saveDraft}
      changeSetting={changeSetting}
    />
  )
}

function saveMessage(draft: SettingsDraft, save: SettingsDraftSave) {
  if (save.status === "pending") return "Saving…"
  if (!draft.hasChanges) {
    return save.status === "succeeded" ? "Settings saved." : null
  }
  return save.status === "failed" && save.draft === draft ? (
    <ErrorMessage>The settings could not be saved. Try again.</ErrorMessage>
  ) : (
    "These settings are not saved yet."
  )
}

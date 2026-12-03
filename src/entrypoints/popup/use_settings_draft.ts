import { startTransition, useActionState, useState } from "react"

import { SettingsStore } from "~/utils/settings/settings_store"
import type { Settings } from "~/utils/settings/types"

import { SettingsDraft } from "./settings_draft"
import { SettingsDraftStore } from "./settings_draft_store"
import type { SettingsDraftSave } from "./types"

export function useSettingsDraft(storedDraft: SettingsDraft) {
  const [draft, setDraft] = useState(storedDraft)
  const [latestSave, saveDraft, isSaving] = useActionState<SettingsDraftSave>(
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
  const save: SettingsDraftSave = isSaving ? { status: "pending" } : latestSave

  const changeSetting = (name: keyof Settings, setting: string) => {
    const changedDraft = draft.withSetting(name, setting)
    setDraft(changedDraft)
    SettingsDraftStore.save(changedDraft).catch(reportError)
  }

  const fillOpenYoutrack = (origin: string | null) => {
    setDraft(draft.withOpenYoutrack(origin))
  }

  return { draft, save, saveDraft, changeSetting, fillOpenYoutrack }
}

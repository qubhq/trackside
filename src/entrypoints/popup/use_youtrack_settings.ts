import { startTransition, useActionState, useState } from "react"

import type { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { SettingsStore } from "~/utils/settings/settings_store"

import type { YoutrackSave } from "./types"
import type { YoutrackDraft } from "./youtrack_draft"
import { YoutrackDraftStore } from "./youtrack_draft_store"

export function useYoutrackSettings(
  storedYoutracks: SavedYoutracks,
  storedDraft: YoutrackDraft | null
) {
  const [youtracks, setYoutracks] = useState(storedYoutracks)
  const [draft, setDraft] = useState(storedDraft)
  const [latestSave, saveDraft, isSaving] = useActionState<YoutrackSave>(
    async () => {
      if (!draft) return { status: "not-requested" }

      try {
        const savedYoutracks = youtracks.saved(draft.savedYoutrack)
        await SettingsStore.save(savedYoutracks)
        startTransition(() => {
          setYoutracks(savedYoutracks)
          setDraft(null)
        })
      } catch (error) {
        reportError(error)
        return { status: "failed", draft }
      }

      YoutrackDraftStore.clear().catch(reportError)
      return { status: "succeeded" }
    },
    { status: "not-requested" }
  )
  const save: YoutrackSave = isSaving ? { status: "pending" } : latestSave

  const changeDraft = (changedDraft: YoutrackDraft) => {
    setDraft(changedDraft)
    YoutrackDraftStore.save(changedDraft).catch(reportError)
  }

  const closeDraft = () => {
    setDraft(null)
    YoutrackDraftStore.clear().catch(reportError)
  }

  const saveYoutracks = (changedYoutracks: SavedYoutracks) => {
    SettingsStore.save(changedYoutracks).then(
      () => setYoutracks(changedYoutracks),
      reportError
    )
  }

  return {
    youtracks,
    draft,
    save,
    saveDraft,
    changeDraft,
    closeDraft,
    remove: (origin: string) => saveYoutracks(youtracks.removed(origin)),
    makeDefault: (origin: string) =>
      saveYoutracks(youtracks.madeDefault(origin))
  }
}

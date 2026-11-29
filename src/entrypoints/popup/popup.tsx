import { startTransition, useActionState, useState } from "react"

import { SettingsStore } from "~/utils/settings/settings_store"
import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import { SettingsDraft } from "./settings_draft"
import { SettingsDraftStore } from "./settings_draft_store"

import "./popup.css"

type SaveStatus = "not-requested" | "succeeded" | "failed"

export function Popup({ storedDraft }: { storedDraft: SettingsDraft }) {
  const [draft, setDraft] = useState(storedDraft)
  const [saveStatus, saveDraft, isSaving] = useActionState<SaveStatus>(
    async () => {
      try {
        await SettingsStore.save(draft.changedSettings)
        await SettingsDraftStore.clear()
        startTransition(() => setDraft(new SettingsDraft(draft.settings)))
        return "succeeded"
      } catch (error) {
        reportError(error)
        return "failed"
      }
    },
    "not-requested"
  )

  const changeSetting = (name: keyof Settings, setting: string) => {
    const changedDraft = draft.withSetting(name, setting)
    setDraft(changedDraft)
    SettingsDraftStore.save(changedDraft).catch(reportError)
  }

  const { baseURL, youtrackToken } = draft.settings
  const isBaseURL = BaseURL.canParse(baseURL)

  return (
    <form className="settings-form" action={saveDraft}>
      {isBaseURL && (
        <h2>
          Youtrack plugin{" "}
          <a
            href={new BaseURL(baseURL).accountSecurityURL.href}
            target="_blank"
            rel="noreferrer">
            Get Your Token here
          </a>
        </h2>
      )}

      <label htmlFor="base_url">Youtrack base URL</label>
      <input
        id="base_url"
        type="url"
        placeholder="https://example.youtrack.cloud"
        ref={(input) =>
          input?.setCustomValidity(
            isBaseURL || baseURL === ""
              ? ""
              : "Enter an address that starts with https://"
          )
        }
        value={baseURL}
        readOnly={isSaving}
        onChange={({ target }) => changeSetting("baseURL", target.value)}
      />
      <label htmlFor="youtrack_token">Insert your youtrack token</label>
      <input
        id="youtrack_token"
        type="password"
        autoComplete="off"
        value={youtrackToken}
        readOnly={isSaving}
        onChange={({ target }) => changeSetting("youtrackToken", target.value)}
      />

      <button type="submit" disabled={isSaving}>
        Save settings
      </button>
      <output>{isSaving ? "Saving…" : saveMessage(draft, saveStatus)}</output>
    </form>
  )
}

function saveMessage(draft: SettingsDraft, saveStatus: SaveStatus) {
  if (!draft.hasChanges) {
    return saveStatus === "succeeded" ? "Settings saved." : null
  }
  return saveStatus === "failed"
    ? "The settings could not be saved. Try again."
    : "These settings are not saved yet."
}

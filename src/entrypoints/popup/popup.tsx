import { startTransition, useActionState, useState } from "react"

import { SettingsStore } from "~/utils/settings/settings_store"
import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import { SettingsDraft } from "./settings_draft"
import { SettingsDraftStore } from "./settings_draft_store"

import "./popup.css"

type Save =
  | { status: "not-requested" | "succeeded" }
  | { status: "failed"; draft: SettingsDraft }

export function Popup({ storedDraft }: { storedDraft: SettingsDraft }) {
  const [draft, setDraft] = useState(storedDraft)
  const [save, saveDraft, isSaving] = useActionState<Save>(
    async () => {
      try {
        await SettingsStore.save(draft.changedSettings)
      } catch (error) {
        reportError(error)
        return { status: "failed", draft }
      }

      SettingsDraftStore.clear().catch(reportError)
      startTransition(() => setDraft(new SettingsDraft(draft.settings)))
      return { status: "succeeded" }
    },
    { status: "not-requested" }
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
      <output>{isSaving ? "Saving…" : saveMessage(draft, save)}</output>
    </form>
  )
}

function saveMessage(draft: SettingsDraft, save: Save) {
  if (!draft.hasChanges) {
    return save.status === "succeeded" ? "Settings saved." : null
  }
  return save.status === "failed" && save.draft === draft
    ? "The settings could not be saved. Try again."
    : "These settings are not saved yet."
}

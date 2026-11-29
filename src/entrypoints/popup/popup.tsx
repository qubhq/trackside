import {
  startTransition,
  useActionState,
  useState,
  type ChangeEvent
} from "react"

import { SettingsStore } from "~/utils/settings/settings_store"
import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import { SettingsDraft } from "./settings_draft"

import "./popup.css"

type PopupProps = {
  storedSettings: Settings
  storedDraft: Partial<Settings>
}

type Save = {
  storedSettings: Settings
  status: "not-requested" | "succeeded" | "failed"
}

export function Popup({ storedSettings, storedDraft }: PopupProps) {
  const [draft, setDraft] = useState(storedDraft)
  const [save, saveDraft, isSaving] = useActionState<Save>(
    async (previousSave) => {
      try {
        await SettingsStore.save(draft)
        await SettingsDraft.clear()
        startTransition(() => setDraft({}))
        return {
          storedSettings: { ...previousSave.storedSettings, ...draft },
          status: "succeeded"
        }
      } catch (error) {
        reportError(error)
        return { ...previousSave, status: "failed" }
      }
    },
    { storedSettings, status: "not-requested" }
  )

  const changeSetting = ({ target }: ChangeEvent<HTMLInputElement>) => {
    const changedDraft = { ...draft, [target.name]: target.value }
    setDraft(changedDraft)
    SettingsDraft.save(changedDraft).catch(reportError)
  }

  const settings = { ...save.storedSettings, ...draft }
  const { baseURL, youtrackToken } = settings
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
        name="baseURL"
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
        onChange={changeSetting}
      />
      <label htmlFor="youtrack_token">Insert your youtrack token</label>
      <input
        id="youtrack_token"
        name="youtrackToken"
        type="password"
        autoComplete="off"
        value={youtrackToken}
        readOnly={isSaving}
        onChange={changeSetting}
      />

      <button type="submit" disabled={isSaving}>
        Save settings
      </button>
      <output>{isSaving ? "Saving…" : saveMessage(settings, save)}</output>
    </form>
  )
}

function saveMessage(settings: Settings, { storedSettings, status }: Save) {
  const isStored =
    settings.baseURL === storedSettings.baseURL &&
    settings.youtrackToken === storedSettings.youtrackToken

  if (isStored) return status === "succeeded" ? "Settings saved." : null
  return status === "failed"
    ? "The settings could not be saved. Try again."
    : "These settings are not saved yet."
}

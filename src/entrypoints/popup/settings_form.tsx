import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import "./settings_form.css"

type SettingsFormProps = {
  settings: Settings
  message: string | null
  readOnly: boolean
  action?: () => void
  changeSetting?: (name: keyof Settings, setting: string) => void
}

export function SettingsForm({
  settings: { baseURL, youtrackToken },
  message,
  readOnly,
  action,
  changeSetting
}: SettingsFormProps) {
  const isBaseURL = BaseURL.canParse(baseURL)

  return (
    <form className="settings-form" action={action}>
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
        readOnly={readOnly}
        onChange={({ target }) => changeSetting?.("baseURL", target.value)}
      />
      <label htmlFor="youtrack_token">Insert your youtrack token</label>
      <input
        id="youtrack_token"
        type="password"
        autoComplete="off"
        value={youtrackToken}
        readOnly={readOnly}
        onChange={({ target }) =>
          changeSetting?.("youtrackToken", target.value)
        }
      />

      <button type="submit" disabled={readOnly}>
        Save settings
      </button>
      <output>{message}</output>
    </form>
  )
}

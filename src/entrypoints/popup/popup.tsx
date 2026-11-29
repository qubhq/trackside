import { useState } from "react"

import { SettingsStore } from "~/utils/settings/settings_store"
import type { Settings } from "~/utils/settings/types"

export function Popup({ storedSettings }: { storedSettings: Settings }) {
  const [settings, setSettings] = useState(storedSettings)

  const changeSetting = (name: keyof Settings, setting: string) => {
    setSettings({ ...settings, [name]: setting })
    SettingsStore.save(name, setting)
  }

  const { baseURL, youtrackToken } = settings

  const hostname = URL.parse(baseURL)?.hostname
  const tokenUrl = hostname
    ? `https://${hostname}/youtrack/users/me?tab=account-security`
    : null

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        padding: 16,
        minHeight: "30rem",
        minWidth: "20rem"
      }}>
      {tokenUrl != null && (
        <h2>
          Youtrack plugin{" "}
          <a href={tokenUrl} target="_blank">
            Get Your Token here
          </a>{" "}
        </h2>
      )}

      <label htmlFor="base_url">Youtrack base URL</label>
      <input
        onChange={(e) => changeSetting("baseURL", e.target.value)}
        id="base_url"
        value={baseURL}
      />
      <label htmlFor="youtrack_token">Insert your youtrack token</label>
      <input
        onChange={(e) => changeSetting("youtrackToken", e.target.value)}
        id="youtrack_token"
        value={youtrackToken}
      />
    </div>
  )
}

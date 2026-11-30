import { Button } from "@jetbrains/ring-ui-built/components/button/button"
import { Input, Size } from "@jetbrains/ring-ui-built/components/input/input"
import Link from "@jetbrains/ring-ui-built/components/link/link"
import Text from "@jetbrains/ring-ui-built/components/text/text"
import { type ReactNode, useId, useState } from "react"

import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import "./settings_form.css"

type ChangeSetting = (name: keyof Settings, setting: string) => void

type SettingsFormProps = {
  settings: Settings
  message: ReactNode
  readOnly: boolean
  action: () => void
  changeSetting: ChangeSetting
}

export function SettingsForm({
  settings: { baseURL, youtrackToken },
  message,
  readOnly,
  action,
  changeSetting
}: SettingsFormProps) {
  return (
    <form className="settings-form" action={action}>
      <BaseURLInput
        baseURL={baseURL}
        readOnly={readOnly}
        changeSetting={changeSetting}
      />
      <YoutrackTokenInput
        baseURL={baseURL}
        youtrackToken={youtrackToken}
        readOnly={readOnly}
        changeSetting={changeSetting}
      />
      <div className="settings-form-save">
        <Button primary type="submit" disabled={readOnly}>
          Save
        </Button>
        <output aria-label="Settings">
          {message && (
            <Text info size={Text.Size.S}>
              {message}
            </Text>
          )}
        </output>
      </div>
    </form>
  )
}

type BaseURLInputProps = {
  baseURL: string
  readOnly: boolean
  changeSetting: ChangeSetting
}

function BaseURLInput({ baseURL, readOnly, changeSetting }: BaseURLInputProps) {
  const errorId = useId()
  const error =
    baseURL === "" || BaseURL.canParse(baseURL)
      ? ""
      : "Enter an address like https://example.youtrack.cloud"
  const [isEntered, setIsEntered] = useState(error !== "")
  const isErrorShown = isEntered && error !== ""

  return (
    <Input
      label="YouTrack address"
      size={Size.FULL}
      type="url"
      placeholder="https://example.youtrack.cloud"
      inputRef={(input) => input?.setCustomValidity(error)}
      value={baseURL}
      readOnly={readOnly}
      error={isErrorShown ? <span id={errorId}>{error}</span> : null}
      aria-invalid={isErrorShown}
      aria-describedby={isErrorShown ? errorId : undefined}
      onChange={({ target }) => changeSetting("baseURL", target.value)}
      onBlur={() => setIsEntered(true)}
      onInvalid={(event) => {
        event.preventDefault()
        event.currentTarget.focus()
        setIsEntered(true)
      }}
    />
  )
}

type YoutrackTokenInputProps = {
  baseURL: string
  youtrackToken: string
  readOnly: boolean
  changeSetting: ChangeSetting
}

function YoutrackTokenInput({
  baseURL,
  youtrackToken,
  readOnly,
  changeSetting
}: YoutrackTokenInputProps) {
  const helpId = useId()

  return (
    <Input
      label="Permanent token"
      size={Size.FULL}
      type="password"
      autoComplete="off"
      value={youtrackToken}
      readOnly={readOnly}
      help={
        <span id={helpId}>
          Create a token with the YouTrack scope under{" "}
          {BaseURL.canParse(baseURL) ? (
            <Link
              href={new BaseURL(baseURL).accountSecurityURL.href}
              target="_blank"
              rel="noreferrer">
              Account Security
            </Link>
          ) : (
            "Account Security in YouTrack"
          )}
          .
        </span>
      }
      aria-describedby={helpId}
      onChange={({ target }) => changeSetting("youtrackToken", target.value)}
    />
  )
}

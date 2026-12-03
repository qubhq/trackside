import { Button } from "@jetbrains/ring-ui-built/components/button/button"
import { ControlsHeight } from "@jetbrains/ring-ui-built/components/global/configuration"
import { Input, Size } from "@jetbrains/ring-ui-built/components/input/input"
import Link from "@jetbrains/ring-ui-built/components/link/link"
import Text from "@jetbrains/ring-ui-built/components/text/text"
import { type RefObject, useEffect, useId, useRef, useState } from "react"

import { BaseURL } from "~/utils/youtrack_api/base_url"

import { ErrorMessage } from "./error_message"
import type { YoutrackSave } from "./types"
import type { YoutrackDraft } from "./youtrack_draft"

type YoutrackFormProps = {
  title: string
  draft: YoutrackDraft
  save: YoutrackSave
  saveDraft: () => void
  changeDraft: (draft: YoutrackDraft) => void
  closeDraft: () => void
}

export function YoutrackForm({
  title,
  draft,
  save,
  saveDraft,
  changeDraft,
  closeDraft
}: YoutrackFormProps) {
  const isPending = save.status === "pending"

  return (
    <form className="youtrack-card" aria-label={title} action={saveDraft}>
      <Text bold>{title}</Text>
      {draft.isOfNewYoutrack && (
        <BaseURLInput
          baseURL={draft.baseURL}
          isFocused
          readOnly={isPending}
          changeBaseURL={(baseURL) => changeDraft(draft.withBaseURL(baseURL))}
        />
      )}
      <YoutrackTokenInput
        baseURL={draft.baseURL}
        isFocused={!draft.isOfNewYoutrack}
        youtrackToken={draft.youtrackToken}
        readOnly={isPending}
        changeYoutrackToken={(youtrackToken) =>
          changeDraft(draft.withYoutrackToken(youtrackToken))
        }
      />
      <div className="youtrack-card-buttons">
        <Button
          primary
          height={ControlsHeight.S}
          type="submit"
          disabled={isPending}>
          Save
        </Button>
        <Button
          height={ControlsHeight.S}
          disabled={isPending}
          onClick={closeDraft}>
          Cancel
        </Button>
        <output aria-label="YouTrack">
          <SaveMessage draft={draft} save={save} />
        </output>
      </div>
    </form>
  )
}

function SaveMessage({
  draft,
  save
}: {
  draft: YoutrackDraft
  save: YoutrackSave
}) {
  if (save.status === "pending") {
    return (
      <Text info size={Text.Size.S}>
        Saving…
      </Text>
    )
  }

  return (
    save.status === "failed" &&
    save.draft === draft && (
      <Text size={Text.Size.S}>
        <ErrorMessage>The YouTrack could not be saved. Try again.</ErrorMessage>
      </Text>
    )
  )
}

type BaseURLInputProps = {
  baseURL: string
  isFocused: boolean
  readOnly: boolean
  changeBaseURL: (baseURL: string) => void
}

function BaseURLInput({
  baseURL,
  isFocused,
  readOnly,
  changeBaseURL
}: BaseURLInputProps) {
  const errorId = useId()
  const error = BaseURL.canParse(baseURL)
    ? ""
    : "Enter an address like https://example.youtrack.cloud"
  const [isEntered, setIsEntered] = useState(false)
  const isErrorShown = isEntered && error !== ""
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => inputRef.current?.setCustomValidity(error), [error])
  useFocus(inputRef, isFocused)

  return (
    <Input
      label="YouTrack address"
      size={Size.FULL}
      type="url"
      placeholder="https://example.youtrack.cloud"
      inputRef={inputRef}
      value={baseURL}
      readOnly={readOnly}
      error={isErrorShown ? <span id={errorId}>{error}</span> : null}
      aria-invalid={isErrorShown}
      aria-describedby={isErrorShown ? errorId : undefined}
      onChange={({ target }) => changeBaseURL(target.value)}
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
  isFocused: boolean
  youtrackToken: string
  readOnly: boolean
  changeYoutrackToken: (youtrackToken: string) => void
}

function YoutrackTokenInput({
  baseURL,
  isFocused,
  youtrackToken,
  readOnly,
  changeYoutrackToken
}: YoutrackTokenInputProps) {
  const helpId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  useFocus(inputRef, isFocused)

  return (
    <Input
      label="Permanent token"
      size={Size.FULL}
      type="password"
      autoComplete="off"
      inputRef={inputRef}
      value={youtrackToken}
      readOnly={readOnly}
      help={
        <span id={helpId}>
          Optional, for suggestions in the address bar. Create one with the
          YouTrack scope under{" "}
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
      onChange={({ target }) => changeYoutrackToken(target.value)}
    />
  )
}

function useFocus(
  inputRef: RefObject<HTMLInputElement | null>,
  isFocused: boolean
) {
  useEffect(() => {
    if (isFocused) inputRef.current?.focus()
  }, [inputRef, isFocused])
}

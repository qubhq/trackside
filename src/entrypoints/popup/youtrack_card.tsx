import { Button } from "@jetbrains/ring-ui-built/components/button/button"
import { ControlsHeight } from "@jetbrains/ring-ui-built/components/global/configuration"
import Text from "@jetbrains/ring-ui-built/components/text/text"

import type { SavedYoutrack } from "~/utils/settings/saved_youtrack"

import { ErrorMessage } from "./error_message"
import type { Connection } from "./types"
import { YoutrackCardLayout } from "./youtrack_card_layout"

const CONNECTION_ERRORS: Record<
  Exclude<Connection["status"], "connected">,
  string
> = {
  rejected: "YouTrack rejected this token.",
  not_found: "There is no YouTrack at this address.",
  failed: "The connection could not be checked."
}

type YoutrackCardProps = {
  youtrack: SavedYoutrack
  isDefault: boolean
  connection: Connection | null
  changeToken: () => void
  makeDefault: () => void
  askToRemove: () => void
}

export function YoutrackCard({
  youtrack,
  isDefault,
  connection,
  changeToken,
  makeDefault,
  askToRemove
}: YoutrackCardProps) {
  const hasToken = youtrack.youtrackToken !== ""

  return (
    <YoutrackCardLayout
      youtrack={youtrack}
      lines={
        <>
          {hasToken ? (
            <ConnectionLine connection={connection} />
          ) : (
            <Text>No token.</Text>
          )}
          <Text info size={Text.Size.S}>
            {addressBarLine(isDefault, hasToken)}
          </Text>
        </>
      }
      buttons={
        <>
          <Button height={ControlsHeight.S} onClick={changeToken}>
            {hasToken ? "Change token" : "Add token"}
          </Button>
          {!isDefault && (
            <Button height={ControlsHeight.S} onClick={makeDefault}>
              Make default
            </Button>
          )}
          <Button height={ControlsHeight.S} danger onClick={askToRemove}>
            Remove
          </Button>
        </>
      }
    />
  )
}

function ConnectionLine({ connection }: { connection: Connection | null }) {
  if (!connection) return <Text>Connecting…</Text>
  if (connection.status === "connected") {
    return <Text>Connected as {connection.user.name}.</Text>
  }

  return <ErrorMessage>{CONNECTION_ERRORS[connection.status]}</ErrorMessage>
}

function addressBarLine(isDefault: boolean, hasToken: boolean) {
  if (isDefault) {
    return hasToken
      ? "The address bar opens issues here, and suggests them."
      : "The address bar opens issues here, and suggests them only with a token."
  }

  return hasToken
    ? "The address bar suggests its issues."
    : "The address bar suggests its issues only with a token."
}

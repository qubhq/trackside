import { Button } from "@jetbrains/ring-ui-built/components/button/button"
import { ControlsHeight } from "@jetbrains/ring-ui-built/components/global/configuration"
import Text from "@jetbrains/ring-ui-built/components/text/text"

import type { SavedYoutrack } from "~/utils/settings/saved_youtrack"

import { YoutrackCardLayout } from "./youtrack_card_layout"

type YoutrackRemovalProps = {
  youtrack: SavedYoutrack
  remove: () => void
  keep: () => void
}

export function YoutrackRemoval({
  youtrack,
  remove,
  keep
}: YoutrackRemovalProps) {
  return (
    <YoutrackCardLayout
      youtrack={youtrack}
      lines={<Text>Remove this YouTrack and its token?</Text>}
      buttons={
        <>
          <Button height={ControlsHeight.S} danger onClick={remove}>
            Remove
          </Button>
          <Button height={ControlsHeight.S} onClick={keep}>
            Keep
          </Button>
        </>
      }
    />
  )
}

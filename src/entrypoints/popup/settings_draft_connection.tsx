import { Banner } from "@jetbrains/ring-ui-built/components/banner/banner"

import { Connection } from "./connection"
import { PendingConnection } from "./pending_connection"
import type { SettingsDraft } from "./settings_draft"
import type { SettingsDraftSave } from "./types"

import "./settings_draft_connection.css"

type SettingsDraftConnectionProps = {
  draft: SettingsDraft
  save: SettingsDraftSave
}

export function SettingsDraftConnection(props: SettingsDraftConnectionProps) {
  return (
    <output className="settings-draft-connection" aria-label="Connection">
      <ConnectionOfDraft {...props} />
    </output>
  )
}

function ConnectionOfDraft({ draft, save }: SettingsDraftConnectionProps) {
  if (save.status === "pending") return <PendingConnection />

  return draft.hasChanges ? (
    <Banner inline withIcon mode="grey">
      Save the settings to check the connection.
    </Banner>
  ) : (
    <Connection settings={draft.storedSettings} />
  )
}

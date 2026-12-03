import { Banner } from "@jetbrains/ring-ui-built/components/banner/banner"

import type { PageFailureRecord } from "~/utils/page_failures/page_failure_store"

import { Connection } from "./connection"
import { PageFailureBanner } from "./page_failure_banner"
import { PendingConnection } from "./pending_connection"
import type { SettingsDraft } from "./settings_draft"
import type { SettingsDraftSave } from "./types"

import "./settings_draft_connection.css"

type SettingsDraftConnectionProps = {
  draft: SettingsDraft
  save: SettingsDraftSave
  pageFailure: PageFailureRecord | null
  openSettings: () => void
}

export function SettingsDraftConnection(props: SettingsDraftConnectionProps) {
  return (
    <output className="settings-draft-connection" aria-label="Connection">
      <ConnectionOfDraft {...props} />
    </output>
  )
}

function ConnectionOfDraft({
  draft,
  save,
  pageFailure,
  openSettings
}: SettingsDraftConnectionProps) {
  if (save.status === "pending") return <PendingConnection />
  if (pageFailure) {
    return (
      <PageFailureBanner record={pageFailure} openSettings={openSettings} />
    )
  }

  return draft.hasChanges ? (
    <Banner inline withIcon mode="grey">
      Save the settings to check the connection.
    </Banner>
  ) : (
    <Connection settings={draft.storedSettings} />
  )
}

import { Banner } from "@jetbrains/ring-ui-built/components/banner/banner"
import Link from "@jetbrains/ring-ui-built/components/link/link"

import type { PageFailureRecord } from "~/utils/page_failures/page_failure_store"
import type { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import { PageFailureBanner } from "./page_failure_banner"
import type { Connection } from "./types"

import "./popup_notice.css"

type PopupNoticeProps = {
  pageFailure: PageFailureRecord | null
  youtracks: SavedYoutracks
  connectionOf: (origin: string) => Connection | null
  openSettings: () => void
}

export function PopupNotice({
  pageFailure,
  youtracks,
  connectionOf,
  openSettings
}: PopupNoticeProps) {
  return (
    <output className="popup-notice" aria-label="Connection">
      {pageFailure ? (
        <PageFailureBanner record={pageFailure} openSettings={openSettings} />
      ) : (
        <ConnectionErrorBanner
          youtracks={youtracks}
          connectionOf={connectionOf}
          openSettings={openSettings}
        />
      )}
    </output>
  )
}

type ConnectionErrorBannerProps = Omit<PopupNoticeProps, "pageFailure">

function ConnectionErrorBanner({
  youtracks,
  connectionOf,
  openSettings
}: ConnectionErrorBannerProps) {
  const settingsLink = (
    <Link pseudo onClick={openSettings}>
      Settings
    </Link>
  )

  for (const { origin } of youtracks.withTokens) {
    const { host } = new BaseURL(origin)
    const status = connectionOf(origin)?.status

    if (status === "rejected") {
      return (
        <Banner
          inline
          withIcon
          mode="error"
          title={`YouTrack rejected the token of ${host}`}>
          Create a new one, and change it in {settingsLink}.
        </Banner>
      )
    }
    if (status === "not_found") {
      return (
        <Banner
          inline
          withIcon
          mode="error"
          title={`There is no YouTrack at ${host}`}>
          Check its address, and add it again in {settingsLink}.
        </Banner>
      )
    }
  }

  return null
}

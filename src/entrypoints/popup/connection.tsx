import { Banner } from "@jetbrains/ring-ui-built/components/banner/banner"
import useSWR, { type SWRConfiguration } from "swr"

import { areSettingsComplete } from "~/utils/settings/are_settings_complete"
import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { TokenRejectedError } from "~/utils/youtrack_api/token_rejected_error"
import type { User } from "~/utils/youtrack_api/types"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"
import { YoutrackNotFoundError } from "~/utils/youtrack_api/youtrack_not_found_error"

import { PendingConnection } from "./pending_connection"

const REQUEST_WHILE_MOUNTED: SWRConfiguration = {
  shouldRetryOnError: false,
  onError: (error) => reportError(error)
}

export function Connection({ settings }: { settings: Settings }) {
  return areSettingsComplete(settings) ? (
    <RequestedConnection settings={settings} />
  ) : (
    <Banner inline withIcon mode="grey">
      Badges use your login in YouTrack. Enter an address and a token to search
      from the address bar.
    </Banner>
  )
}

function RequestedConnection({ settings }: { settings: Settings }) {
  const {
    data: user,
    error,
    isValidating
  } = useSWR<User, unknown>(settings, requestCurrentUser, REQUEST_WHILE_MOUNTED)

  if (!user && isValidating) return <PendingConnection />
  if (error !== undefined) return <ConnectionError error={error} />

  return (
    user && (
      <Banner inline withIcon mode="success">
        Connected as {user.name}.
      </Banner>
    )
  )
}

function ConnectionError({ error }: { error: unknown }) {
  if (error instanceof TokenRejectedError) {
    return (
      <Banner inline withIcon mode="error" title="YouTrack rejected this token">
        Check that it is complete, has not expired and has the YouTrack scope.
      </Banner>
    )
  }

  if (error instanceof YoutrackNotFoundError) {
    return (
      <Banner
        inline
        withIcon
        mode="error"
        title="There is no YouTrack at this address">
        Check its spelling, then save again.
      </Banner>
    )
  }

  return (
    <Banner
      inline
      withIcon
      mode="error"
      title="The connection could not be checked">
      Check the settings and your internet connection, then save again.
    </Banner>
  )
}

function requestCurrentUser({ baseURL, youtrackToken }: Settings) {
  return new YoutrackClient(new BaseURL(baseURL), youtrackToken).currentUser()
}

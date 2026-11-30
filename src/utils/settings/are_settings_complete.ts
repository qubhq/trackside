import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"

export function areSettingsComplete({ baseURL, youtrackToken }: Settings) {
  return BaseURL.canParse(baseURL) && youtrackToken !== ""
}

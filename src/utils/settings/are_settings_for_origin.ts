import { areSettingsComplete } from "~/utils/settings/are_settings_complete"
import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"

export function areSettingsForOrigin(settings: Settings, origin: string) {
  return (
    areSettingsComplete(settings) &&
    new BaseURL(settings.baseURL).origin === origin
  )
}

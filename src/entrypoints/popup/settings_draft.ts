import type { Settings } from "~/utils/settings/types"

export class SettingsDraft {
  constructor(
    readonly storedSettings: Settings,
    readonly settings = storedSettings
  ) {}

  withSetting(name: keyof Settings, setting: string) {
    return new SettingsDraft(this.storedSettings, {
      ...this.settings,
      [name]: setting
    })
  }

  withOpenYoutrack(origin: string | null) {
    const hasBaseURL =
      this.storedSettings.baseURL !== "" || this.settings.baseURL !== ""

    return origin && !hasBaseURL ? this.withSetting("baseURL", origin) : this
  }

  get changedSettings(): Partial<Settings> {
    const { baseURL, youtrackToken } = this.settings

    return {
      ...(baseURL !== this.storedSettings.baseURL && { baseURL }),
      ...(youtrackToken !== this.storedSettings.youtrackToken && {
        youtrackToken
      })
    }
  }

  get hasChanges() {
    return Object.keys(this.changedSettings).length > 0
  }

  isOfStoredSettings({ baseURL, youtrackToken }: Settings) {
    return (
      baseURL === this.storedSettings.baseURL &&
      youtrackToken === this.storedSettings.youtrackToken
    )
  }
}

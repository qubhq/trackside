import type { SavedYoutrack } from "~/utils/settings/saved_youtrack"
import { BaseURL } from "~/utils/youtrack_api/base_url"

export class YoutrackDraft {
  constructor(
    readonly savedOrigin: string | null,
    readonly baseURL: string,
    readonly youtrackToken: string
  ) {}

  static ofNewYoutrack(baseURL: string) {
    return new YoutrackDraft(null, baseURL, "")
  }

  static ofToken({ origin, youtrackToken }: SavedYoutrack) {
    return new YoutrackDraft(origin, origin, youtrackToken)
  }

  get isOfNewYoutrack() {
    return this.savedOrigin === null
  }

  get savedYoutrack(): SavedYoutrack {
    return {
      origin: new BaseURL(this.baseURL).origin,
      youtrackToken: this.youtrackToken
    }
  }

  withBaseURL(baseURL: string) {
    return new YoutrackDraft(this.savedOrigin, baseURL, this.youtrackToken)
  }

  withYoutrackToken(youtrackToken: string) {
    return new YoutrackDraft(this.savedOrigin, this.baseURL, youtrackToken)
  }
}

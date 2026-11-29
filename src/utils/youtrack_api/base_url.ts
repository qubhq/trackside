import { InvalidBaseURLError } from "~/utils/youtrack_api/invalid_base_url_error"

export class BaseURL {
  readonly origin: string

  constructor(text: string) {
    const url = BaseURL.httpsURL(text)
    if (!url) throw new InvalidBaseURLError(text)

    this.origin = url.origin
  }

  static canParse(text: string) {
    return BaseURL.httpsURL(text) !== null
  }

  issueURL(issueId: string) {
    return new URL(
      `/youtrack/api/issues/${encodeURIComponent(issueId)}`,
      this.origin
    )
  }

  avatarURL(avatarAddress: string) {
    return new URL(avatarAddress, this.origin)
  }

  get accountSecurityURL() {
    return new URL("/youtrack/users/me?tab=account-security", this.origin)
  }

  private static httpsURL(text: string) {
    const url = URL.parse(text)
    return url?.protocol === "https:" ? url : null
  }
}

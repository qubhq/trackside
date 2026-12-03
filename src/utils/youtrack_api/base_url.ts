import { MatchPattern } from "wxt/utils/match-patterns"

import { InvalidBaseURLError } from "~/utils/youtrack_api/invalid_base_url_error"
import { YOUTRACK_CLOUD_PATTERN } from "~/utils/youtrack_api/youtrack_cloud_pattern"

const youtrackCloud = new MatchPattern(YOUTRACK_CLOUD_PATTERN)

export class BaseURL {
  readonly origin: string

  constructor(text: string) {
    const url = BaseURL.youtrackCloudURL(text)
    if (!url) throw new InvalidBaseURLError(text)

    this.origin = url.origin
  }

  get host() {
    return new URL(this.origin).host
  }

  static canParse(text: string) {
    return BaseURL.youtrackCloudURL(text) !== null
  }

  issueURL(issueId: string) {
    return new URL(
      `/youtrack/api/issues/${encodeURIComponent(issueId)}`,
      this.origin
    )
  }

  issueActivitiesURL(issueId: string) {
    return new URL(`${this.issueURL(issueId).pathname}/activities`, this.origin)
  }

  sprintURL(boardId: string, sprintId: string) {
    return new URL(
      `/youtrack/api/agiles/${encodeURIComponent(boardId)}/sprints/${encodeURIComponent(sprintId)}`,
      this.origin
    )
  }

  issuePageURL(issueId: string) {
    return new URL(`/issue/${encodeURIComponent(issueId)}`, this.origin)
  }

  searchPageURL(query: string) {
    const url = new URL("/issues", this.origin)
    url.searchParams.set("q", query)
    return url
  }

  avatarURL(avatarAddress: string) {
    return new URL(avatarAddress, this.origin)
  }

  get issuesURL() {
    return new URL("/youtrack/api/issues", this.origin)
  }

  get currentUserURL() {
    return new URL("/youtrack/api/users/me", this.origin)
  }

  get accountSecurityURL() {
    return new URL("/youtrack/users/me?tab=account-security", this.origin)
  }

  private static youtrackCloudURL(text: string) {
    const url = URL.parse(text)
    // MatchPattern reads Location, which service workers do not have, unless it gets a string.
    return url && youtrackCloud.includes(url.href) ? url : null
  }
}

const ISSUE_IN_PATH = /\/issues?\/([^/]+-\d+)(?:\/|$)/

export class IssueAddress {
  static issueId(address: string) {
    const { pathname, searchParams } = new URL(address)

    return (
      searchParams.get("preview") ??
      this.issueIdInPath(pathname) ??
      searchParams.get("issue")
    )
  }

  private static issueIdInPath(pathname: string) {
    return ISSUE_IN_PATH.exec(pathname)?.[1] ?? null
  }
}

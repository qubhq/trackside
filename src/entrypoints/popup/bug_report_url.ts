import { browser } from "wxt/browser"

const NEW_ISSUE_URL = "https://github.com/qubhq/trackside/issues/new"

export function bugReportURL() {
  const url = new URL(NEW_ISSUE_URL)
  url.searchParams.set("template", "bug_report.yml")
  url.searchParams.set(
    "trackside-version",
    browser.runtime.getManifest().version
  )
  return url
}

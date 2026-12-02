import Link from "@jetbrains/ring-ui-built/components/link/link"
import Text from "@jetbrains/ring-ui-built/components/text/text"
import { browser } from "wxt/browser"

import "./credit.css"

const QUBHQ_URL = "https://qubhq.com/"
const NEW_ISSUE_URL = "https://github.com/qubhq/trackside/issues/new"

export function Credit() {
  const { version } = browser.runtime.getManifest()

  return (
    <p className="credit">
      <Text info size={Text.Size.S}>
        Version {version} · Made by{" "}
        <Link href={QUBHQ_URL} target="_blank" rel="noreferrer">
          QubHQ
        </Link>{" "}
        ·{" "}
        <Link
          href={bugReportURL(version).href}
          target="_blank"
          rel="noreferrer">
          Report a problem
        </Link>
      </Text>
    </p>
  )
}

function bugReportURL(version: string) {
  const url = new URL(NEW_ISSUE_URL)
  url.searchParams.set("template", "bug_report.yml")
  url.searchParams.set("trackside-version", version)
  return url
}

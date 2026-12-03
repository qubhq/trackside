import Link from "@jetbrains/ring-ui-built/components/link/link"
import Text from "@jetbrains/ring-ui-built/components/text/text"
import { browser } from "wxt/browser"

import { bugReportURL } from "./bug_report_url"

import "./credit.css"

const QUBHQ_URL = "https://qubhq.com/"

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
        <Link href={bugReportURL().href} target="_blank" rel="noreferrer">
          Report a problem
        </Link>
      </Text>
    </p>
  )
}

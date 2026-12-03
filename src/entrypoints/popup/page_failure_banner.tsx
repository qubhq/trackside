import { Banner } from "@jetbrains/ring-ui-built/components/banner/banner"
import Link from "@jetbrains/ring-ui-built/components/link/link"

import type { PageFailure } from "~/utils/page_failures/page_failure"
import type { PageFailureRecord } from "~/utils/page_failures/page_failure_store"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import { bugReportURL } from "./bug_report_url"

const TITLES: Record<PageFailure, string> = {
  login_rejected: "YouTrack did not take your login on this page",
  token_rejected: "YouTrack rejected your login and the token",
  request_failed: "The facts of this page could not be requested"
}

type PageFailureBannerProps = {
  record: PageFailureRecord
  openSettings: () => void
}

export function PageFailureBanner({
  record,
  openSettings
}: PageFailureBannerProps) {
  return (
    <Banner inline withIcon mode="error" title={TITLES[record.failure]}>
      <PageFailureAdvice record={record} openSettings={openSettings} />
    </Banner>
  )
}

function PageFailureAdvice({
  record: { origin, failure },
  openSettings
}: PageFailureBannerProps) {
  const settingsLink = (
    <Link pseudo onClick={openSettings}>
      Settings
    </Link>
  )

  if (failure === "login_rejected") {
    return (
      <>
        Log in to YouTrack again, or save a token for {new BaseURL(origin).host}{" "}
        in {settingsLink}.
      </>
    )
  }
  if (failure === "token_rejected") {
    return (
      <>Log in to YouTrack again, or replace the token in {settingsLink}.</>
    )
  }

  return (
    <>
      YouTrack answered with an error. If it stays,{" "}
      <Link href={bugReportURL().href} target="_blank" rel="noreferrer">
        report a problem
      </Link>
      .
    </>
  )
}

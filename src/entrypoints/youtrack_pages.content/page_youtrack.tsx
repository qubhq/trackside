import { type ReactNode, useEffect, useState } from "react"

import { SettingsChange } from "~/utils/settings/settings_change"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import { PageYoutrackContext } from "./page_youtrack_context"

type PageYoutrackProps = {
  pageOrigin: string
  children: ReactNode
}

export function PageYoutrack({ pageOrigin, children }: PageYoutrackProps) {
  const [revision, setRevision] = useState(0)
  useEffect(
    () => SettingsChange.listen(() => setRevision((latest) => latest + 1)),
    []
  )

  return (
    <PageYoutrackContext value={{ baseURL: new BaseURL(pageOrigin), revision }}>
      {children}
    </PageYoutrackContext>
  )
}

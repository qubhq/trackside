import Text from "@jetbrains/ring-ui-built/components/text/text"
import type { ReactNode } from "react"

import type { SavedYoutrack } from "~/utils/settings/saved_youtrack"
import { BaseURL } from "~/utils/youtrack_api/base_url"

type YoutrackCardLayoutProps = {
  youtrack: SavedYoutrack
  lines: ReactNode
  buttons: ReactNode
}

export function YoutrackCardLayout({
  youtrack,
  lines,
  buttons
}: YoutrackCardLayoutProps) {
  const { host } = new BaseURL(youtrack.origin)

  return (
    <article className="youtrack-card" aria-label={host}>
      <Text bold>{host}</Text>
      <div className="youtrack-card-lines">{lines}</div>
      <div className="youtrack-card-buttons">{buttons}</div>
    </article>
  )
}

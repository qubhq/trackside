import { useEffect, useState } from "react"

import { IssueHeadings } from "./issue_headings"

export function useIssueHeadings(view: Element) {
  const [headings, setHeadings] = useState(() => IssueHeadings.of(view))

  useEffect(() => {
    const followView = () => {
      const headingsInView = IssueHeadings.of(view)
      setHeadings((shown) =>
        headingsInView.equals(shown) ? shown : headingsInView
      )
    }
    const viewObserver = new MutationObserver(followView)
    viewObserver.observe(view, {
      characterData: true,
      childList: true,
      subtree: true
    })
    followView()

    return () => viewObserver.disconnect()
  }, [view])

  return headings
}

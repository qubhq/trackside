import { useLayoutEffect, useState } from "react"

import { IssueCentering } from "./issue_centering"

export function useMarginRoom(list: Element | null, issue: HTMLElement | null) {
  const [hasRoom, setHasRoom] = useState(false)

  useLayoutEffect(
    () =>
      list && issue
        ? new IssueCentering(issue, list).follow(setHasRoom)
        : undefined,
    [list, issue]
  )

  return Boolean(list && issue) && hasRoom
}

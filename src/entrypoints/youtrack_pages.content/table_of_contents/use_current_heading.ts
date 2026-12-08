import { useSyncExternalStore } from "react"

import type { Heading } from "./heading"

export function useCurrentHeading(headings: readonly Heading[]) {
  return useSyncExternalStore(followScroll, () =>
    headings.findLastIndex((heading) => heading.isReached())
  )
}

function followScroll(onScroll: () => void) {
  const options = { capture: true, passive: true }
  document.addEventListener("scroll", onScroll, options)
  window.addEventListener("resize", onScroll)

  return () => {
    document.removeEventListener("scroll", onScroll, options)
    window.removeEventListener("resize", onScroll)
  }
}

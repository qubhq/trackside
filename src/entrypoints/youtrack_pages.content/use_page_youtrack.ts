import { use } from "react"

import { PageYoutrackContext } from "./page_youtrack_context"

export function usePageYoutrack() {
  const pageYoutrack = use(PageYoutrackContext)
  if (!pageYoutrack) {
    throw new Error("usePageYoutrack is called outside of PageYoutrack")
  }

  return pageYoutrack
}

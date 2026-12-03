import { useEffect, useState } from "react"

import {
  type PageFailureRecord,
  PageFailureStore
} from "~/utils/page_failures/page_failure_store"

import type { OpenYoutrackTab } from "./types"

export function usePageFailure(openYoutrack: OpenYoutrackTab | null) {
  const [record, setRecord] = useState<PageFailureRecord | null>(null)
  useEffect(
    () =>
      openYoutrack
        ? PageFailureStore.watch(openYoutrack.id, setRecord)
        : undefined,
    [openYoutrack]
  )

  return record && record.origin === openYoutrack?.origin ? record : null
}

import { useLayoutEffect, useState } from "react"

export function useMarginRoom(
  margin: Element | null,
  row: Element | undefined,
  page: Element | null | undefined
) {
  const [hasRoom, setHasRoom] = useState(false)

  useLayoutEffect(() => {
    if (!margin || !row || !page) return undefined

    const measure = () =>
      setHasRoom(
        margin.getBoundingClientRect().left >= page.getBoundingClientRect().left
      )
    const layoutObserver = new ResizeObserver(measure)
    layoutObserver.observe(page)
    layoutObserver.observe(row)
    measure()

    return () => layoutObserver.disconnect()
  }, [margin, row, page])

  return Boolean(margin && row && page) && hasRoom
}

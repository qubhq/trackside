import { use } from "react"

import { ConnectedPageContext } from "./connected_page_context"

export function useConnectedPage() {
  const connectedPage = use(ConnectedPageContext)
  if (!connectedPage) {
    throw new Error("useConnectedPage is called outside of ConnectedPage")
  }

  return connectedPage
}

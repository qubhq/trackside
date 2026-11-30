import { type ReactNode, useEffect, useState } from "react"

import { BaseURL } from "~/utils/youtrack_api/base_url"

import { ConnectedPageContext } from "./connected_page_context"
import { PageConnection } from "./page_connection"

type ConnectedPageProps = {
  pageOrigin: string
  children: ReactNode
}

export function ConnectedPage({ pageOrigin, children }: ConnectedPageProps) {
  const [connection, setConnection] = useState({
    isConnected: false,
    revision: 0
  })
  useEffect(() => PageConnection.watch(setConnection), [])

  if (!connection.isConnected) return null

  const { revision } = connection

  return (
    <ConnectedPageContext
      value={{ baseURL: new BaseURL(pageOrigin), revision }}>
      {children}
    </ConnectedPageContext>
  )
}

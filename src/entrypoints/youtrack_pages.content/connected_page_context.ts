import { createContext } from "react"

import type { BaseURL } from "~/utils/youtrack_api/base_url"

type ConnectedPage = { baseURL: BaseURL; revision: number }

export const ConnectedPageContext = createContext<ConnectedPage | null>(null)

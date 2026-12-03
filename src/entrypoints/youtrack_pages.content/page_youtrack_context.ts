import { createContext } from "react"

import type { BaseURL } from "~/utils/youtrack_api/base_url"

type PageYoutrack = { baseURL: BaseURL; revision: number }

export const PageYoutrackContext = createContext<PageYoutrack | null>(null)

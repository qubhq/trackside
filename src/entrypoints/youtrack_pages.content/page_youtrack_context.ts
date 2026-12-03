import { createContext } from "react"

import type { PageRequest } from "~/utils/page_requests/page_request"
import type { BaseURL } from "~/utils/youtrack_api/base_url"

export type PageYoutrack = {
  baseURL: BaseURL
  revision: number
  request: <Params, Answer>(
    pageRequest: PageRequest<Params, Answer>,
    params: Params
  ) => Promise<Answer>
}

export const PageYoutrackContext = createContext<PageYoutrack | null>(null)

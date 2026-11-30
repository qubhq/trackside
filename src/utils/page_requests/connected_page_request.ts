import * as z from "zod/mini"

import { PageRequest } from "./page_request"

export const CONNECTED_PAGE_REQUEST = new PageRequest<
  Record<string, never>,
  boolean
>("connected_page", z.record(z.string(), z.never()))

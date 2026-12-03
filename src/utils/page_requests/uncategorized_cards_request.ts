import * as z from "zod/mini"

import type { Board, UncategorizedCard } from "~/utils/youtrack_api/types"

import { PageRequest } from "./page_request"

const ENTITY_ID = /^\d+-\d+$/
const SPRINT_ID = /^(?:\d+-\d+|current)$/

export const UNCATEGORIZED_CARDS_REQUEST = new PageRequest<
  Board,
  UncategorizedCard[]
>(
  "uncategorized_cards",
  z.object({
    boardId: z.string().check(z.regex(ENTITY_ID)),
    sprintId: z.string().check(z.regex(SPRINT_ID)),
    filter: z.string()
  }),
  (client, board) => client.uncategorizedCards(board)
)

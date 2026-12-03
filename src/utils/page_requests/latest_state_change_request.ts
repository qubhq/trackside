import * as z from "zod/mini"

import { ISSUE_ID } from "~/utils/youtrack_api/issue_id"
import type { StateChange } from "~/utils/youtrack_api/types"

import { PageRequest } from "./page_request"

export const LATEST_STATE_CHANGE_REQUEST = new PageRequest<
  { issueId: string },
  StateChange | null
>(
  "latest_state_change",
  z.object({ issueId: z.string().check(z.regex(ISSUE_ID)) }),
  (client, { issueId }) => client.latestStateChange(issueId)
)

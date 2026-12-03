import * as z from "zod/mini"

import { ISSUE_ID } from "~/utils/youtrack_api/issue_id"
import type { Subtask } from "~/utils/youtrack_api/types"

import { PageRequest } from "./page_request"

export const SUBTASKS_REQUEST = new PageRequest<{ issueId: string }, Subtask[]>(
  "subtasks",
  z.object({ issueId: z.string().check(z.regex(ISSUE_ID)) }),
  (client, { issueId }) => client.subtasks(issueId)
)

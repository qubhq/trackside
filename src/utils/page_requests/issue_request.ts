import * as z from "zod/mini"

import { ISSUE_ID } from "~/utils/youtrack_api/issue_id"
import type { Issue } from "~/utils/youtrack_api/types"

import { PageRequest } from "./page_request"

export const ISSUE_REQUEST = new PageRequest<{ issueId: string }, Issue>(
  "issue",
  z.object({ issueId: z.string().check(z.regex(ISSUE_ID)) }),
  (client, { issueId }) => client.issue(issueId)
)

import { expect, test } from "vitest"

import type { PageFailure } from "~/utils/page_failures/page_failure"
import { PageRequestError } from "~/utils/page_requests/page_request_error"
import { PageRequestFailure } from "~/utils/page_requests/page_request_failure"
import { IssueRequestError } from "~/utils/youtrack_api/issue_request_error"
import { IssueResponseError } from "~/utils/youtrack_api/issue_response_error"
import { StateHistoryRequestError } from "~/utils/youtrack_api/state_history_request_error"
import { UncategorizedCardsRequestError } from "~/utils/youtrack_api/uncategorized_cards_request_error"
import { YoutrackUnreachableError } from "~/utils/youtrack_api/youtrack_unreachable_error"

test.each<[string, unknown, PageFailure | null]>([
  [
    "a request that YouTrack fails",
    new IssueRequestError("PROJ-1", 500),
    "request_failed"
  ],
  [
    "an answer that cannot be read",
    new IssueResponseError("PROJ-1", new Error("unreadable")),
    "request_failed"
  ],
  [
    "a board that fails",
    new UncategorizedCardsRequestError("153-1", 400),
    "request_failed"
  ],
  ["an issue that is not found", new IssueRequestError("PROJ-1", 404), null],
  [
    "a history that may not be read",
    new StateHistoryRequestError("PROJ-1", 403),
    null
  ],
  [
    "a YouTrack that cannot be reached",
    new YoutrackUnreachableError("https://first.youtrack.cloud", null),
    null
  ],
  [
    "an answer of the service worker",
    new PageRequestError("rejected", "token_rejected"),
    "token_rejected"
  ],
  [
    "an answer of the service worker that is no failure of the page",
    new PageRequestError("expired", null),
    null
  ]
])("takes %s for the page failure %s", (_, error, failure) => {
  expect(PageRequestFailure.ofError(error)).toBe(failure)
})

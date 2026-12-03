import { beforeEach, expect, test, vi } from "vitest"

import { PageFailureTracker } from "~/entrypoints/youtrack_pages.content/page_failure_tracker"
import { PageFailureReport } from "~/utils/page_failures/page_failure_report"
import { PageRequestError } from "~/utils/page_requests/page_request_error"
import { IssueRequestError } from "~/utils/youtrack_api/issue_request_error"
import { StateHistoryRequestError } from "~/utils/youtrack_api/state_history_request_error"
import { YoutrackUnreachableError } from "~/utils/youtrack_api/youtrack_unreachable_error"

const LOGIN_REJECTED = new PageRequestError("rejected", "login_rejected")
const HISTORY_FAILED = new StateHistoryRequestError("PROJ-1", 500)

let tracker: PageFailureTracker
let report: ReturnType<typeof vi.fn>

beforeEach(() => {
  tracker = new PageFailureTracker()
  report = vi.spyOn(PageFailureReport, "send").mockReturnValue()
})

test("passes on the answer and the error of a request", async () => {
  await expect(tracker.track("issue", Promise.resolve("answer"))).resolves.toBe(
    "answer"
  )
  await expect(
    tracker.track("issue", Promise.reject(LOGIN_REJECTED))
  ).rejects.toBe(LOGIN_REJECTED)
})

test("reports a failure of the login once, however many requests fail", async () => {
  await fail("issue", LOGIN_REJECTED)
  await fail("issue", LOGIN_REJECTED)
  await fail("subtasks", LOGIN_REJECTED)

  expect(report.mock.calls).toEqual([["login_rejected"]])
})

test("reports that the page works again when any request succeeds after a failure of the login", async () => {
  await fail("issue", LOGIN_REJECTED)

  await succeed("subtasks")

  expect(report.mock.calls).toEqual([["login_rejected"], [null]])
})

test("reports a failed request until the same request succeeds", async () => {
  await fail("latest_state_change", HISTORY_FAILED)
  await succeed("issue")
  expect(report.mock.calls).toEqual([["request_failed"]])

  await succeed("latest_state_change")

  expect(report.mock.calls).toEqual([["request_failed"], [null]])
})

test("reports a failure of the login over a failed request, and the failed request after it", async () => {
  await fail("latest_state_change", HISTORY_FAILED)
  await fail("issue", LOGIN_REJECTED)

  await succeed("issue")

  expect(report.mock.calls).toEqual([
    ["request_failed"],
    ["login_rejected"],
    ["request_failed"]
  ])
})

test.each([
  ["an issue that is not found", new IssueRequestError("PROJ-1", 404)],
  [
    "a YouTrack that cannot be reached",
    new YoutrackUnreachableError("https://first.youtrack.cloud", null)
  ],
  ["an expired login without a token", new PageRequestError("expired", null)]
])("reports nothing for %s", async (_, error) => {
  await fail("issue", error)

  expect(report).not.toHaveBeenCalled()
})

function succeed(requestName: string) {
  return tracker.track(requestName, Promise.resolve(null))
}

async function fail(requestName: string, error: Error) {
  await tracker.track(requestName, Promise.reject(error)).catch(() => null)
}

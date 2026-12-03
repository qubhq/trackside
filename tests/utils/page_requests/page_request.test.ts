import { beforeEach, expect, test, vi } from "vitest"
import { browser } from "wxt/browser"
import * as z from "zod/mini"

import type { PageFailure } from "~/utils/page_failures/page_failure"
import { PageNotConnectedError } from "~/utils/page_requests/page_not_connected_error"
import { PageRequest } from "~/utils/page_requests/page_request"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { IssueRequestError } from "~/utils/youtrack_api/issue_request_error"
import { TokenRejectedError } from "~/utils/youtrack_api/token_rejected_error"
import type { Issue } from "~/utils/youtrack_api/types"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"
import { YoutrackUnreachableError } from "~/utils/youtrack_api/youtrack_unreachable_error"

import { FakeMessages } from "../../support/fake_messages"
import { FakePageLogin } from "../../support/fake_page_login"
import { FakeYoutrack } from "../../support/fake_youtrack"

const ORIGIN = "https://first.youtrack.cloud"
const BASE_URL = new BaseURL(ORIGIN)

const schema = z.object({ text: z.string().check(z.maxLength(5)) })
const askWithRejectedLogin = () => Promise.reject(new TokenRejectedError())
const firstRequest = new PageRequest<{ text: string }, string>(
  "first",
  schema,
  askWithRejectedLogin
)
const secondRequest = new PageRequest<{ text: string }, string>(
  "second",
  schema,
  askWithRejectedLogin
)
const issueRequest = new PageRequest<{ issueId: string }, Issue>(
  "issue",
  z.object({ issueId: z.string() }),
  (client, { issueId }) => client.issue(issueId)
)

let youtrack: FakeYoutrack

beforeEach(() => {
  FakeMessages.sendFrom(ORIGIN)
  youtrack = new FakeYoutrack(ORIGIN, { "PROJ-1": { customFields: [] } })
  vi.stubGlobal("fetch", youtrack.fetch)
})

test("is asked with the login of the page", async () => {
  FakePageLogin.signIn("page-token")

  expect(
    await issueRequest.send(BASE_URL, { issueId: "PROJ-1" })
  ).toMatchObject({ id: "PROJ-1" })
  expect(youtrack.receivedRequests).toEqual([
    { issueId: "PROJ-1", authorization: "Bearer page-token" }
  ])
})

test.each([
  ["nothing of YouTrack is stored", () => undefined],
  ["YouTrack is signed out", () => FakePageLogin.signOut()]
])("is asked as a guest when %s", async (_, storeLogin) => {
  storeLogin()

  await issueRequest.send(BASE_URL, { issueId: "PROJ-1" })

  expect(youtrack.receivedRequests).toEqual([
    { issueId: "PROJ-1", authorization: null }
  ])
})

test.each([
  [
    "YouTrack rejects the login of the page",
    () => {
      FakePageLogin.signIn("page-token")
      youtrack.rejectToken("page-token")
    },
    ["Bearer page-token", "Bearer saved-token"]
  ],
  [
    "YouTrack rejects a guest",
    () => youtrack.rejectToken(null),
    [null, "Bearer saved-token"]
  ],
  [
    "the login of the page has expired",
    () => FakePageLogin.signIn("page-token", { expiresIn: 0 }),
    ["Bearer saved-token"]
  ],
  [
    "the login of the page cannot be read",
    () => FakePageLogin.storeToken("{"),
    ["Bearer saved-token"]
  ]
])(
  "is answered with the saved token where it is listened for when %s",
  async (_, failLogin, authorizations) => {
    issueRequest.listen(
      (params) =>
        issueRequest.ask(new YoutrackClient(BASE_URL, "saved-token"), params),
      reportError
    )
    failLogin()

    expect(
      await issueRequest.send(BASE_URL, { issueId: "PROJ-1" })
    ).toMatchObject({ id: "PROJ-1" })
    expect(
      youtrack.receivedRequests.map(({ authorization }) => authorization)
    ).toEqual(authorizations)
  }
)

test.each<[string, string, PageFailure | null, () => void, Error]>([
  [
    "rejected",
    "no token is saved",
    "login_rejected",
    rejectLogin,
    new PageNotConnectedError(ORIGIN)
  ],
  [
    "unreadable",
    "no token is saved",
    "login_rejected",
    () => FakePageLogin.storeToken("{"),
    new PageNotConnectedError(ORIGIN)
  ],
  [
    "expired",
    "no token is saved",
    null,
    expireLogin,
    new PageNotConnectedError(ORIGIN)
  ],
  [
    "rejected",
    "YouTrack rejects the token",
    "token_rejected",
    rejectLogin,
    new TokenRejectedError()
  ],
  [
    "expired",
    "YouTrack rejects the token",
    "token_rejected",
    expireLogin,
    new TokenRejectedError()
  ],
  [
    "rejected",
    "YouTrack fails",
    "request_failed",
    rejectLogin,
    new IssueRequestError("PROJ-1", 500)
  ],
  [
    "rejected",
    "the issue cannot be read",
    null,
    rejectLogin,
    new IssueRequestError("PROJ-1", 404)
  ],
  [
    "rejected",
    "YouTrack cannot be reached",
    null,
    rejectLogin,
    new YoutrackUnreachableError(ORIGIN, new TypeError("Failed to fetch"))
  ]
])(
  "fails, where the login of the page is %s and the answer is that %s, with the page failure %s",
  async (_, __, failure, failLogin, answerError) => {
    issueRequest.listen(
      () => Promise.reject(answerError),
      () => undefined
    )
    failLogin()

    await expect(
      issueRequest.send(BASE_URL, { issueId: "PROJ-1" })
    ).rejects.toMatchObject({ name: "PageRequestError", failure })
  }
)

test("fails without being sent on when YouTrack fails otherwise", async () => {
  const answerRequest = vi.fn<() => Promise<Issue>>()
  issueRequest.listen(answerRequest, reportError)
  FakePageLogin.signIn("page-token")

  await expect(
    issueRequest.send(BASE_URL, { issueId: "PROJ-404" })
  ).rejects.toMatchObject({ name: "IssueRequestError" })
  expect(answerRequest).not.toHaveBeenCalled()
})

test("is answered with the params and the origin of the page", async () => {
  firstRequest.listen(
    async ({ text }, pageOrigin) => `${text} of ${pageOrigin}`,
    reportError
  )

  expect(await firstRequest.send(BASE_URL, { text: "first" })).toBe(
    `first of ${ORIGIN}`
  )
})

test("is answered by who listens for it", async () => {
  firstRequest.listen(async () => "first answer", reportError)
  secondRequest.listen(async () => "second answer", reportError)

  expect(await secondRequest.send(BASE_URL, { text: "" })).toBe("second answer")
})

test("has no origin when the sender has none", async () => {
  FakeMessages.sendFrom(undefined)
  firstRequest.listen(async (_, pageOrigin) => pageOrigin, reportError)

  expect(await firstRequest.send(BASE_URL, { text: "" })).toBe("")
})

test("fails with the message of the error, which is reported once where it is answered", async () => {
  const answerError = new Error("first error")
  const onError = vi.fn()
  firstRequest.listen(() => Promise.reject(answerError), onError)

  await expect(firstRequest.send(BASE_URL, { text: "" })).rejects.toMatchObject(
    { name: "PageRequestError", message: "first error" }
  )
  expect(onError).toHaveBeenCalledExactlyOnceWith(answerError)
})

test("asks nothing with params that it does not take", async () => {
  const ask = vi.fn(askWithRejectedLogin)
  const answerRequest = vi.fn(async () => "answer")
  const request = new PageRequest<{ text: string }, string>(
    "first",
    schema,
    ask
  )
  request.listen(answerRequest, reportError)

  await expect(request.send(BASE_URL, { text: "too long" })).rejects.toThrow(
    "too_big"
  )
  expect(ask).not.toHaveBeenCalled()
  expect(answerRequest).not.toHaveBeenCalled()
})

test("is not answered where it is listened for with params that it does not take", async () => {
  const answerRequest = vi.fn(async () => "answer")
  const onError = vi.fn()
  firstRequest.listen(answerRequest, onError)

  await expect(
    browser.runtime.sendMessage({
      pageRequest: "first",
      params: { text: "too long" }
    })
  ).resolves.toMatchObject({ status: "failed" })
  expect(answerRequest).not.toHaveBeenCalled()
  expect(onError).toHaveBeenCalledOnce()
})

test("fails when nothing listens for it", async () => {
  secondRequest.listen(async () => "answer", reportError)

  await expect(firstRequest.send(BASE_URL, { text: "" })).rejects.toThrow(
    'Nothing answered the page request "first"'
  )
})

function rejectLogin() {
  FakePageLogin.signIn("page-token")
  youtrack.rejectToken("page-token")
}

function expireLogin() {
  FakePageLogin.signIn("page-token", { expiresIn: 0 })
}

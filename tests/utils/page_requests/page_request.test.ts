import { beforeEach, expect, test, vi } from "vitest"
import * as z from "zod/mini"

import { PageRequest } from "~/utils/page_requests/page_request"

import { FakeMessages } from "../../support/fake_messages"

const ORIGIN = "https://first.youtrack.cloud"

const schema = z.object({ text: z.string().check(z.maxLength(5)) })
const firstRequest = new PageRequest<{ text: string }, string>("first", schema)
const secondRequest = new PageRequest<{ text: string }, string>(
  "second",
  schema
)

beforeEach(() => FakeMessages.sendFrom(ORIGIN))

test("is answered with the params and the origin of the page", async () => {
  firstRequest.listen(
    async ({ text }, pageOrigin) => `${text} of ${pageOrigin}`,
    reportError
  )

  expect(await firstRequest.send({ text: "first" })).toBe(`first of ${ORIGIN}`)
})

test("is answered by who listens for it", async () => {
  firstRequest.listen(async () => "first answer", reportError)
  secondRequest.listen(async () => "second answer", reportError)

  expect(await secondRequest.send({ text: "" })).toBe("second answer")
})

test("has no origin when the sender has none", async () => {
  FakeMessages.sendFrom(undefined)
  firstRequest.listen(async (_, pageOrigin) => pageOrigin, reportError)

  expect(await firstRequest.send({ text: "" })).toBe("")
})

test("fails with the message of the error, which is reported once where it is answered", async () => {
  const answerError = new Error("first error")
  const onError = vi.fn()
  firstRequest.listen(() => Promise.reject(answerError), onError)

  await expect(firstRequest.send({ text: "" })).rejects.toMatchObject({
    name: "PageRequestError",
    message: "first error"
  })
  expect(onError).toHaveBeenCalledExactlyOnceWith(answerError)
})

test("is not answered when its params are none that it takes", async () => {
  const answerRequest = vi.fn(async () => "answer")
  const onError = vi.fn()
  firstRequest.listen(answerRequest, onError)

  await expect(firstRequest.send({ text: "too long" })).rejects.toMatchObject({
    name: "PageRequestError"
  })
  expect(answerRequest).not.toHaveBeenCalled()
  expect(onError).toHaveBeenCalledOnce()
})

test("fails when nothing listens for it", async () => {
  secondRequest.listen(async () => "answer", reportError)

  await expect(firstRequest.send({ text: "" })).rejects.toThrow(
    'Nothing answered the page request "first"'
  )
})

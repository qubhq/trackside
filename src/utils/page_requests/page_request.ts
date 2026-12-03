import { browser } from "wxt/browser"
import * as z from "zod/mini"

import type { BaseURL } from "~/utils/youtrack_api/base_url"
import type { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import { PageLogin } from "./page_login"
import { PageRequestError } from "./page_request_error"
import { PageRequestFailure } from "./page_request_failure"
import { type RequestErrorKind, requestErrorKind } from "./request_error_kind"
import { UnansweredPageRequestError } from "./unanswered_page_request_error"

const messageSchema = z.object({ pageRequest: z.string(), params: z.unknown() })

type Response<Answer> =
  | { status: "succeeded"; answer: Answer }
  | { status: "failed"; message: string; kind: RequestErrorKind }

type Ask<Params, Answer> = (
  client: YoutrackClient,
  params: Params
) => Promise<Answer>

type AnswerRequest<Params, Answer> = (
  params: Params,
  pageOrigin: string
) => Promise<Answer>

export class PageRequest<Params, Answer> {
  constructor(
    readonly name: string,
    private readonly paramsSchema: z.ZodMiniType<Params>,
    readonly ask: Ask<Params, Answer>
  ) {}

  async send(baseURL: BaseURL, params: Params) {
    try {
      return await this.ask(
        PageLogin.client(baseURL),
        this.paramsSchema.parse(params)
      )
    } catch (error) {
      if (!PageLogin.isFailure(error)) throw error

      return this.sendToServiceWorker(params, error)
    }
  }

  listen(
    answerRequest: AnswerRequest<Params, Answer>,
    onError: (error: unknown) => void
  ) {
    browser.runtime.onMessage.addListener(
      (message: unknown, { origin = "" }, sendResponse) => {
        const { data } = messageSchema.safeParse(message)
        if (data?.pageRequest !== this.name) return false

        this.response(data.params, origin, answerRequest, onError).then(
          sendResponse,
          reportError
        )
        return true
      }
    )
  }

  private async sendToServiceWorker(params: Params, loginError: unknown) {
    const response = await browser.runtime.sendMessage<
      unknown,
      Response<Answer> | undefined
    >({ pageRequest: this.name, params })

    if (!response) throw new UnansweredPageRequestError(this.name)
    if (response.status === "failed") {
      throw new PageRequestError(
        response.message,
        PageRequestFailure.ofKind(response.kind, loginError)
      )
    }

    return response.answer
  }

  private async response(
    params: unknown,
    pageOrigin: string,
    answerRequest: AnswerRequest<Params, Answer>,
    onError: (error: unknown) => void
  ): Promise<Response<Answer>> {
    try {
      const answer = await answerRequest(
        this.paramsSchema.parse(params),
        pageOrigin
      )
      return { status: "succeeded", answer }
    } catch (error) {
      onError(error)
      const message = error instanceof Error ? error.message : String(error)
      return { status: "failed", message, kind: requestErrorKind(error) }
    }
  }
}

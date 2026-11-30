import { browser } from "wxt/browser"
import * as z from "zod/mini"

import { PageRequestError } from "./page_request_error"
import { UnansweredPageRequestError } from "./unanswered_page_request_error"

const messageSchema = z.object({ pageRequest: z.string(), params: z.unknown() })

type Response<Answer> =
  | { status: "succeeded"; answer: Answer }
  | { status: "failed"; message: string }

type AnswerRequest<Params, Answer> = (
  params: Params,
  pageOrigin: string
) => Promise<Answer>

export class PageRequest<Params, Answer> {
  constructor(
    private readonly name: string,
    private readonly paramsSchema: z.ZodMiniType<Params>
  ) {}

  async send(params: Params) {
    const response = await browser.runtime.sendMessage<
      unknown,
      Response<Answer> | undefined
    >({ pageRequest: this.name, params })

    if (!response) throw new UnansweredPageRequestError(this.name)
    if (response.status === "failed") {
      throw new PageRequestError(response.message)
    }

    return response.answer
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
      return { status: "failed", message }
    }
  }
}

import { browser } from "wxt/browser"
import * as z from "zod/mini"

import { type PageFailure, pageFailureSchema } from "./page_failure"

type Reporter = { tabId: number; origin: string }

const messageSchema = z.object({ pageFailure: z.nullable(pageFailureSchema) })

export class PageFailureReport {
  static send(failure: PageFailure | null) {
    browser.runtime.sendMessage({ pageFailure: failure }).catch(reportError)
  }

  static listen(
    onReport: (failure: PageFailure | null, reporter: Reporter) => void
  ) {
    browser.runtime.onMessage.addListener((message: unknown, sender) => {
      const { data } = messageSchema.safeParse(message)
      const tabId = sender.tab?.id
      if (data && tabId !== undefined && sender.origin) {
        onReport(data.pageFailure, { tabId, origin: sender.origin })
      }
    })
  }
}

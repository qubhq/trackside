import { ISSUE_REQUEST } from "~/utils/page_requests/issue_request"
import { LATEST_STATE_CHANGE_REQUEST } from "~/utils/page_requests/latest_state_change_request"
import { PageNotConnectedError } from "~/utils/page_requests/page_not_connected_error"
import type { PageRequest } from "~/utils/page_requests/page_request"
import { SUBTASKS_REQUEST } from "~/utils/page_requests/subtasks_request"
import { UNCATEGORIZED_CARDS_REQUEST } from "~/utils/page_requests/uncategorized_cards_request"
import { areSettingsForOrigin } from "~/utils/settings/are_settings_for_origin"
import { SettingsStore } from "~/utils/settings/settings_store"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

export class PageRequests {
  constructor(private readonly reportRequestError: (error: unknown) => void) {}

  listen() {
    this.answerWithToken(ISSUE_REQUEST)
    this.answerWithToken(LATEST_STATE_CHANGE_REQUEST)
    this.answerWithToken(SUBTASKS_REQUEST)
    this.answerWithToken(UNCATEGORIZED_CARDS_REQUEST)
  }

  private answerWithToken<Params, Answer>(
    request: PageRequest<Params, Answer>
  ) {
    request.listen(
      async (params, pageOrigin) =>
        request.ask(await this.clientForPage(pageOrigin), params),
      (error) => {
        if (!(error instanceof PageNotConnectedError)) {
          this.reportRequestError(error)
        }
      }
    )
  }

  private async clientForPage(pageOrigin: string) {
    const settings = await SettingsStore.read()
    if (!areSettingsForOrigin(settings, pageOrigin)) {
      throw new PageNotConnectedError(pageOrigin)
    }

    return new YoutrackClient(
      new BaseURL(settings.baseURL),
      settings.youtrackToken
    )
  }
}

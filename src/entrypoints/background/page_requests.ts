import { CONNECTED_PAGE_REQUEST } from "~/utils/page_requests/connected_page_request"
import { ISSUE_REQUEST } from "~/utils/page_requests/issue_request"
import { LATEST_STATE_CHANGE_REQUEST } from "~/utils/page_requests/latest_state_change_request"
import type { PageRequest } from "~/utils/page_requests/page_request"
import { SUBTASKS_REQUEST } from "~/utils/page_requests/subtasks_request"
import { UNCATEGORIZED_CARDS_REQUEST } from "~/utils/page_requests/uncategorized_cards_request"
import { areSettingsForOrigin } from "~/utils/settings/are_settings_for_origin"
import { SettingsStore } from "~/utils/settings/settings_store"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import { PageNotConnectedError } from "./page_not_connected_error"

export class PageRequests {
  constructor(private readonly reportRequestError: (error: unknown) => void) {}

  listen() {
    CONNECTED_PAGE_REQUEST.listen(
      (_, pageOrigin) => this.isConnected(pageOrigin),
      this.reportRequestError
    )
    this.answerConnectedPage(ISSUE_REQUEST, (client, { issueId }) =>
      client.issue(issueId)
    )
    this.answerConnectedPage(LATEST_STATE_CHANGE_REQUEST, (client, params) =>
      client.latestStateChange(params.issueId)
    )
    this.answerConnectedPage(SUBTASKS_REQUEST, (client, { issueId }) =>
      client.subtasks(issueId)
    )
    this.answerConnectedPage(UNCATEGORIZED_CARDS_REQUEST, (client, board) =>
      client.uncategorizedCards(board)
    )
  }

  private answerConnectedPage<Params, Answer>(
    request: PageRequest<Params, Answer>,
    answerRequest: (client: YoutrackClient, params: Params) => Promise<Answer>
  ) {
    request.listen(
      async (params, pageOrigin) =>
        answerRequest(await this.clientForPage(pageOrigin), params),
      this.reportRequestError
    )
  }

  private async isConnected(pageOrigin: string) {
    return areSettingsForOrigin(await SettingsStore.read(), pageOrigin)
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

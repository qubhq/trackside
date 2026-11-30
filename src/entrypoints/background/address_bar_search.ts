import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { InvalidQueryError } from "~/utils/youtrack_api/invalid_query_error"
import { ISSUE_ID } from "~/utils/youtrack_api/issue_id"
import type { FoundIssue } from "~/utils/youtrack_api/types"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

const SUGGESTION_COUNT = 5
const CONTROL_CHARACTERS = /\p{Cc}/gu
const XML_SEPARATORS = /[&<>"']/g

export class AddressBarSearch {
  private readonly baseURL: BaseURL
  private readonly client: YoutrackClient

  constructor({ baseURL, youtrackToken }: Settings) {
    this.baseURL = new BaseURL(baseURL)
    this.client = new YoutrackClient(this.baseURL, youtrackToken)
  }

  pageURL(text: string) {
    const query = text.trim()

    return ISSUE_ID.test(query)
      ? this.baseURL.issuePageURL(query)
      : this.baseURL.searchPageURL(query)
  }

  async suggestions(text: string) {
    const foundIssues = await this.foundIssues(text.trim())

    return foundIssues.map((foundIssue) => ({
      content: foundIssue.issueId,
      description: this.description(foundIssue)
    }))
  }

  private async foundIssues(query: string) {
    if (query === "") return []

    try {
      return await this.client.issuesForQuery(query, SUGGESTION_COUNT)
    } catch (error) {
      if (error instanceof InvalidQueryError) return []
      throw error
    }
  }

  private description({ issueId, summary }: FoundIssue) {
    const url = `<url>${this.escaped(issueId)}</url>`

    return summary ? `${url} ${this.escaped(summary)}` : url
  }

  private escaped(text: string) {
    return text
      .replace(CONTROL_CHARACTERS, " ")
      .replace(XML_SEPARATORS, (separator) => `&#${separator.charCodeAt(0)};`)
  }
}

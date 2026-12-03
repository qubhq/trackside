import type { Browser } from "wxt/browser"

import type { SavedYoutrack } from "~/utils/settings/saved_youtrack"
import type { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { InvalidQueryError } from "~/utils/youtrack_api/invalid_query_error"
import { ISSUE_ID } from "~/utils/youtrack_api/issue_id"
import type { FoundIssue } from "~/utils/youtrack_api/types"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

const SUGGESTION_COUNT = 5
const CONTROL_CHARACTERS = /\p{Cc}/gu
const XML_SEPARATORS = /[&<>"']/g

type Suggestion = Browser.omnibox.SuggestResult

export class AddressBarSearch {
  constructor(
    private readonly youtracks: SavedYoutracks,
    private readonly reportSearchError: (error: unknown) => void
  ) {}

  pageURL(text: string) {
    const query = text.trim()
    const [issueId = "", host] = query.split(" ")
    const issueYoutrack = this.youtracks.all.find(
      ({ origin }) => new BaseURL(origin).host === host
    )
    if (issueYoutrack && ISSUE_ID.test(issueId)) {
      return new BaseURL(issueYoutrack.origin).issuePageURL(issueId)
    }

    const { default: youtrack } = this.youtracks
    if (!youtrack) return null

    const baseURL = new BaseURL(youtrack.origin)
    return ISSUE_ID.test(query)
      ? baseURL.issuePageURL(query)
      : baseURL.searchPageURL(query)
  }

  async suggestions(text: string) {
    const query = text.trim()
    if (query === "") return []

    const suggestionsByYoutrack = await Promise.all(
      this.youtracks.withTokens.map((youtrack) =>
        this.suggestionsOf(youtrack, query)
      )
    )
    return this.interleaved(suggestionsByYoutrack).slice(0, SUGGESTION_COUNT)
  }

  private async suggestionsOf(youtrack: SavedYoutrack, query: string) {
    const foundIssues = await this.foundIssues(youtrack, query)

    return foundIssues.map((foundIssue) =>
      this.suggestion(youtrack, foundIssue)
    )
  }

  private async foundIssues(
    { origin, youtrackToken }: SavedYoutrack,
    query: string
  ) {
    const client = new YoutrackClient(new BaseURL(origin), youtrackToken)

    try {
      return await client.issuesForQuery(query, SUGGESTION_COUNT)
    } catch (error) {
      if (!(error instanceof InvalidQueryError)) this.reportSearchError(error)
      return []
    }
  }

  private suggestion(
    youtrack: SavedYoutrack,
    { issueId, summary }: FoundIssue
  ): Suggestion {
    const { host } = new BaseURL(youtrack.origin)
    const isDefault = this.youtracks.default === youtrack
    const url = `<url>${this.escaped(issueId)}</url>`
    const description = summary ? `${url} ${this.escaped(summary)}` : url

    return {
      content: isDefault ? issueId : `${issueId} ${host}`,
      description:
        this.youtracks.all.length > 1
          ? `${description} <dim>${this.escaped(host)}</dim>`
          : description
    }
  }

  private interleaved(lists: Suggestion[][]) {
    const longest = Math.max(0, ...lists.map(({ length }) => length))

    return Array.from({ length: longest }, (_, index) =>
      lists.flatMap((list) => list.slice(index, index + 1))
    ).flat()
  }

  private escaped(text: string) {
    return text
      .replace(CONTROL_CHARACTERS, " ")
      .replace(XML_SEPARATORS, (separator) => `&#${separator.charCodeAt(0)};`)
  }
}

import Link from "@jetbrains/ring-ui-built/components/link/link"
import Tag from "@jetbrains/ring-ui-built/components/tag/tag"
import Text from "@jetbrains/ring-ui-built/components/text/text"
import { use, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import useSWR from "swr"

import { FEATURE_GROUPS } from "~/utils/features/feature_groups"
import { UNCATEGORIZED_CARDS_REQUEST } from "~/utils/page_requests/uncategorized_cards_request"
import type { Board, Parent } from "~/utils/youtrack_api/types"

import { BoardAddress } from "../board_address"
import { BoardCard } from "../board_card"
import { FeatureSwitchesContext } from "../feature_switches_context"
import { Badge } from "../issue_facts/badge"
import { TextBadge } from "../issue_facts/text_badge"
import { PageHosts } from "../page_hosts"
import { REQUEST_WHILE_MOUNTED } from "../request_while_mounted"
import { usePageYoutrack } from "../use_page_youtrack"
import { UncategorizedCards } from "./uncategorized_cards"

const ROW = "[data-test=yt-agile-board-swimlane__orphan]"
const TITLE =
  ".yt-agile-table__row-title__summary__text .yt-agile-table__row-title__summary__text"
const SUBTASKS_FILTER = "has: {Subtask of}"

const TITLE_HOSTS = new PageHosts({
  elementName: "uncategorized-cards",
  place: "uncategorized_title",
  anchorSelector: `${ROW} ${TITLE}`,
  subjectOfAnchor: () => location.href
})

const PARENT_HOSTS = new PageHosts({
  elementName: "uncategorized-cards",
  place: "uncategorized_card",
  anchorSelector: `${ROW} ${BoardCard.FOOTER}`,
  subjectOfAnchor: (anchor) => BoardCard.issueId(anchor)
})

export function UncategorizedRow() {
  const featureSwitches = use(FeatureSwitchesContext)
  const isOn = FEATURE_GROUPS.uncategorizedCards.featureIds.some((id) =>
    featureSwitches.isOn(id)
  )

  return isOn && <RowOnPage />
}

function RowOnPage() {
  const hosts = useSyncExternalStore(
    TITLE_HOSTS.subscribe,
    TITLE_HOSTS.snapshot
  )

  return hosts.map(({ id, subject: address, shadowRoot }) => {
    const board = BoardAddress.board(address)

    return (
      board && (
        <Row key={id} address={address} board={board} titleRoot={shadowRoot} />
      )
    )
  })
}

type RowProps = {
  address: string
  board: Board
  titleRoot: ShadowRoot
}

function Row({ address, board, titleRoot }: RowProps) {
  const featureSwitches = use(FeatureSwitchesContext)
  const cards = useUncategorizedCards(board)
  if (!cards) return null

  return (
    <>
      {createPortal(
        <>
          {featureSwitches.isOn("uncategorized_card_progress") && (
            <ProgressBadge cards={cards} />
          )}
          {featureSwitches.isOn("uncategorized_subtasks") && (
            <SubtasksBadge
              cards={cards}
              address={address}
              filter={board.filter}
            />
          )}
        </>,
        titleRoot
      )}
      {featureSwitches.isOn("uncategorized_card_parent") && (
        <Parents cards={cards} />
      )}
    </>
  )
}

function useUncategorizedCards(board: Board) {
  const { baseURL, revision } = usePageYoutrack()
  const { data: cards } = useSWR(
    { ...board, revision },
    () => UNCATEGORIZED_CARDS_REQUEST.send(baseURL, board),
    REQUEST_WHILE_MOUNTED
  )

  return cards && new UncategorizedCards(cards)
}

function ProgressBadge({ cards }: { cards: UncategorizedCards }) {
  const { count, resolvedCount } = cards

  return (
    count > 0 && (
      <TextBadge title={`Resolved cards: ${resolvedCount} of ${count}`}>
        {`${resolvedCount}/${count}`}
      </TextBadge>
    )
  )
}

type SubtasksBadgeProps = {
  cards: UncategorizedCards
  address: string
  filter: string
}

function SubtasksBadge({ cards, address, filter }: SubtasksBadgeProps) {
  const { subtaskCount } = cards
  if (subtaskCount === 0) return null

  const label = subtaskCount === 1 ? "1 subtask" : `${subtaskCount} subtasks`
  if (filter.includes(SUBTASKS_FILTER)) return <TextBadge>{label}</TextBadge>

  const filteredAddress = BoardAddress.filteredAddress(
    address,
    filter ? `(${filter}) and ${SUBTASKS_FILTER}` : SUBTASKS_FILTER
  )

  return (
    <Badge title="Filter the board by cards that are subtasks">
      <Tag
        readOnly
        render={({ children, ...tagProps }) => (
          <a
            {...tagProps}
            href={filteredAddress}
            onClick={(event) => event.stopPropagation()}>
            {children}
          </a>
        )}>
        {label}
      </Tag>
    </Badge>
  )
}

function Parents({ cards }: { cards: UncategorizedCards }) {
  const hosts = useSyncExternalStore(
    PARENT_HOSTS.subscribe,
    PARENT_HOSTS.snapshot
  )

  return hosts.map(({ id, subject: issueId, shadowRoot }) => {
    const parent = cards.parentOfCard(issueId)

    return (
      parent && createPortal(<ParentLine parent={parent} />, shadowRoot, id)
    )
  })
}

function ParentLine({ parent: { issueId, summary } }: { parent: Parent }) {
  const { baseURL } = usePageYoutrack()
  const name = summary ? `${issueId} ${summary}` : issueId

  return (
    <div className="line" title={`Subtask of ${name}`}>
      <Text info size={Text.Size.S}>
        Subtask of
      </Text>{" "}
      <Link href={baseURL.issuePageURL(issueId).href} target="_blank">
        {name}
      </Link>
    </div>
  )
}

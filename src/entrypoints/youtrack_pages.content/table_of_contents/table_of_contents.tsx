import { Button } from "@jetbrains/ring-ui-built/components/button/button"
import DropdownMenu from "@jetbrains/ring-ui-built/components/dropdown-menu/dropdown-menu"
import { ControlsHeight } from "@jetbrains/ring-ui-built/components/global/controls-height"
import Link from "@jetbrains/ring-ui-built/components/link/link"
import type { ListDataItem } from "@jetbrains/ring-ui-built/components/list/consts"
import List from "@jetbrains/ring-ui-built/components/list/list"
import { Directions } from "@jetbrains/ring-ui-built/components/popup/popup.consts"
import { PopupTargetContext } from "@jetbrains/ring-ui-built/components/popup/popup.target"
import Tooltip from "@jetbrains/ring-ui-built/components/tooltip/tooltip"
import {
  type Ref,
  type SyntheticEvent,
  use,
  useState,
  useSyncExternalStore
} from "react"
import { createPortal } from "react-dom"

import { FeatureSwitchesContext } from "../feature_switches_context"
import { IssueView } from "../issue_facts/issue_view"
import { type PageHost, PageHosts } from "../page_hosts"
import type { IssueHeadings } from "./issue_headings"
import issueToolbarCSS from "./issue_toolbar.css?inline"
import tableOfContentsIcon from "./table_of_contents_icon.svg?raw"
import { useCurrentHeading } from "./use_current_heading"
import { useIssueHeadings } from "./use_issue_headings"
import { useMarginRoom } from "./use_margin_room"

const NAME = "Table of contents"
const BUTTON_NAME = "Show table of contents"
const MENU_SIZE = 300
const MENU_DIRECTIONS = [Directions.BOTTOM_LEFT, Directions.TOP_LEFT]
const VIEW = "[data-test=view-mode]"
const ISSUE = "[data-test=issue-container]"

const MARGIN_HOSTS = new PageHosts({
  elementName: "table-of-contents",
  place: "issue_margin",
  anchorSelector: `${ISSUE} ${VIEW} > :has(> [data-test=fields-sidebar-wrapper])`,
  subjectOfAnchor: (anchor) => IssueView.issueId(anchor)
})

const TOOLBAR_HOSTS = new PageHosts({
  elementName: "table-of-contents",
  place: "issue_toolbar",
  anchorSelector: "[data-test=issue-toolbar] > :first-child",
  subjectOfAnchor: (anchor) => IssueView.issueId(anchor),
  pageCSS: issueToolbarCSS
})

export function TableOfContents() {
  const featureSwitches = use(FeatureSwitchesContext)

  return featureSwitches.isOn("issue_table_of_contents") && <IssueViewsOnPage />
}

function IssueViewsOnPage() {
  const toolbarHosts = useSyncExternalStore(
    TOOLBAR_HOSTS.subscribe,
    TOOLBAR_HOSTS.snapshot
  )
  const marginHosts = useSyncExternalStore(
    MARGIN_HOSTS.subscribe,
    MARGIN_HOSTS.snapshot
  )

  return toolbarHosts.map(({ id, anchor, shadowRoot }) => {
    const view = anchor.closest(VIEW)
    const marginHost = marginHosts.find(
      (host) => host.anchor.closest(VIEW) === view
    )

    return (
      view && (
        <IssueViewHeadings
          key={id}
          view={view}
          toolbarRoot={shadowRoot}
          marginHost={marginHost}
        />
      )
    )
  })
}

type IssueViewHeadingsProps = {
  view: Element
  toolbarRoot: ShadowRoot
  marginHost: PageHost | undefined
}

function IssueViewHeadings(props: IssueViewHeadingsProps) {
  const headings = useIssueHeadings(props.view)

  return (
    headings.description.length > 0 && (
      <IssueViewContents headings={headings} {...props} />
    )
  )
}

type IssueViewContentsProps = IssueViewHeadingsProps & {
  headings: IssueHeadings
}

function IssueViewContents({
  toolbarRoot,
  marginHost,
  headings
}: IssueViewContentsProps) {
  const currentIndex = useCurrentHeading(headings.description)
  const [margin, setMargin] = useState<HTMLElement | null>(null)
  const issue = marginHost?.anchor.closest<HTMLElement>(ISSUE) ?? null
  const hasRoom = useMarginRoom(margin, issue)
  const items = contentsItems(headings)
  const activeIndex = currentIndex + 1

  return (
    <>
      {marginHost &&
        createPortal(
          <MarginContents
            ref={setMargin}
            hasRoom={hasRoom}
            items={items}
            activeIndex={activeIndex}
          />,
          marginHost.shadowRoot
        )}
      {!hasRoom &&
        createPortal(
          <ContentsButton items={items} activeIndex={activeIndex} />,
          toolbarRoot
        )}
    </>
  )
}

type ContentsProps = {
  items: ListDataItem[]
  activeIndex: number
}

type MarginContentsProps = ContentsProps & {
  ref: Ref<HTMLDivElement>
  hasRoom: boolean
}

function MarginContents({
  ref,
  hasRoom,
  items,
  activeIndex
}: MarginContentsProps) {
  const [popupTarget, setPopupTarget] = useState<Element>()

  // Ring UI puts popups in the body.
  return (
    <div ref={ref} className="table-of-contents" inert={!hasRoom}>
      <span ref={(element) => setPopupTarget(element ?? undefined)} />
      <PopupTargetContext value={popupTarget}>
        <nav aria-label={NAME}>
          <List
            data={items}
            activeIndex={activeIndex}
            renderOptimization={false}
            shortcuts={false}
            ariaLabel={NAME}
          />
        </nav>
      </PopupTargetContext>
    </div>
  )
}

function ContentsButton({ items, activeIndex }: ContentsProps) {
  const [popupTarget, setPopupTarget] = useState<Element>()

  return (
    <span
      className="table-of-contents-button"
      ref={(element) => setPopupTarget(element ?? undefined)}>
      <PopupTargetContext value={popupTarget}>
        <Tooltip title={BUTTON_NAME} theme="inherit">
          <DropdownMenu
            anchor={
              <Button
                inline
                height={ControlsHeight.S}
                icon={tableOfContentsIcon}
                aria-label={BUTTON_NAME}
              />
            }
            data={items}
            ariaLabel={NAME}
            menuProps={{
              activeIndex,
              renderOptimization: false,
              directions: MENU_DIRECTIONS,
              maxHeight: MENU_SIZE,
              style: { width: MENU_SIZE }
            }}
          />
        </Tooltip>
      </PopupTargetContext>
    </span>
  )
}

function contentsItems(headings: IssueHeadings): ListDataItem[] {
  const address = new URL(location.href)
  address.hash = ""
  const summary = {
    key: "summary",
    text: headings.summary,
    level: 0,
    href: address.href,
    open: () => headings.scrollToSummary()
  }
  const description = headings.description.map((heading) => ({
    key: `#${heading.id}`,
    text: heading.text,
    level: heading.level,
    href: `#${heading.id}`,
    open: () => heading.open()
  }))

  return [summary, ...description].map(({ key, text, level, href, open }) => ({
    key,
    rgItemType: List.ListProps.Type.CUSTOM,
    template: (
      <Tooltip
        className="table-of-contents-entry"
        style={{ paddingInlineStart: `calc(var(--ring-unit) * ${2 * level})` }}
        title={text}
        theme="inherit"
        selfOverflowOnly>
        <Link inherit href={href}>
          {text}
        </Link>
      </Tooltip>
    ),
    onClick: (_, event) => {
      if (hasModifierKey(event)) return

      event.preventDefault()
      open()
    }
  }))
}

function hasModifierKey(event: Event | SyntheticEvent) {
  const nativeEvent = "nativeEvent" in event ? event.nativeEvent : event
  const hasKeys =
    nativeEvent instanceof MouseEvent || nativeEvent instanceof KeyboardEvent

  return (
    hasKeys &&
    (nativeEvent.metaKey ||
      nativeEvent.ctrlKey ||
      nativeEvent.shiftKey ||
      nativeEvent.altKey)
  )
}

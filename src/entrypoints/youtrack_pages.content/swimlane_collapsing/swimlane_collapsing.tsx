import { use, useEffect, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"

import { FEATURE_GROUPS } from "~/utils/features/feature_groups"

import { FeatureSwitchesContext } from "../feature_switches_context"
import { BoardPage } from "./board_page"
import { CollapseAllButton } from "./collapse_all_button"
import { CollapsedBoardsStore } from "./collapsed_boards_store"
import { CollapsedSwimlanes } from "./collapsed_swimlanes"

const BOARD_PAGE = new BoardPage()

export function SwimlaneCollapsing() {
  const featureSwitches = use(FeatureSwitchesContext)
  const isOn = FEATURE_GROUPS.swimlaneCollapsing.featureIds.some((id) =>
    featureSwitches.isOn(id)
  )

  return isOn && <BoardOnPage />
}

function BoardOnPage() {
  const boardId = useSyncExternalStore(
    BOARD_PAGE.subscribe,
    BOARD_PAGE.snapshot
  )

  return boardId !== null && <Board key={boardId} id={boardId} />
}

function Board({ id }: { id: string }) {
  const featureSwitches = use(FeatureSwitchesContext)
  const hasButton = featureSwitches.isOn("collapse_all_swimlanes")
  const [isCollapsed, setIsCollapsed] = useState(false)
  useEffect(() => CollapsedBoardsStore.watch(id, setIsCollapsed), [id])

  const all = hasButton && isCollapsed
  const resolved = featureSwitches.isOn("collapse_resolved_swimlanes")
  const empty = featureSwitches.isOn("collapse_empty_swimlanes")
  useEffect(
    () =>
      all || resolved || empty
        ? new CollapsedSwimlanes({ all, resolved, empty }).follow()
        : undefined,
    [all, resolved, empty]
  )

  const turn = () => {
    CollapsedBoardsStore.save(id, !isCollapsed).catch(reportError)
  }

  return (
    hasButton &&
    createPortal(
      <CollapseAllButton
        isPressed={isCollapsed}
        onPress={turn}
        tooltipRoot={BOARD_PAGE.buttonRoot}
      />,
      BOARD_PAGE.buttonRoot
    )
  )
}

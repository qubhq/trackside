import Link from "@jetbrains/ring-ui-built/components/link/link"
import { PopupTargetContext } from "@jetbrains/ring-ui-built/components/popup/popup.target"
import Select, {
  type CustomAnchor,
  Type as SelectType
} from "@jetbrains/ring-ui-built/components/select/select"
import Text from "@jetbrains/ring-ui-built/components/text/text"
import { useState } from "react"
import useSWR from "swr"

import { SUBTASKS_REQUEST } from "~/utils/page_requests/subtasks_request"
import type { Subtask, SubtaskProgress } from "~/utils/youtrack_api/types"

import { BoardCard } from "../board_card"
import { reportRequestError } from "../report_request_error"
import { usePageYoutrack } from "../use_page_youtrack"
import { Badge } from "./badge"
import { SubtaskCount } from "./subtask_count"
import type { IssueFactProps } from "./types"

const LIST_NAME = "Subtasks"
const LABEL_LENGTH = 32

export function SubtaskProgressBadge({
  issue: { id, subtaskProgress }
}: IssueFactProps) {
  return (
    subtaskProgress && (
      <Badge>
        <SubtaskList issueId={id} progress={subtaskProgress} />
      </Badge>
    )
  )
}

type SubtaskListProps = {
  issueId: string
  progress: SubtaskProgress
}

function SubtaskList({ issueId, progress }: SubtaskListProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [popupTarget, setPopupTarget] = useState<Element>()
  const { data: subtasks, error } = useSubtasks(issueId, isOpen)
  const { baseURL } = usePageYoutrack()

  const openSubtask = (subtaskId: string) => {
    if (!BoardCard.openIssueView(subtaskId)) {
      window.open(baseURL.issuePageURL(subtaskId), "_self")
    }
  }

  // Ring UI puts popups in the body.
  return (
    <span ref={(element) => setPopupTarget(element ?? undefined)}>
      <PopupTargetContext value={popupTarget}>
        <Select
          type={SelectType.CUSTOM}
          label={LIST_NAME}
          filter
          renderOptimization={false}
          loading={!subtasks && !error}
          notFoundMessage={
            error ? "The subtasks could not be loaded. Try again." : undefined
          }
          data={(subtasks ?? []).map((subtask) => ({
            key: subtask.issueId,
            label: label(subtask),
            title: subtask.summary ?? undefined,
            className: subtask.isResolved ? "resolved-subtask" : undefined
          }))}
          onOpen={() => setIsOpen(true)}
          onClose={() => setIsOpen(false)}
          onSelect={(item) => item && openSubtask(item.key)}
          customAnchor={subtaskCountAnchor(progress)}
        />
      </PopupTargetContext>
    </span>
  )
}

function subtaskCountAnchor(progress: SubtaskProgress): CustomAnchor {
  return ({ wrapperProps, buttonProps, popup }) => (
    <span
      {...wrapperProps}
      role="presentation"
      onClick={(event) => event.stopPropagation()}>
      <Text info size={Text.Size.S}>
        <Link {...buttonProps} title={LIST_NAME} pseudo inherit>
          <SubtaskCount progress={progress} />
        </Link>
      </Text>
      {popup}
    </span>
  )
}

function useSubtasks(issueId: string, isOpen: boolean) {
  const { baseURL, revision } = usePageYoutrack()

  return useSWR<Subtask[], unknown>(
    isOpen ? { subtasksOf: issueId, revision } : null,
    () => SUBTASKS_REQUEST.send(baseURL, { issueId }),
    { shouldRetryOnError: false, onError: reportRequestError }
  )
}

function label({ issueId, summary }: Subtask) {
  const text = summary ? `${issueId}: ${summary}` : issueId

  return text.length > LABEL_LENGTH
    ? `${text.slice(0, LABEL_LENGTH).trim()}...`
    : text
}

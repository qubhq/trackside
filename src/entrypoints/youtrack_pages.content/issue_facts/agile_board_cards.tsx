import { FEATURE_GROUPS } from "~/utils/features/feature_groups"

import { BoardCard } from "../board_card"
import { PageHosts } from "../page_hosts"
import { BlockedBadge } from "./blocked_badge"
import { FeatureGroupFacts } from "./feature_group_facts"
import { TimeInStateBadge } from "./time_in_state_badge"
import type { FactsByFeatureId } from "./types"

const CARD_HOSTS = new PageHosts({
  elementName: "issue-facts",
  place: "card",
  anchorSelector: BoardCard.SUMMARY,
  subjectOfAnchor: (anchor) => BoardCard.unresolvedIssueId(anchor),
  onlyInView: true
})

const CARD_BADGES: FactsByFeatureId<typeof FEATURE_GROUPS.cards> = {
  card_time_in_state: TimeInStateBadge,
  card_blocked: BlockedBadge
}

export function AgileBoardCards() {
  return (
    <FeatureGroupFacts
      featureGroup={FEATURE_GROUPS.cards}
      factsByFeatureId={CARD_BADGES}
      hosts={CARD_HOSTS}
    />
  )
}

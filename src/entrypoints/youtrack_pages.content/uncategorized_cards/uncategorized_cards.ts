import type { UncategorizedCard } from "~/utils/youtrack_api/types"

export class UncategorizedCards {
  constructor(private readonly cards: UncategorizedCard[]) {}

  get count() {
    return this.cards.length
  }

  get resolvedCount() {
    return this.cards.filter(({ isResolved }) => isResolved).length
  }

  get subtaskCount() {
    return this.cards.filter(({ parent }) => parent !== null).length
  }

  parentOfCard(issueId: string) {
    return this.cards.find((card) => card.issueId === issueId)?.parent ?? null
  }
}

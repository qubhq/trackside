import { type FactId, FACTS } from "~/utils/features/facts"
import type { Feature } from "~/utils/features/types"

export function factFeature<Id extends string>(
  id: Id,
  factId: FactId
): Feature<Id> {
  return { id, factId, ...FACTS[factId] }
}

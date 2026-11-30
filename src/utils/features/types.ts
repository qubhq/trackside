import type { FactId } from "~/utils/features/facts"

export type Feature<Id extends string> = {
  id: Id
  factId?: FactId
  name: string
  description?: string
  isOffByDefault?: true
}

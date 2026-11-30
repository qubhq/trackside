import type { BadgeId } from "~/utils/features/badges"

export type Feature<Id extends string> = {
  id: Id
  badgeId?: BadgeId
  name: string
  description?: string
}

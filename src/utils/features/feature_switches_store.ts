import { browser } from "wxt/browser"

import { FEATURE_GROUPS, type FeatureId } from "~/utils/features/feature_groups"
import { FeatureSwitches } from "~/utils/features/feature_switches"
import { watchSyncStorage } from "~/utils/sync_storage/watch_sync_storage"

const FEATURE_IDS: FeatureId[] = Object.values(FEATURE_GROUPS).flatMap(
  ({ featureIds }) => featureIds
)

export class FeatureSwitchesStore {
  static async read() {
    const stored = await browser.storage.sync.get(
      FEATURE_IDS.map((id) => this.storageKey(id))
    )

    const turnedSwitches = FEATURE_IDS.flatMap((id) => {
      const isOn = stored[this.storageKey(id)]
      return typeof isOn === "boolean" ? [[id, isOn] as const] : []
    })

    return new FeatureSwitches(Object.fromEntries(turnedSwitches))
  }

  static async save(id: FeatureId, isOn: boolean) {
    await browser.storage.sync.set({ [this.storageKey(id)]: isOn })
  }

  static watch(onFeatureSwitches: (featureSwitches: FeatureSwitches) => void) {
    return watchSyncStorage(() => this.read(), onFeatureSwitches)
  }

  private static storageKey(id: FeatureId) {
    return `feature_${id}`
  }
}

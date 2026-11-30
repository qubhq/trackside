import { browser } from "wxt/browser"

import { FEATURE_GROUPS, type FeatureId } from "~/utils/features/feature_groups"
import { FeatureSwitches } from "~/utils/features/feature_switches"
import { SyncStorage } from "~/utils/sync_storage/sync_storage"

const FEATURE_IDS: FeatureId[] = Object.values(FEATURE_GROUPS).flatMap(
  ({ featureIds }) => featureIds
)

export class FeatureSwitchesStore {
  static async read() {
    const stored = await browser.storage.sync.get(this.storageKeys)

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
    return SyncStorage.watch(
      this.storageKeys,
      () => this.read(),
      onFeatureSwitches
    )
  }

  static listen(id: FeatureId, onChange: () => void) {
    return SyncStorage.listen([this.storageKey(id)], onChange)
  }

  private static get storageKeys() {
    return FEATURE_IDS.map((id) => this.storageKey(id))
  }

  private static storageKey(id: FeatureId) {
    return `feature_${id}`
  }
}

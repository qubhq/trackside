import { browser } from "wxt/browser"

import { FEATURE_GROUPS, type FeatureId } from "~/utils/features/feature_groups"
import { FeatureSwitches } from "~/utils/features/feature_switches"

const FEATURE_IDS: FeatureId[] = Object.values(FEATURE_GROUPS).flatMap(
  ({ featureIds }) => featureIds
)

export class FeatureSwitchesStore {
  static async read() {
    const stored = await browser.storage.sync.get(
      FEATURE_IDS.map((id) => this.storageKey(id))
    )

    return new FeatureSwitches(
      FEATURE_IDS.filter((id) => stored[this.storageKey(id)] === false)
    )
  }

  static async save(id: FeatureId, isOn: boolean) {
    await browser.storage.sync.set({ [this.storageKey(id)]: isOn })
  }

  static watch(onFeatureSwitches: (featureSwitches: FeatureSwitches) => void) {
    const { onChanged } = browser.storage.sync
    const emitFeatureSwitches = () => {
      this.read().then(onFeatureSwitches).catch(reportError)
    }

    onChanged.addListener(emitFeatureSwitches)
    emitFeatureSwitches()

    return () => onChanged.removeListener(emitFeatureSwitches)
  }

  private static storageKey(id: FeatureId) {
    return `feature_${id}`
  }
}

import Text from "@jetbrains/ring-ui-built/components/text/text"
import Toggle from "@jetbrains/ring-ui-built/components/toggle/toggle"
import { useId } from "react"

import { FEATURE_GROUPS, type FeatureId } from "~/utils/features/feature_groups"
import type { FeatureSwitches } from "~/utils/features/feature_switches"
import type { Feature } from "~/utils/features/types"

import { ErrorMessage } from "./error_message"
import type { SaveFeatureSwitch } from "./types"
import { useFeatureSwitch } from "./use_feature_switch"

import "./feature_switch_list.css"

const GROUPS = Object.values(FEATURE_GROUPS).filter(
  ({ isOfFacts }) => !isOfFacts
)

type FeatureSwitchListProps = {
  featureSwitches: FeatureSwitches
  saveFeatureSwitch: SaveFeatureSwitch
}

export function FeatureSwitchList({
  featureSwitches,
  saveFeatureSwitch
}: FeatureSwitchListProps) {
  return (
    <div className="feature-switch-list">
      {GROUPS.map(({ name, features }) => (
        <fieldset key={name} className="feature-group">
          <legend>
            <Text bold>{name}</Text>
          </legend>
          {features.map((feature) => (
            <FeatureSwitch
              key={feature.id}
              feature={feature}
              isStoredOn={featureSwitches.isOn(feature.id)}
              saveFeatureSwitch={saveFeatureSwitch}
            />
          ))}
        </fieldset>
      ))}
    </div>
  )
}

type FeatureSwitchProps = {
  feature: Feature<FeatureId>
  isStoredOn: boolean
  saveFeatureSwitch: SaveFeatureSwitch
}

function FeatureSwitch({
  feature: { id, name, description },
  isStoredOn,
  saveFeatureSwitch
}: FeatureSwitchProps) {
  const helpId = useId()
  const { isOn, hasFailed, turnSwitch } = useFeatureSwitch(
    id,
    isStoredOn,
    saveFeatureSwitch
  )
  const help = hasFailed ? (
    <ErrorMessage>This could not be saved. Try again.</ErrorMessage>
  ) : (
    description
  )

  return (
    <Toggle
      className="feature-switch"
      role="switch"
      leftLabel={name}
      help={
        help && (
          <span id={helpId} aria-live="polite">
            {help}
          </span>
        )
      }
      aria-label={name}
      aria-describedby={help ? helpId : undefined}
      checked={isOn}
      aria-checked={isOn}
      onChange={({ target }) => turnSwitch(target.checked)}
    />
  )
}

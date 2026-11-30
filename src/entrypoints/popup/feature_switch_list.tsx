import Text from "@jetbrains/ring-ui-built/components/text/text"
import Toggle from "@jetbrains/ring-ui-built/components/toggle/toggle"
import { startTransition, useActionState, useId, useOptimistic } from "react"

import { FEATURE_GROUPS, type FeatureId } from "~/utils/features/feature_groups"
import type { FeatureSwitches } from "~/utils/features/feature_switches"
import type { Feature } from "~/utils/features/types"

import { ErrorMessage } from "./error_message"

import "./feature_switch_list.css"

type SaveFeatureSwitch = (id: FeatureId, isOn: boolean) => Promise<void>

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
      {Object.values(FEATURE_GROUPS).map(({ name, features }) => (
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

type Save = { status: "not-requested" | "succeeded" | "failed" }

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
  const [isShownOn, showSwitch] = useOptimistic(isStoredOn)
  const [save, saveSwitch] = useActionState<Save, boolean>(
    async (_, isOn) => {
      try {
        await saveFeatureSwitch(id, isOn)
      } catch (error) {
        reportError(error)
        return { status: "failed" }
      }
      return { status: "succeeded" }
    },
    { status: "not-requested" }
  )
  const help =
    save.status === "failed" ? (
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
      checked={isShownOn}
      aria-checked={isShownOn}
      onChange={({ target: { checked: isOn } }) =>
        startTransition(() => {
          showSwitch(isOn)
          saveSwitch(isOn)
        })
      }
    />
  )
}

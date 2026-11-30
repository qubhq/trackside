import Text from "@jetbrains/ring-ui-built/components/text/text"
import Toggle from "@jetbrains/ring-ui-built/components/toggle/toggle"
import Tooltip from "@jetbrains/ring-ui-built/components/tooltip/tooltip"
import { useId } from "react"

import { FACT_IDS, FACTS } from "~/utils/features/facts"
import { FEATURE_GROUPS, type FeatureId } from "~/utils/features/feature_groups"
import type { FeatureSwitches } from "~/utils/features/feature_switches"
import type { Feature } from "~/utils/features/types"

import { ErrorMessage } from "./error_message"
import { SAMPLE_BADGES } from "./sample_badges"
import type { SaveFeatureSwitch } from "./types"
import { useFeatureSwitch } from "./use_feature_switch"

import "./fact_matrix.css"

const PLACES = Object.values(FEATURE_GROUPS).filter(
  ({ isOfFacts }) => isOfFacts
)

type FactMatrixProps = {
  featureSwitches: FeatureSwitches
  saveFeatureSwitch: SaveFeatureSwitch
}

export function FactMatrix({
  featureSwitches,
  saveFeatureSwitch
}: FactMatrixProps) {
  const descriptionsId = useId()

  return (
    <table className="fact-matrix">
      <thead>
        <tr>
          <th scope="col">
            <Text info size={Text.Size.S}>
              Show
            </Text>
          </th>
          {PLACES.map(({ name }) => (
            <th key={name} scope="col">
              <Text info size={Text.Size.S}>
                {name}
              </Text>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {FACT_IDS.map((factId) => (
          <tr key={factId}>
            <th scope="row" aria-label={FACTS[factId].name}>
              <div className="fact-matrix-name">
                <Tooltip title={FACTS[factId].description}>
                  <Text>{FACTS[factId].name}</Text>
                </Tooltip>
                <span aria-hidden>{SAMPLE_BADGES[factId]}</span>
              </div>
              <span id={`${descriptionsId}_${factId}`} hidden>
                {FACTS[factId].description}
              </span>
            </th>
            {PLACES.map((place) => {
              const feature = place.featureOfFact(factId)

              return (
                <td key={place.name}>
                  {feature && (
                    <FactSwitch
                      feature={feature}
                      placeName={place.name}
                      descriptionId={`${descriptionsId}_${factId}`}
                      isStoredOn={featureSwitches.isOn(feature.id)}
                      saveFeatureSwitch={saveFeatureSwitch}
                    />
                  )}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

type FactSwitchProps = {
  feature: Feature<FeatureId>
  placeName: string
  descriptionId: string
  isStoredOn: boolean
  saveFeatureSwitch: SaveFeatureSwitch
}

function FactSwitch({
  feature: { id, name },
  placeName,
  descriptionId,
  isStoredOn,
  saveFeatureSwitch
}: FactSwitchProps) {
  const errorId = useId()
  const { isOn, hasFailed, turnSwitch } = useFeatureSwitch(
    id,
    isStoredOn,
    saveFeatureSwitch
  )

  return (
    <>
      <Toggle
        role="switch"
        aria-label={`${name}, ${placeName}`}
        aria-describedby={
          hasFailed ? `${errorId} ${descriptionId}` : descriptionId
        }
        checked={isOn}
        aria-checked={isOn}
        onChange={({ target }) => turnSwitch(target.checked)}
      />
      {hasFailed && (
        <div id={errorId} role="alert">
          <Text size={Text.Size.S}>
            <ErrorMessage>Not saved. Try again.</ErrorMessage>
          </Text>
        </div>
      )}
    </>
  )
}

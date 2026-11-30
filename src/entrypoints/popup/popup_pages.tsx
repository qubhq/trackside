import ButtonGroup from "@jetbrains/ring-ui-built/components/button-group/button-group"
import { Button } from "@jetbrains/ring-ui-built/components/button/button"
import { startTransition, useState } from "react"

import type { FeatureId } from "~/utils/features/feature_groups"
import type { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { areSettingsComplete } from "~/utils/settings/are_settings_complete"

import { FeatureSwitchList } from "./feature_switch_list"
import type { SettingsDraft } from "./settings_draft"
import { SettingsDraftConnection } from "./settings_draft_connection"
import { SettingsDraftForm } from "./settings_draft_form"
import { useSettingsDraft } from "./use_settings_draft"

import "./popup_pages.css"

type Page = "features" | "settings"

type PopupPagesProps = {
  storedDraft: SettingsDraft
  storedFeatureSwitches: FeatureSwitches
}

export function PopupPages({
  storedDraft,
  storedFeatureSwitches
}: PopupPagesProps) {
  const [page, setPage] = useState(firstPage(storedDraft))
  const { draft, save, saveDraft, changeSetting } =
    useSettingsDraft(storedDraft)
  const [featureSwitches, setFeatureSwitches] = useState(storedFeatureSwitches)

  const saveFeatureSwitch = async (id: FeatureId, isOn: boolean) => {
    await FeatureSwitchesStore.save(id, isOn)
    const storedSwitches = await FeatureSwitchesStore.read()
    startTransition(() => setFeatureSwitches(storedSwitches))
  }

  return (
    <>
      <ButtonGroup className="popup-page-buttons">
        <Button
          active={page === "features"}
          aria-pressed={page === "features"}
          onClick={() => setPage("features")}>
          Features
        </Button>
        <Button
          active={page === "settings"}
          aria-pressed={page === "settings"}
          onClick={() => setPage("settings")}>
          Settings
        </Button>
      </ButtonGroup>
      <div className="popup-page">
        {page === "features" ? (
          <FeatureSwitchList
            featureSwitches={featureSwitches}
            saveFeatureSwitch={saveFeatureSwitch}
          />
        ) : (
          <SettingsDraftForm
            draft={draft}
            save={save}
            saveDraft={saveDraft}
            changeSetting={changeSetting}
          />
        )}
      </div>
      <SettingsDraftConnection draft={draft} save={save} />
    </>
  )
}

function firstPage({ hasChanges, storedSettings }: SettingsDraft): Page {
  return hasChanges || !areSettingsComplete(storedSettings)
    ? "settings"
    : "features"
}

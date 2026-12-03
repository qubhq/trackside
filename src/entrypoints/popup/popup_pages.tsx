import ButtonGroup from "@jetbrains/ring-ui-built/components/button-group/button-group"
import { Button } from "@jetbrains/ring-ui-built/components/button/button"
import ScrollableSection from "@jetbrains/ring-ui-built/components/scrollable-section/scrollable-section"
import { startTransition, useState } from "react"

import type { FeatureId } from "~/utils/features/feature_groups"
import type { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"

import { Credit } from "./credit"
import { FactMatrix } from "./fact_matrix"
import { FeatureSwitchList } from "./feature_switch_list"
import type { SettingsDraft } from "./settings_draft"
import { SettingsDraftConnection } from "./settings_draft_connection"
import { SettingsDraftForm } from "./settings_draft_form"
import { useSettingsDraft } from "./use_settings_draft"

import "./popup_pages.css"

const PAGE_NAMES = {
  issues: "Issues",
  behavior: "Behavior",
  settings: "Settings"
}

type Page = keyof typeof PAGE_NAMES

type PopupPagesProps = {
  storedDraft: SettingsDraft
  storedFeatureSwitches: FeatureSwitches
  openYoutrackOrigin: string | null
}

export function PopupPages({
  storedDraft,
  storedFeatureSwitches,
  openYoutrackOrigin
}: PopupPagesProps) {
  const initialPage = firstPage(storedDraft)
  const [page, setPage] = useState(initialPage)
  const { draft, save, saveDraft, changeSetting, fillOpenYoutrack } =
    useSettingsDraft(
      initialPage === "settings"
        ? storedDraft.withOpenYoutrack(openYoutrackOrigin)
        : storedDraft
    )
  const [featureSwitches, setFeatureSwitches] = useState(storedFeatureSwitches)

  const openPage = (openedPage: Page) => {
    if (openedPage === "settings") fillOpenYoutrack(openYoutrackOrigin)
    setPage(openedPage)
  }

  const saveFeatureSwitch = async (id: FeatureId, isOn: boolean) => {
    await FeatureSwitchesStore.save(id, isOn)
    const storedSwitches = await FeatureSwitchesStore.read()
    startTransition(() => setFeatureSwitches(storedSwitches))
  }

  return (
    <>
      <ButtonGroup className="popup-page-buttons">
        <PageButton page="issues" openPage={page} onOpen={openPage} />
        <PageButton page="behavior" openPage={page} onOpen={openPage} />
        <PageButton page="settings" openPage={page} onOpen={openPage} />
      </ButtonGroup>
      <ScrollableSection>
        {page === "issues" && (
          <FactMatrix
            featureSwitches={featureSwitches}
            saveFeatureSwitch={saveFeatureSwitch}
          />
        )}
        {page === "behavior" && (
          <FeatureSwitchList
            featureSwitches={featureSwitches}
            saveFeatureSwitch={saveFeatureSwitch}
          />
        )}
        {page === "settings" && (
          <>
            <SettingsDraftForm
              draft={draft}
              save={save}
              saveDraft={saveDraft}
              changeSetting={changeSetting}
            />
            <Credit />
          </>
        )}
      </ScrollableSection>
      <SettingsDraftConnection draft={draft} save={save} />
    </>
  )
}

type PageButtonProps = {
  page: Page
  openPage: Page
  onOpen: (page: Page) => void
}

function PageButton({ page, openPage, onOpen }: PageButtonProps) {
  const isOpen = page === openPage

  return (
    <Button active={isOpen} aria-pressed={isOpen} onClick={() => onOpen(page)}>
      {PAGE_NAMES[page]}
    </Button>
  )
}

function firstPage({ hasChanges }: SettingsDraft): Page {
  return hasChanges ? "settings" : "issues"
}

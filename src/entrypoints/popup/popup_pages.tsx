import ButtonGroup from "@jetbrains/ring-ui-built/components/button-group/button-group"
import { Button } from "@jetbrains/ring-ui-built/components/button/button"
import ScrollableSection from "@jetbrains/ring-ui-built/components/scrollable-section/scrollable-section"
import { startTransition, useState } from "react"

import type { FeatureId } from "~/utils/features/feature_groups"
import type { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import type { SavedYoutracks } from "~/utils/settings/saved_youtracks"

import { Credit } from "./credit"
import { FactMatrix } from "./fact_matrix"
import { FeatureSwitchList } from "./feature_switch_list"
import { PopupNotice } from "./popup_notice"
import type { OpenYoutrackTab } from "./types"
import { usePageFailure } from "./use_page_failure"
import { useYoutrackConnections } from "./use_youtrack_connections"
import { useYoutrackSettings } from "./use_youtrack_settings"
import type { YoutrackDraft } from "./youtrack_draft"
import { YoutrackSettings } from "./youtrack_settings"

import "./popup_pages.css"

const PAGE_NAMES = {
  issues: "Issues",
  behavior: "Behavior",
  settings: "Settings"
}

type Page = keyof typeof PAGE_NAMES

type PopupPagesProps = {
  storedYoutracks: SavedYoutracks
  storedDraft: YoutrackDraft | null
  storedFeatureSwitches: FeatureSwitches
  openYoutrack: OpenYoutrackTab | null
}

export function PopupPages({
  storedYoutracks,
  storedDraft,
  storedFeatureSwitches,
  openYoutrack
}: PopupPagesProps) {
  const [page, setPage] = useState<Page>(storedDraft ? "settings" : "issues")
  const settings = useYoutrackSettings(storedYoutracks, storedDraft)
  const connectionOf = useYoutrackConnections(settings.youtracks)
  const [featureSwitches, setFeatureSwitches] = useState(storedFeatureSwitches)
  const pageFailure = usePageFailure(openYoutrack)

  const saveFeatureSwitch = async (id: FeatureId, isOn: boolean) => {
    await FeatureSwitchesStore.save(id, isOn)
    const storedSwitches = await FeatureSwitchesStore.read()
    startTransition(() => setFeatureSwitches(storedSwitches))
  }

  return (
    <>
      <ButtonGroup className="popup-page-buttons">
        <PageButton page="issues" openPage={page} onOpen={setPage} />
        <PageButton page="behavior" openPage={page} onOpen={setPage} />
        <PageButton page="settings" openPage={page} onOpen={setPage} />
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
            <YoutrackSettings
              settings={settings}
              connectionOf={connectionOf}
              openYoutrackOrigin={openYoutrack?.origin ?? null}
            />
            <Credit />
          </>
        )}
      </ScrollableSection>
      <PopupNotice
        pageFailure={pageFailure}
        youtracks={settings.youtracks}
        connectionOf={connectionOf}
        openSettings={() => setPage("settings")}
      />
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

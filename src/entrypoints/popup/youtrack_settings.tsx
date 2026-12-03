import { Button } from "@jetbrains/ring-ui-built/components/button/button"
import { ControlsHeight } from "@jetbrains/ring-ui-built/components/global/configuration"
import Text from "@jetbrains/ring-ui-built/components/text/text"
import { useState } from "react"

import { BaseURL } from "~/utils/youtrack_api/base_url"

import type { Connection } from "./types"
import type { useYoutrackSettings } from "./use_youtrack_settings"
import { YoutrackCard } from "./youtrack_card"
import { YoutrackDraft } from "./youtrack_draft"
import { YoutrackForm } from "./youtrack_form"
import { YoutrackRemoval } from "./youtrack_removal"

import "./youtrack_settings.css"

type YoutrackSettingsProps = {
  settings: ReturnType<typeof useYoutrackSettings>
  connectionOf: (origin: string) => Connection | null
  openYoutrackOrigin: string | null
}

export function YoutrackSettings({
  settings,
  connectionOf,
  openYoutrackOrigin
}: YoutrackSettingsProps) {
  const { youtracks, draft, changeDraft } = settings
  const [removedOrigin, setRemovedOrigin] = useState<string | null>(null)
  const newBaseURL =
    openYoutrackOrigin && !youtracks.of(openYoutrackOrigin)
      ? openYoutrackOrigin
      : ""

  return (
    <section className="youtracks">
      <Text>
        Badges use your login on every YouTrack. Add one here to search it from
        the address bar.
      </Text>
      {draft?.isOfNewYoutrack ? (
        <YoutrackForm
          title="New YouTrack"
          draft={draft}
          save={settings.save}
          saveDraft={settings.saveDraft}
          changeDraft={changeDraft}
          closeDraft={settings.closeDraft}
        />
      ) : (
        <div>
          <Button
            primary
            height={ControlsHeight.S}
            onClick={() =>
              changeDraft(YoutrackDraft.ofNewYoutrack(newBaseURL))
            }>
            Add YouTrack
          </Button>
        </div>
      )}
      {youtracks.all.map((youtrack) => {
        const { origin } = youtrack
        if (draft?.savedOrigin === origin) {
          return (
            <YoutrackForm
              key={origin}
              title={new BaseURL(origin).host}
              draft={draft}
              save={settings.save}
              saveDraft={settings.saveDraft}
              changeDraft={changeDraft}
              closeDraft={settings.closeDraft}
            />
          )
        }
        if (removedOrigin === origin) {
          return (
            <YoutrackRemoval
              key={origin}
              youtrack={youtrack}
              remove={() => settings.remove(origin)}
              keep={() => setRemovedOrigin(null)}
            />
          )
        }

        return (
          <YoutrackCard
            key={origin}
            youtrack={youtrack}
            isDefault={youtracks.default === youtrack}
            connection={connectionOf(origin)}
            changeToken={() => changeDraft(YoutrackDraft.ofToken(youtrack))}
            makeDefault={() => settings.makeDefault(origin)}
            askToRemove={() => setRemovedOrigin(origin)}
          />
        )
      })}
    </section>
  )
}

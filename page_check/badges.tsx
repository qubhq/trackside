import { createRoot } from "react-dom/client"

import { IssueBadges } from "~/entrypoints/issue_badges.content/issue_badges"

import { SETTINGS_ORIGIN } from "./settings_origin"

createRoot(document.createElement("div")).render(
  <IssueBadges pageOrigin={SETTINGS_ORIGIN} />
)

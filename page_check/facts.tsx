import { createRoot } from "react-dom/client"

import { IssueFacts } from "~/entrypoints/youtrack_pages.content/issue_facts/issue_facts"

import { SETTINGS_ORIGIN } from "./settings_origin"

createRoot(document.createElement("div")).render(
  <IssueFacts pageOrigin={SETTINGS_ORIGIN} />
)

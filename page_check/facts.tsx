import { createRoot } from "react-dom/client"

import { IssueFacts } from "~/entrypoints/issue_facts.content/issue_facts"

import { SETTINGS_ORIGIN } from "./settings_origin"

createRoot(document.createElement("div")).render(
  <IssueFacts pageOrigin={SETTINGS_ORIGIN} />
)

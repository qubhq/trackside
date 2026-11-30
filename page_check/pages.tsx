import { createRoot } from "react-dom/client"

import { YoutrackPages } from "~/entrypoints/youtrack_pages.content/youtrack_pages"

import { SETTINGS_ORIGIN } from "./settings_origin"

createRoot(document.createElement("div")).render(
  <YoutrackPages pageOrigin={SETTINGS_ORIGIN} />
)

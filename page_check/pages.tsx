import { createRoot } from "react-dom/client"

import { PageRequests } from "~/entrypoints/background/page_requests"
import { YoutrackPages } from "~/entrypoints/youtrack_pages.content/youtrack_pages"

import { SETTINGS_ORIGIN } from "./settings_origin"

new PageRequests((error) => reportError(error)).listen()

createRoot(document.createElement("div")).render(
  <YoutrackPages pageOrigin={SETTINGS_ORIGIN} />
)

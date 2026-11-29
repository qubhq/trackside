import { createRoot } from "react-dom/client"
import { defineContentScript } from "wxt/utils/define-content-script"

import { IssueBadges } from "./issue_badges"

export default defineContentScript({
  matches: ["https://*.youtrack.cloud/*"],

  main(context) {
    const root = createRoot(document.createElement("div"))
    root.render(<IssueBadges pageOrigin={location.origin} />)
    context.onInvalidated(() => root.unmount())
  }
})

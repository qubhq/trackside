import { createRoot } from "react-dom/client"
import { defineContentScript } from "wxt/utils/define-content-script"

import { ConnectionCheckRequest } from "~/utils/connection/connection_check_request"
import { PageFailureReport } from "~/utils/page_failures/page_failure_report"
import { YOUTRACK_CLOUD_PATTERN } from "~/utils/youtrack_api/youtrack_cloud_pattern"

import { YoutrackPages } from "./youtrack_pages"

export default defineContentScript({
  matches: [YOUTRACK_CLOUD_PATTERN],

  main(context) {
    const root = createRoot(document.createElement("div"))
    root.render(<YoutrackPages pageOrigin={location.origin} />)
    context.onInvalidated(() => root.unmount())
    ConnectionCheckRequest.send()
    PageFailureReport.send(null)
  }
})

import { CONNECTED_PAGE_REQUEST } from "~/utils/page_requests/connected_page_request"
import { SettingsChange } from "~/utils/settings/settings_change"

type Connection = { isConnected: boolean; revision: number }

export class PageConnection {
  static watch(onConnection: (connection: Connection) => void) {
    let latestRevision = 0
    const emitConnection = async () => {
      latestRevision += 1
      const revision = latestRevision
      const isConnected = await CONNECTED_PAGE_REQUEST.send({})

      if (revision === latestRevision) onConnection({ isConnected, revision })
    }
    const emit = () => {
      emitConnection().catch(reportError)
    }

    const endListening = SettingsChange.listen(emit)
    emit()

    return endListening
  }
}

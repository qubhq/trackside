import type { PageFailure } from "~/utils/page_failures/page_failure"
import { PageFailureReport } from "~/utils/page_failures/page_failure_report"
import { PageRequestFailure } from "~/utils/page_requests/page_request_failure"

type LoginFailure = Exclude<PageFailure, "request_failed">

export class PageFailureTracker {
  private loginFailure: LoginFailure | null = null
  private readonly failedRequestNames = new Set<string>()
  private reportedFailure: PageFailure | null = null

  async track<Answer>(requestName: string, answer: Promise<Answer>) {
    try {
      const answered = await answer
      this.loginFailure = null
      this.failedRequestNames.delete(requestName)
      this.report()
      return answered
    } catch (error) {
      this.recordFailure(requestName, PageRequestFailure.ofError(error))
      this.report()
      throw error
    }
  }

  private recordFailure(requestName: string, failure: PageFailure | null) {
    if (failure === "request_failed") this.failedRequestNames.add(requestName)
    else if (failure) this.loginFailure = failure
  }

  private report() {
    const failure =
      this.loginFailure ??
      (this.failedRequestNames.size > 0 ? "request_failed" : null)
    if (failure === this.reportedFailure) return

    this.reportedFailure = failure
    PageFailureReport.send(failure)
  }
}

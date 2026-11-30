import { expect, test } from "vitest"

import { TimeInState } from "~/entrypoints/youtrack_pages.content/issue_facts/time_in_state"

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS
const SINCE = Date.UTC(2026, 0, 2, 12)

test.each([
  [40 * DAY_MS, "40d", "40 days"],
  [DAY_MS, "1d", "1 day"],
  [DAY_MS - 1, "23h", "23 hours"],
  [HOUR_MS, "1h", "1 hour"],
  [HOUR_MS - 1, "59m", "59 minutes"],
  [MINUTE_MS - 1, "0m", "0 minutes"],
  [-MINUTE_MS, "0m", "0 minutes"]
])(
  "has a duration of %d milliseconds as %s and as %s",
  (duration, short, long) => {
    const timeInState = new TimeInState("Open", SINCE, SINCE + duration)

    expect(timeInState.shortDuration).toBe(short)
    expect(timeInState.longDuration).toBe(long)
  }
)

test("has its start as the state and a date", () => {
  const date = new Date(SINCE).toLocaleDateString(undefined, {
    dateStyle: "long"
  })

  expect(new TimeInState("Open", SINCE, SINCE).start).toBe(`Open since ${date}`)
})

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

export class TimeInState {
  constructor(
    readonly stateName: string,
    private readonly since: number,
    private readonly now: number
  ) {}

  get shortDuration() {
    return this.duration("narrow")
  }

  get longDuration() {
    return this.duration("long")
  }

  get start() {
    const date = new Date(this.since).toLocaleDateString(undefined, {
      dateStyle: "long"
    })

    return `${this.stateName} since ${date}`
  }

  private duration(unitDisplay: "narrow" | "long") {
    const duration = Math.max(0, this.now - this.since)
    const format = (unit: string, unitMs: number) =>
      new Intl.NumberFormat("en", { style: "unit", unit, unitDisplay }).format(
        Math.floor(duration / unitMs)
      )

    if (duration >= DAY_MS) return format("day", DAY_MS)
    if (duration >= HOUR_MS) return format("hour", HOUR_MS)

    return format("minute", MINUTE_MS)
  }
}

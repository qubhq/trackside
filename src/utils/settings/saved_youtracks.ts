import type { SavedYoutrack } from "./saved_youtrack"

export class SavedYoutracks {
  constructor(readonly all: readonly SavedYoutrack[] = []) {}

  get default(): SavedYoutrack | null {
    return this.all[0] ?? null
  }

  get withTokens() {
    return this.all.filter(({ youtrackToken }) => youtrackToken !== "")
  }

  of(origin: string): SavedYoutrack | null {
    return this.all.find((youtrack) => youtrack.origin === origin) ?? null
  }

  saved(youtrack: SavedYoutrack) {
    return this.of(youtrack.origin)
      ? new SavedYoutracks(
          this.all.map((saved) =>
            saved.origin === youtrack.origin ? youtrack : saved
          )
        )
      : new SavedYoutracks([...this.all, youtrack])
  }

  removed(origin: string) {
    return new SavedYoutracks(
      this.all.filter((youtrack) => youtrack.origin !== origin)
    )
  }

  madeDefault(origin: string) {
    const youtrack = this.of(origin)

    return youtrack
      ? new SavedYoutracks([youtrack, ...this.removed(origin).all])
      : this
  }
}

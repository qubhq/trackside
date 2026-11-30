import { vi } from "vitest"
import type { Browser } from "wxt/browser"

type Omnibox = typeof Browser.omnibox
type Disposition = `${Browser.omnibox.OnInputEnteredDisposition}`
type InputChangedListener = Parameters<
  Omnibox["onInputChanged"]["addListener"]
>[0]
type InputEnteredListener = Parameters<
  Omnibox["onInputEntered"]["addListener"]
>[0]

export class FakeOmnibox {
  defaultDescription = ""

  private readonly inputChangedListeners: InputChangedListener[] = []
  private readonly inputEnteredListeners: InputEnteredListener[] = []

  get api() {
    return {
      setDefaultSuggestion: async ({
        description
      }: {
        description: string
      }) => {
        this.defaultDescription = description
      },
      onInputChanged: {
        addListener: (listener: InputChangedListener) =>
          this.inputChangedListeners.push(listener)
      },
      onInputEntered: {
        addListener: (listener: InputEnteredListener) =>
          this.inputEnteredListeners.push(listener)
      }
    }
  }

  type(text: string) {
    const suggest = vi.fn()
    for (const listener of this.inputChangedListeners) listener(text, suggest)
    return suggest
  }

  enter(text: string, disposition: Disposition) {
    for (const listener of this.inputEnteredListeners) {
      listener(text, disposition)
    }
  }
}

---
title: Derive a View's State Once, in One Model
impact: HIGH
impactDescription: the parts of one control can never disagree about what is selected
tags: composition, state, derived-state, single-source-of-truth
---

## Derive a View's State Once, in One Model

A control shows the same fact in several places: the trigger's label, the checked item in its menu,
the mode it opens in, the summary beside it. When each part reads that fact from wherever is closest,
the parts disagree the first time those places differ, and nothing in a single component's tests
can notice.

The places usually differ in one of three ways:

- **Requested against confirmed.** The address says what the user asked for, and the server's answer
  says what is true. They differ while the answer loads, when the server normalises the request (an
  "automatic" choice resolved to a range, a date clamped), and in every fixture that answers the same
  whatever it is asked.
- **Current against shown.** The newest input against the input whose result is still on screen
  (see `state-data-carries-its-snapshot`).
- **Ephemeral against persisted.** An open menu, a draft value or a focused item, against the stored
  selection.

The fix is not to read more carefully. It is to make a second reading impossible: derive the view's
state once, in one model, and hand that model to every part. The hook that owns the state builds the
model and stops returning the raw sources. A component that cannot reach the address cannot check
the address.

**Incorrect: the label and the menu read different sources**

```tsx
function PeriodMenu() {
  const { choice, period, isChoosing, chosenDates } = usePeriod()
  // label: the server's answer, or the request while it loads
  const shown = isChoosing ? choiceAndDatesOf(choice, chosenDates) : { choice: period.shownChoice, dates: period.dates }

  return (
    <DropdownMenu>
      <Trigger>{labelOf(shown.choice)}</Trigger>
      {/* checked item: the address, always */}
      <RadioGroup value={choice}>{/* ... */}</RadioGroup>
    </DropdownMenu>
  )
}
```

The label says "Custom", the menu checks "Last 7 days", and both are right about the source they
read.

**Correct: one selection, built where the state is owned**

```ts
class PeriodSelection {
  constructor(readonly period: Period, private readonly requested: PeriodInput | null) {}

  get choice() {
    return this.requested?.choice ?? this.period.choice
  }

  get shownChoice() {
    return this.requested?.choice ?? this.period.shownChoice
  }

  get isCustom() {
    return this.shownChoice === PeriodChoice.Custom
  }
}

function usePeriod() {
  // ...address, query...
  const selection = useMemo(
    () => (period == null ? null : new PeriodSelection(period, isPlaceholderData ? input : null)),
    [period, isPlaceholderData, input],
  )

  return { selection, choosePreset, chooseDates } // no raw choice, no raw dates, no loading flag
}
```

```tsx
function PeriodMenu({ selection }: { selection: PeriodSelection }) {
  return (
    <DropdownMenu>
      <Trigger>{labelOf(selection.shownChoice)}</Trigger>
      <RadioGroup value={selection.choice}>{/* ... */}</RadioGroup>
    </DropdownMenu>
  )
}
```

The rule that chooses between the request and the answer ("the request while its answer loads, the
answer once it lands") now lives in one place, and every part of the control follows it.

### Derived facts are getters on the owner, not expressions in components

The same goes for facts derived from data. `firstDayWithUsers ?? range.dateFrom`, written in five
components, is five rules, and one of them is eventually written with a different fallback. Put each
derived fact on the object that owns the data (`comparison.isFirstDay`,
`comparison.includesToday`) and let components read it.

### Related UI state is one machine

Two overlays behind one trigger, a menu and the calendar it leads to, are one state with
transitions: closed, menu, calendar, and back. Hold them in one hook that owns the transitions
(open the calendar after the menu closes, go back to the menu, toggle from the trigger) rather than
two booleans that separate handlers flip. Whether the trigger opens the menu or the calendar is then
a question the model answers from the same selection the label reads.

### The tell during review

- A hook returns both a request and an answer, or a value and the flag that says which version it is.
- A component combines two sources with `??` or a ternary to decide what to show.
- The same expression over the same data appears in more than one component.
- A story only passes because its fixture's answer happens to match what the story requested.

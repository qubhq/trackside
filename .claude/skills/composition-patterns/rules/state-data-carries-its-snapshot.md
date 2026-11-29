---
title: Data Carries the Snapshot It Was Loaded For
impact: HIGH
impactDescription: numbers on screen are never described by facts about a different request
tags: composition, state, snapshots, loading, consistency
---

## Data Carries the Snapshot It Was Loaded For

Keeping the previous result on screen while the next one loads (`state-preserve-content-while-refetching`)
puts two versions of the state on screen at once: the input whose result is shown, and the newest
input, still being fetched. Every fact used to draw a result has to come from the version that
produced it. The ranges a number was counted over, whether today is included, whether there is
anything to compare yet, the first day a line starts at: these are facts about that result, not
about the newest input.

When a component reads its data from the kept result and those facts from the newest input, the
screen briefly lies. It shows thirty days of numbers labelled with a one-day period, a "+ today" end
on a line that never included today, or a "nothing to compare yet" message over numbers that compare.
Each read is correct, so no test of either catches it. The window is short, but it opens on every
change, and it is where people look.

The structural fix has two halves:

1. **A data hook takes one input object and returns the data with the input it belongs to.** The
   input is the one value object that describes the request (a comparison, a query), not several
   parameters that describe the same thing. While the next result loads, the hook returns the kept
   data together with the input it was loaded for.
2. **Every fact about the data is read from the returned input,** through getters on it, never from
   the period, the address or a prop that describes the newest request.

**Incorrect: kept numbers, current facts**

```tsx
function Changes({ period, comparison }: Props) {
  const { data, comparison: shown } = usePerformance(campaignId, period, comparison)

  return (
    <>
      {period.wait == null ? <LargeChanges data={data} comparison={shown} /> : <WaitMessage wait={period.wait} />}
      <UsersLine
        days={data.recent.days}
        firstDay={period.firstDayWithUsers ?? period.recent.dateFrom}
        today={period.includesToday ? data.today : null}
        comparison={shown}
      />
    </>
  )
}
```

The numbers and the line come from `shown`. The wait message, the line's start and its today come
from `period`, which already describes the next request.

**Correct: one snapshot, asked for everything**

```ts
class PerformanceComparison {
  constructor(readonly recentRange: DateRange, readonly earlierRange: DateRange, readonly periodFacts?: PeriodFacts) {}

  get includesToday() {
    return this.periodFacts?.includesToday ?? false
  }

  get wait() {
    return this.periodFacts?.wait ?? null
  }

  dailyValuesSinceFirstUsers(rows: Day[], read: (day: Day) => number) {
    /* ... */
  }
}

function usePerformance(campaignId: string, comparison: PerformanceComparison) {
  const { data, isPlaceholderData } = useQuery(variablesOf(campaignId, comparison), { placeholderData: keepPreviousData })

  return { data, comparison: useComparisonOfShownData(comparison, isPlaceholderData) }
}
```

```tsx
function Changes({ comparison }: Props) {
  const { data, comparison: shown } = usePerformance(campaignId, comparison)
  const { wait } = shown

  return (
    <>
      {wait == null ? <LargeChanges data={data} comparison={shown} /> : <WaitMessage wait={wait} />}
      <UsersLine days={data.recent.days} today={data.today} comparison={shown} />
    </>
  )
}
```

`UsersLine` asks `comparison` where its line starts and whether today is included. No caller passes
those facts in, so none can pass them from the wrong version.

### Rows carry their snapshot too

A list built from a kept result (location rows, table rows) renders with the snapshot of that
result: pass the returned input to the rows, or read it from the model the rows were built with.
Never hand the rows the newest period alongside data counted for the previous one.

### The tell during review

- A component takes both a `period` (or `filters`, or `query`) and the result loaded for it, and reads
  facts from the first while drawing the second.
- A hook's parameters include two descriptions of one request (`period` and `comparison`, `filters`
  and `variables`).
- A guard such as `includesToday ? today : null` repeated at every call site of a component, instead
  of the component asking its snapshot.
- Stories only cover settled states. Add one that changes the input while the old result is still on
  screen.

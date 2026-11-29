---
title: Keep Showing Data While the Next Query Loads
impact: HIGH
impactDescription: refining a view never blanks it or shifts layout twice in 200ms
tags: composition, state, loading, ux
---

## Keep Showing Data While the Next Query Loads

A full-region loader answers one question: *what do I show when there is nothing
to show?* That question comes up once, on first paint. Every fetch after that
happens while an answer is already on screen, and the user asked to refine it,
not to have it taken away.

When a search term, filter, sort, page or tab change swaps the whole region for a
spinner or a skeleton, three things go wrong at once:

- **Context is destroyed.** The rows someone was reading disappear because they
  typed one more character, and they cannot compare the new result to the old one.
- **Layout shifts twice in ~200ms** — content, loader, content — each at a
  different height. Controls move under the cursor and the scroll position is lost.
- **It communicates less, not more.** A blank region does not say "your new search
  is running". It looks identical to a cold load, a logout, or a crash.

Keeping the previous result on screen and marking it as refreshing costs one small
indicator and tells the user strictly more than an empty box does.

### The bug is a single `loading` boolean

Data fetching has two distinct states and they deserve different UI:

- **Nothing to show yet** — no data for this view at all. The region has no
  content, so a loader or skeleton is the content. This is first paint.
- **Something to show, newer data coming** — a request is in flight while a
  previous result is still valid enough to read. This is every refinement.

One boolean covering both is what produces the flash. In TanStack Query these are
`isPending` and `isFetching`; other libraries name them differently and some give
you only `loading`, in which case derive the distinction yourself from whether you
are holding a previous result. Whatever the names, the region-level loader is
driven by *emptiness*, never by *activity*.

Retention also has to be switched on. A cache keyed by query variables treats a
new search term as a new key with nothing in it, so "nothing to show yet" becomes
true again on every refinement unless the previous result is carried over
(`placeholderData: keepPreviousData`, `keepPreviousData`, `useDeferredValue`, or a
ref holding the last success — the mechanism matters less than the intent).

**Incorrect: every refinement re-enters the first-paint branch**

```tsx
export function AssetsView({ searchTerm }: Readonly<AssetsViewProps>) {
  const { data, isPending } = useInfiniteGetAssetsQuery({
    query: { name: searchTerm ?? undefined },
  })
  const assets = data?.pages.flatMap((page) => page.assets) ?? []

  // searchTerm is part of the query key, so isPending is true again on every
  // change: grid -> full-height loader -> grid, for a 200ms request.
  return (
    <LoaderWrapper loading={isPending}>
      {assets.length === 0 ? <NoResults /> : <AssetGrid assets={assets} />}
    </LoaderWrapper>
  )
}
```

**Correct: the loader is for emptiness, the indicator is for activity**

```tsx
export function AssetsView({ searchTerm }: Readonly<AssetsViewProps>) {
  const { data, isPending, isFetching } = useInfiniteGetAssetsQuery(
    { query: { name: searchTerm ?? undefined } },
    { placeholderData: keepPreviousData },
  )
  const assets = data?.pages.flatMap((page) => page.assets) ?? []

  return (
    <LoaderWrapper loading={isPending}>
      <div aria-busy={isFetching} className={cn('transition-opacity', isFetching && 'opacity-60')}>
        {assets.length === 0 ? <NoResults /> : <AssetGrid assets={assets} />}
      </div>
    </LoaderWrapper>
  )
}
```

### Where the indicator goes

Put it on the control that caused the fetch, in space that control already
occupies. A search input has a trailing icon slot: swap the magnifier for a
spinner and nothing reflows. A filter chip, a sort header and a tab can each carry
their own busy state the same way. Failing that, a region can carry a thin
progress bar in a header row whose height is already reserved.

The test is mechanical: **the indicator appearing must not move a single pixel of
content.** Anything that inserts a new block into flow — a spinner row above the
grid, a text line that says "Loading…", a skeleton appended to the list — has
reintroduced the shift you were avoiding.

When the control and the data live in different components, lift the query to
whoever owns both rather than threading a boolean down (see `state-lift-state`):

```tsx
<AssetsSearchInput value={searchTerm} onChange={setSearchTerm} busy={isFetching} />
```

```tsx
<Input
  value={value}
  onChange={onChange}
  endIcon={busy ? <LoaderIcon className="animate-spin" /> : <SearchIcon />}
/>
```

### Terminal states are derived from settled data, not from in-flight data

"No results found", "0 items", an error illustration and a disabled action are all
claims about an answer. Rendering them from a result that is still loading makes
them flash a lie between keystrokes — the same defect as the blank flash, wearing
different clothes. Keep showing the previous answer until the new one arrives, and
let the empty state appear only when the fetch that produced it has settled.

For the same reason, do not disable the control while the fetch runs. The user
must be able to keep typing, and a request they have already superseded is not a
reason to lock the keyboard.

Debouncing input is worth doing, but it is a different concern: it reduces how
many requests you fire, not what the screen does when one is in flight. A debounced
view with no retention still flashes, just less often.

### When a full loader is still right

Retention is about staleness, not identity. Keep the old data whenever it is a
previous answer to the *same* question. Replace it when it answers a different
one — switching account, workspace, tenant or entity means the rows on screen now
belong to someone else, and showing them is misleading rather than merely stale.
Same when the shape changes so completely that the old content is not a
recognisable version of the new (a list becoming a chart).

If retention would keep more than the user can make sense of, that is a signal
about the fetch, not a reason to blank the view: an infinite list holding ten pages
will stay tall through the refetch and then snap back to one page. Retaining only
the first page, or reserving the region's height, both beat an empty screen.

### When the loader does show, it is delayed and it stays

Emptiness earns a loader, and the loader still has to be paced. Shown the instant
a request starts, it flashes for every load that finishes in 100ms; hidden the
instant the request ends, it flickers when the load finishes just after it
appeared. Drive its visibility through `useSpinDelay`, for the first page and for
every next page of an infinite list, and make it a skeleton shaped like the
content:

```tsx
const { data, isPending, isLoading, isFetchingNextPage } = useInfiniteQuery(options)
const showFirstPageSkeleton = useSpinDelay(isLoading, spinDelayOptions)
const showNextPageSkeleton = useSpinDelay(isFetchingNextPage, { ssr: false })
```

The `ssr` option decides what happens before the app has hydrated, and the two
apps differ:

- **Display renders on the server.** A loader that is part of the server-rendered
  page keeps the default (`ssr: true`): a load already in flight shows its loader
  at once, in the server HTML and in the first client render alike, so hydration
  matches and the region is never blank for the length of the delay. A load that
  can only start in the browser, such as a next page, a search or a drawer opened
  by a tap, passes `{ ssr: false }`.
- **The Dashboard renders only in the browser.** Nothing is server-rendered, so
  every call passes `{ ssr: false }`; with the default, a loader that mounts
  already loading skips the delay.

The branch that renders the skeleton reads the delayed value before it reads the
data, so the minimum duration holds even when the data has already arrived. While
the delay runs the region shows what it showed before, and a surface with nothing
else to show, such as a popover, stays closed.

### The tell during review

- `loading={isPending}` on a region whose query key contains something the user
  edits — a search box, a filter, a sort, a page cursor
- an empty state, error state or count rendered while a request is in flight
- a spinner that *replaces* content instead of annotating it
- an input disabled or remounted for the duration of its own query
- a "loading" element added to the flow above or inside the list
- a loader or skeleton rendered straight from `isPending` or `isFetchingNextPage`,
  with no `useSpinDelay` between them

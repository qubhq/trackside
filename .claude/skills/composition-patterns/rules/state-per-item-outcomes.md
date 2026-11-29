---
title: Report Per Item, Inside the Item
impact: HIGH
impactDescription: one bad item stops costing the user every other item
tags: composition, state, errors, ux
---

## Report Per Item, Inside the Item

When someone hands a component many things at once — files dropped on an uploader, rows ticked in a
table, records chosen for import — the list is the report. Each item carries its own state and its
own reason for failing, and the summary is counted from those, never asserted on its own.

The failure this prevents is ordinary and expensive. Twelve videos are selected, one is over the
duration limit, and the component rejects all twelve with *"Invalid file"*. Eleven good uploads did
not happen, nothing on screen says which file was the problem, and the only recovery is to select
everything again and guess. The same shape appears in a bulk delete that reports "some items failed",
and in an import that says "3 of 10 imported" without naming the seven.

### Partition, do not gate

`every` and `some` over a user's selection are the tell. They turn a per-item fact into a verdict on
the whole batch, and they discard which item produced it in the same expression.

**Incorrect: one bad file rejects the drop**

```tsx
async function onFilesPicked(files: File[]) {
  if (!files.every((file) => file.type.startsWith('video/'))) {
    toast.error(t('media:onlyVideoFiles'))
    return
  }

  const durations = await Promise.all(files.map(readDuration))
  if (durations.some((duration) => duration > MAX_DURATION_SECONDS)) {
    toast.error(t('media:videoTooLong', { seconds: MAX_DURATION_SECONDS }))
    return
  }

  await uploadAll(files)
}
```

**Correct: split, start the good ones, keep the rejects on screen**

```tsx
async function onFilesPicked(files: File[]) {
  const checked = await Promise.all(files.map(async (file) => ({ file, reason: await rejectionReason(file) })))
  const accepted = checked.filter((item) => item.reason == null).map((item) => item.file)
  const rejected = checked.filter((item) => item.reason != null)

  addRejected(rejected)
  await uploadAll(accepted)
}
```

The rejected entries join the same list the uploads live in, so one place renders both and the user
sees eleven files climbing while the twelfth explains itself.

### The item's state is a status *and* a reason

A three-value status with no reason is the most common half-fix: the UI can say *failed* and nothing
more, and the `catch` that knew why has already discarded it.

```tsx
// Incorrect — the reason is thrown away at the only point it was known
catch (_error) {
  setStatus(file, 'failed')
}

// Correct — the reason travels with the item
catch (error) {
  setStatus(file, { status: 'failed', reason: toUploadFailureReason(error) })
}
```

Reasons are a closed set, not free text, so the component renders one message per reason and one
fallback for the reason it does not know. Keep the same set for checks made locally and failures
reported by the server: the user should not get two different explanations depending on where the
same fact was noticed. And write each message so it says what to do — *"This video is longer than 10
seconds. Trim it and upload it again"* rather than *"Invalid file"*.

### Failures stay actionable

- **Keep the selection.** Clearing it before the work means a partial failure leaves the user
  reconstructing by eye which items still need attention. Failed items stay selected; retry then
  acts on exactly them.
- **Retry the failed subset**, never the original input — the items that succeeded would be redone.
- **Offer retry only where the reason allows it.** A timeout is worth another attempt; a file that
  is too long will fail identically forever, and a button promising otherwise wastes the user's time
  instead of pointing at the fix.
- **Let successes land.** They complete, appear and are usable while the failures sit unresolved.

### The summary is counted, not claimed

A promise-shaped toast has two slots, success and error, while the outcome has three: all, some,
none. It will therefore report one of the two extremes for the middle case, and it always picks the
misleading one — usually declaring total failure over work that mostly succeeded.

```tsx
// Incorrect — two slots for three outcomes, and neither names an item
toast.promise(Promise.all(ids.map(remove)), {
  loading: t('media:deleting'),
  success: t('media:deleteSuccess'),
  error: t('media:deleteFailure'),
})

// Correct — outcomes drive both the list and the summary
const outcomes = await removeAll(ids)
const failed = outcomes.filter((outcome) => outcome.status === 'failed')
setOutcomes(outcomes)
```

Worth knowing while you are there: `Promise.all` over calls that a `map` has already fired does not
stop the others, it only stops watching them. The deletes keep going and mostly succeed while the
toast announces failure, so the screen ends up contradicting the data.

A count in a toast is a pointer at best. The place a person can act is the list, and that is where
the per-item reason belongs.

### The tell during review

- `every`, `some` or a `find`-then-return used as a gate over items the user supplied
- one toast whose text contains "some", or a bare count, for an operation over many items
- a per-item status union with no room for a reason, or a `catch` that drops the error
- the selection cleared before the operation rather than after it
- a failed item disappearing from the list instead of staying in it
- a retry control that resubmits everything, or that appears on a deterministic failure

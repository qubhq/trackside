# Errors and failures

Read this when handling errors, defining an error class, parsing outside input, processing many
items, or adding a validation or limit.

## Contents

- Errors and edges
- An error is a contract too
- Independent items fail independently
- Every limit needs an authority behind it

## Errors and edges

Handle errors where uncertainty actually enters the system: I/O, user input, external calls,
parsing. Validate at the boundary and fail fast, so invalid state never propagates inward.

Inside that boundary, don't defensively guard invariants the type system or the caller already
guarantees — those guards are noise that hides the real checks.

Throw named, specific errors rather than `new Error("something went wrong")`, give each the code and
status of its audience (*An error is a contract too*), and never swallow one: every `catch` either
handles it or rethrows with context attached.

**Logging is not handling.** `catch (e) { log.error(e); return }` reads like diligence and is a
swallow whenever the failure leaves something outside this process inconsistent — an orphaned remote
resource, a half-applied write, a row that now disagrees with the system of record — and nothing
retries or reconciles it. The log line goes to a place nobody reads unless already alarmed, so the
inconsistency accumulates silently and is discovered, eventually, as a bill or a support ticket.
Handling means the invariant is restored: a retry that will actually run, a compensating write, a
recorded state that a later pass picks up. If you cannot name which of those it is, rethrow.

This bites hardest in background jobs, sweeps and batch loops, because there the argument for
continuing is strongest and worst: *don't fail the whole batch over one bad row.* That trades a loud
failure a developer would fix once for a quiet leak that recurs forever. Fail, let the operator see
it, fix the cause, run again — the sweep is idempotent and rerunnable, which is exactly why crashing
is cheap. Continuing is right only when the failure is already reconciled: a delete that 404s has
reached the goal state, so it is a success in disguise, not an error you are choosing to ignore.
Enumerate those cases explicitly and let everything else out.

**Do not conflate "nothing to do" with "I don't recognise this."** Code that interprets a foreign
payload — a webhook body, a provider's status enum, a third-party error code — has three outcomes,
not two: values you act on, values you knowingly ignore, and values you have never seen. Returning
`null`/`undefined`/`false` for both of the last two collapses them, and the caller then treats a
brand-new value the provider started sending as a routine no-op. The failure is invisible by
construction, because the shape of the code says everything is fine.

Model the two separately: enumerate every known value explicitly, including the ones you ignore, and
make the fall-through throw a named error. Then close it at the type level too, so a value added to
the union is a compile error rather than a production surprise:

```ts
default: {
    const unhandled: never = status
    throw new UnknownProviderStatusError(unhandled)
}
```

The compile-time half catches the values you knew about; the runtime half catches the ones the
provider adds without telling you, which is the case you cannot type your way out of. Both halves
are load-bearing. And on an endpoint you do not control — a webhook, a callback — failing loudly is
the *cheaper* option, not the risky one: the sender retries, and you get a trace instead of a row
that silently stopped moving.

## An error is a contract too

An error is what callers catch and what the error filter forwards, so it obeys the same rule as a
field in a contract — and breaks it more often, because the natural place to write one is inside the
adapter, in the adapter's words (see *A dependency's vocabulary stops at its adapter* in
[boundaries.md](boundaries.md)). Four things decide it:

- **On the server, every error extends the application's error base, and its code and status declare
  the audience.** Asked for in review. Find that base class before writing the first error (often
  `ApplicationError` or `AppError`, with a `code` that resolves through localised message files).
  Where the codebase has none, give each error its own named class and say that a base is missing
  rather than inventing one in passing. A failure a client can act on has a code of its own, which
  resolves to a translation, and a status the client branches on; its message is copy. Any other
  failure, one thrown for the code that catches it (a retry policy, a state machine, a worker
  choosing between retry and dead-letter, such as a `CacheUnavailableError`), takes the generic code
  and a 500, and the client sees the generic code. An error a script throws is the one exception,
  since no filter ever sees it; a plain custom-error base (`CustomError` from `ts-custom-error`,
  say) is enough there.
- **The name says what failed, in the caller's terms, never who was asked.** `VideoDeleteError`,
  not `AcmeVideoDeleteError`; `FileNotReadyError`, not `AcmeFileNotActiveError` — which names the
  vendor *and* its status word. The folder carries the vendor's name, because it is the thing you
  replace; what it throws, returns and emits is in your vocabulary, so a swap renames nothing a
  caller catches and moves no code or locale string.
- **The message is on the wire.** Whatever the error filter forwards is contract. Check what yours
  sends: when that includes the message, as it commonly does, the message goes verbatim to the
  browser's network tab and to every external consumer, whether or not a screen renders it. That holds
  for an error with the generic code too. The vendor's id, status and response text stay out of it.
  The vendor's error rides on `cause`, which the error filter must never send, and the adapter's
  `catch` logs the status and body as structured fields — that is where "log it for our own
  monitoring" lives.
- **The folder says it before the file is opened.** A module's contract folder (`models/`, say)
  holds the API models, inputs, enums and events, and every error beside them, one file per class,
  whether a client can act on it or not; the code inside the file says which. Where there is such a folder, an
  error in a separate `errors/` folder, or a server error extending anything but the application's base
  outside a script, breaks the rule. A codebase that files all its errors another way keeps its way.

```
✗ media/models/acme-video-delete.error.ts
      class AcmeVideoDeleteError extends ApplicationError
      super(`Video ${id} could not be deleted at Acme. Errors: ${errors}`, GENERIC_CODE, 500)
✓ acme/models/video-delete.error.ts
      class VideoDeleteError extends ApplicationError
      super(`Video ${id} could not be deleted`, GENERIC_CODE, 500, undefined, { cause })
   adapter:  logger.error({ video: id, status: error.status, message: error.message }, 'Video delete failed')
             throw new VideoDeleteError(id, error)
```

## Independent items fail independently

Work that fans out over many items has no single outcome. Each item succeeds or fails on its own,
each failure carries a reason attached to that item, and one item's failure neither cancels,
discards, nor rolls back its siblings. The operation's status is *derived* by counting the items' —
all, some, none — and that middle value is the one most code never models. It is why someone who
drops twelve files and picks one bad one is told that nothing was uploaded.

**Decide first whether you have many items or one.** The test: would a reader of the data, after a
partial application, see something impossible? If yes, this is a single operation that happens to
touch several rows, and it must fail entirely. Five shapes give that away:

- **A conserved quantity is split across the writes** — a debit with its credit, an allocation with
  the balance it draws down, a commission with the account it comes out of. Half of this invents or
  destroys money.
- **A record is meaningless without its dependents** — an account without its roles, a workspace
  without the settings that make it usable, a parent whose required children never arrived. The
  partial result is not a smaller version of the whole, it is a broken one.
- **The write replaces a set** — clear-then-insert of an inventory, a permission list, a tag set.
  The new set *is* the value; half a set is not a shorter set, it is a different and wrong one.
- **A read decides a write under contention** — checking that units remain and then decrementing,
  claiming the last seat. Atomicity here is about the race, not about the batch, and it is worth
  naming separately so nobody "fixes" it into per-item handling.
- **An idempotency key is written with the effect it guards** — the event id committed together with
  the balance change it authorised. Split them and the same message processes twice.

The same family, phrased for cases you have not met yet: reordering that must leave positions
contiguous, double-entry postings, reservations against limited stock, a publish that ships every
page of a version or none, one step of a migration.

Everything else is many items: files dropped on an uploader, rows selected for deletion, records
imported from a sheet, invitations, notifications, thumbnails regenerated, one change applied across
every workspace. Nothing is conserved across them, each is complete alone, and a person is waiting to
learn which ones worked.

**Give every item a reference before the work starts.** You cannot report "this one, and here is
why" without a name for *this one*. Items being created have no server id yet, so the caller
supplies the reference and every layer echoes it back on the outcome. Correlating by array position
works right until something filters, retries, or reorders — and by then the failure is attributed to
the wrong item, which is worse than not reporting it.

**Make the failure reason a closed set, shared by every layer that can produce it.** A cheap
pre-check on the caller's side and the authoritative check at the far end are the same fact
discovered in two places; if each invents its own wording, the user gets two different explanations
for one problem. Enumerate the reasons once, give the set an `UNKNOWN` member because a dependency
will eventually fail in a way you did not enumerate, and keep the raw third-party detail beside the
mapped reason for logs rather than inside the contract. Each reason also settles whether retrying
can possibly help: a timeout can, a file that is too long cannot, and only the reason knows which.

**Isolate execution per item.** The `try` goes inside the item's own function, not around the loop.
Be precise about what the combinators do, because the usual mental model is wrong: `Promise.all`
over already-started work does not stop the siblings, it stops *watching* them — every call was
fired by the `map`, they keep running, and most of them succeed while your error path reports total
failure. A sequential `for` loop with `await` does stop for real, which is a legitimate choice when
each item is expensive, but then the untried remainder is a third outcome you owe the user. Once
every item resolves to an outcome instead of rejecting, `Promise.all` is safe again; `allSettled` is
what you reach for when you cannot make that guarantee.

**Record the outcome before compensating.** When a failed item leaves something behind — an orphaned
remote resource, a half-written row — cleaning up is part of that item's handling, but it must not
be able to swallow the item's result. Mark the failure first, compensate second, and give the
compensation its own error path. Otherwise a failing cleanup leaves the item stuck in its in-flight
state forever, and nothing ever reports it.

**Retry means the failed subset, which is what forces idempotency.** Re-running the original input
redoes work that already succeeded, so the retry path takes the failed references and the item-level
operation is safe to run twice. This is the same reason removing something already removed should
be a success rather than an error.

```ts
type ItemOutcome<TRef> =
    | { ref: TRef; status: 'succeeded' }
    | { ref: TRef; status: 'failed'; reason: RemovalFailureReason }

async function removeAll(refs: AssetRef[]): Promise<ItemOutcome<AssetRef>[]> {
    return Promise.all(
        refs.map(async (ref) => {
            try {
                await remove(ref)
                return { ref, status: 'succeeded' as const }
            } catch (error) {
                return { ref, status: 'failed' as const, reason: toRemovalFailureReason(error) }
            }
        }),
    )
}
```

**A machine caller is one item, not many.** A webhook handler or a queue worker processing a single
event has one unit of work: throwing so the sender retries or the job dead-letters is correct there,
and the guidance about sweeps failing loudly still stands, because a sweep is rerunnable for free and
nobody is waiting on a partial answer. This rule applies where a person handed you a list, and the
cost of failing the whole thing is their other eleven items.

## Every limit needs an authority behind it

For each cap, threshold, format check or allow-list in a change, name the thing that actually imposes
it: a provider's documented limit, a column width, a legal or billing rule, a product decision
someone made. If you cannot name it, you invented the constraint, and an invented constraint is a
feature you are quietly removing from users — with an error message that blames them for it.

Two failure modes, and the second is the one that catches you on someone else's code:

- **The limit was never real.** Somebody wrote a plausible number early, it looked responsible, and
  it survived. Plausible is not an authority.
- **The mechanism you chose already dissolves it.** Resumable and chunked upload protocols exist so
  that size stops being the thing that can fail; streaming and pagination exist so that volume does.
  Reimposing the very limit the mechanism was adopted to remove defeats the reason for adopting it,
  and it usually happens because the guard was written before the mechanism and nobody revisited it.
  When a piece of infrastructure looks like overkill, work out which constraint it was chosen to
  answer before you add guards on top of it — and then check the *real* constraint is the one you
  are enforcing. Systems generally have one; it is often a different dimension from the obvious one
  (duration rather than bytes, cardinality rather than payload size, rate rather than total).

Reviewing has its own version of this: **an existing check is not evidence that the constraint is
real.** When you are auditing code, a validation you find is a claim to verify like any other. The
pull is to harden it — make it reachable, give it a better error, move it to the boundary — because
that feels like improving the code, and it is the one direction that never questions whether the
check should be there at all. Ask that first; a cap with no authority is deleted, not tightened.

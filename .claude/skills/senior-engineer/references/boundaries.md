# Boundaries and vendors

Read this when adding or reshaping a module, service or API surface, and when code talks to a third
party: an SDK, a provider's API, a webhook, a foreign payload.

## Contents

- Settle the boundary before writing code
- When the question is which bounded contexts exist
- A dependency's vocabulary stops at its adapter (including the vendor's own module, and moving
  misplaced knowledge)

## Settle the boundary before writing code

**When the change needs a boundary, settle it before writing code.** Not every task does; a bug fix
doesn't. But when you're adding a module, a service, or an API surface:

- Draw boundaries around **invariants and ownership**, not around CRUD screens or data shape. Ask
  what must be true at all times, and who is responsible for keeping it true.
- Prefer a **module boundary over a service boundary** unless independent deployment, ownership, or
  scaling pressure is real today. Distributed transactions and fractured observability are a steep
  price for an org chart that hasn't happened yet.
- Design **contracts after** the boundary is clear, starting from what consumers need rather than
  from your internal data shape. Make idempotency, concurrency, and error semantics explicit; prefer
  additive evolution.
- **Ship the plural with the singular** when a list will consume a read per item. A contract offering
  only `thing(id)` forces every consumer into one request per row, and no amount of client-side care
  can undo that — the endpoint has decided how many requests the screen makes. Beware the plural that
  already exists but does a different job: a paged search that happens to filter by ids is not a
  by-ids lookup, and bending one into the other with a flag is how two operations become one that
  does neither well.
- **Write the failure story.** If you can't say how retries, partial success, and correction work,
  the design isn't finished. If nobody owns recovery, the boundary is decorative.
- Two modules that change together on every feature are one module that hasn't admitted it yet.
- **A boundary is real only when dependency direction, data ownership, and failure handling agree.**
  If one module owns the table but another decides when it changes, or nobody owns correction when a
  call fails halfway through, the line is decoration. Sharing database tables across a boundary is
  the most common way this quietly goes wrong.
- **Settle where consistency must be strong before anything else.** A split that reads cleanly often
  turns out to need read-your-write inside a single screen, and finding that out afterwards means
  either an awkward retreat or a support burden nobody agreed to carry.
- **Reporting boundaries and transactional boundaries are usually different.** Query convenience is a
  poor reason to move write ownership. If analytics wants everything in one place, that is a read
  model, not a merge.
- **Let the non-domain forces speak.** Multi-tenancy, data residency, audit obligations, and who
  carries the pager are architecture inputs when a boundary is meant to last. Domain language alone
  will not surface them, and they are expensive to retrofit.
- **Split commands from queries when it clarifies, not by default.** The same caution applies to
  events: choreography with no named owner for replay and correction produces shared confusion rather
  than decoupling.

## When the question is which bounded contexts exist

For a full decomposition, where the question is which bounded contexts exist at all rather than where
one module ends, write down three things beyond the boundaries themselves:

- **A consistency map.** For each use case, where one transaction is required, where an idempotency key
  guards a retry, and where eventual consistency is acceptable.
- **Compatibility by audience.** A public or partner-facing API, an internal synchronous call and an
  asynchronous event each promise something different. Name which one each contract is before deciding
  how it may evolve: a contract that must survive several generations of clients needs behavioural
  compatibility, not only field-level compatibility, and public and internal orchestration APIs need
  not look alike.
- **An ADR outline.** The decision, the options considered, why the chosen one won and why each other
  one lost, and the risks left to follow up.

## A dependency's vocabulary stops at its adapter

Every third-party dependency has a vocabulary: status strings, error codes, enum members, sentinel
values, id formats. That vocabulary is the vendor's implementation, not your domain's language, and
the code that talks to them is the only place it belongs. Translate it there into terms you own, and
let everything inward speak only your terms.

The check is a thought experiment, and it takes ten seconds: **if you swapped this dependency
tomorrow, how far would the change reach?** If the answer includes a screen, a translation file, or
a consumer in another repo, the vocabulary escaped. What looked like a swappable dependency has
quietly become part of your public contract, and nobody decided that — it happened one pass-through
field at a time.

Three properties make the translation hold:

- **It is total.** Every value the vendor can produce maps to one of yours. You cannot enumerate what
  a third party will add next, so your set needs an explicit `UNKNOWN`/`OTHER` member and the
  mapping's fall-through goes there. A mapping that only covers today's list will meet tomorrow's.
- **Your terms are a closed type in the contract**, not a free-form string. If consumers branch on a
  value, they need to be able to *discover* the cases and check they handled them all. A `String`
  that everyone switches on is an untyped protocol: a new client has no way to learn the set, no one
  can prove exhaustiveness, and adding a case is an invisible change that silently falls into
  someone's `default`.
- **The raw value does not travel alongside it** "just for debugging". Anything in the contract will
  eventually be branched on, and then you have two protocols and the vendor is locked in again. Raw
  values belong in logs and telemetry, where nothing takes a dependency on them.

```
✗ contract: errorReason: String        consumer: switch (reason) { case 'ERR_CODEC_X': … }
✓ contract: failureReason: MediaFailureReason!   (TOO_LONG | UNREADABLE | UNKNOWN)
   adapter:  ERR_CODEC_X, ERR_BAD_MUX → UNREADABLE;  anything unrecognised → UNKNOWN
```

The consumer now renders one message per reason it knows, and its `UNKNOWN` branch covers both "the
vendor invented something" and "the server is newer than this client" — two problems it would
otherwise have had no way to distinguish from a typo.

An error an adapter throws is part of the same contract; see *An error is a contract too* in
[errors-and-failures.md](errors-and-failures.md).

**A vendor is a module of its own, and it does not know your domain.** Everything that speaks to a
vendor lives in one top-level module named for it — `acme/` beside the domain modules, as `stripe/`
or `cloudflare/` would be — whichever domains use it. Its services return the vendor's vocabulary as
a closed type in the vendor's own words, never a domain model, an API enum or an error with a client
code; the moment a file under `acme/` imports from a domain's contract folder, the vendor has learned
the domain and every other consumer of the module inherits that coupling. The domain that calls it
owns the translation, in a folder named for the provider inside the domain module (`media/acme/`, or
`video/cloudflare-stream/` in a video domain): the mapper into domain terms, the listener for what
the vendor reports, and the errors those two throw. A domain service touches a vendor value only to
hand it to that mapper. And only the domain that owns the stored thing imports the vendor module at
all: everything else asks that domain — the media domain's own download method, never the vendor's
client — so the domain alone decides where its things live, and a second backend is one module's
change instead of every caller's.

Upward, the vendor module never calls a domain service — that is a cycle drawn through two modules
that would then be one. A webhook verifies, parses and emits an event in the vendor's terms
(`AcmeVideoStateReportedEvent`, carrying the vendor's state object), and it awaits the listeners it
emits to, so a failing listener still fails the delivery and the vendor retries (with
`@nestjs/event-emitter`, `emitAsync` awaits every listener and rejects if one does, while `emit` is
fire-and-forget). The domain's listener decides whether the report concerns it at all. The swap test
now has two halves and both must hold: replacing the vendor deletes `acme/` plus one folder per
domain, and a domain module reads without opening the vendor's, because the vendor's words stop at
the mapper.

This is the same instinct as *Every limit needs an authority behind it* (in
[errors-and-failures.md](errors-and-failures.md)), pointed the other way: there you ask who imposes a
constraint you are enforcing; here you ask who owns a word you are speaking.

**When code is awkward because it holds knowledge from another layer, move the knowledge — do not
polish it in place.** This is the failure mode to watch for during review specifically, because the
pull is always toward improving the thing in front of you. You rename the function, tidy the switch,
give the fallback a better message — and every one of those makes the misplacement more permanent
and better camouflaged. Before improving a block, ask what this file is doing knowing this at all. A
switch over values the file did not define is the clearest tell there is.

**The same holds for a storage encoding inside one module.** We prefer translating it once where
values are read and once where they are written, so the code between works in a single encoding.
A module that stores money in minor units reads them as amounts the moment it reads the rows, and
writes minor units back only when it writes them; nothing in between needs a method to say which
encoding a value is in. When we catch ourselves writing a method that converts a value it was handed
in the other encoding (`fromStoredAmount(amount)`), we prefer moving that conversion to where the
values are read, and the method goes away. A schedule class, for example, reads an interval stored
as ending at 23:59 as a range ending at midnight (minute 1440), and writes 23:59 back only when it
produces stored intervals.

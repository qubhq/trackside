# Naming

Read this before adding or renaming anything a reader will see: identifiers, fields, files, test
titles, error messages, schema descriptions.

## Naming

Names carry the meaning that would otherwise become a comment. If you need a comment to explain a
name, the name is wrong.

**Name a thing for what makes it unique.** A name's job is to identify this one thing among
everything else the reader could have opened instead. Words it shares with its neighbours spend the
name without narrowing it, so the reader ends up opening the thing anyway — which is the work the
name existed to save.

The check is mechanical: strike from a candidate name every word that would still be true of the
things around it, and look at what is left. `UserDataManager` loses `Data` and `Manager` and is left
with `User`, which is not a name for behaviour. `ordersByIds` sitting beside an `orders` query
that already filters by ids loses all of `ByIds`, and what remains is the name of the other thing —
while the actual difference, that one returns stored state and the other refreshes it from the
provider first, appears in neither name. `refreshedOrders` survives the strike.

If nothing survives, that is the finding, not a naming problem to push through. Either you have not
yet worked out what the thing is for, or it is another thing wearing a second name, or the
difference you are trying to express is a flag that should not exist. Reaching for a name built from
the shared half is usually the moment you discovered a design problem and named your way past it.

Two things fall out of it worth stating on their own:

- **Name the guarantee, not the mechanism.** The caller cares that the state is current, not that a
  third-party call happened to make it so. Mechanism names also rot: the day the provider is swapped
  or a cache appears, `withAcmeLookup` is a lie while `refreshed` is still true. Error classes
  are the commonest offender; see *An error is a contract too* in
  [errors-and-failures.md](errors-and-failures.md).
- **If it costs materially more than the obvious alternative, let the name carry that.** Someone
  choosing between two names should be able to feel which one is expensive before they measure,
  because most callers never measure.

The bullets below are the cases that go wrong most often:

- **Never name for the current consumer** — not for the role, permission group, team, or feature
  that happens to use it today. `SupportAccountQuery` becomes a lie the moment a second role is
  granted access, and then it's a rename plus every import that referenced it. Name for capability
  or content: what the thing does or holds, not who is currently allowed to ask for it.
- **Access control is enforced per operation, so the container shouldn't advertise it.** Each
  method already carries its own check (`@Permission('account:viewAny')`), and that check is the
  real, enforced source of truth — a role baked into a class or file name is an unenforced copy of
  it that drifts the first time the permission is granted somewhere else. This cuts both ways: it
  means a role-named class is a rename waiting to happen, and it means a new operation for a
  different audience usually belongs on the existing capability-named class rather than in a new
  class spun up to hold it. Splitting by audience duplicates the subject and forces callers to know
  which copy their role maps to.
- Avoid `data`, `info`, `handleStuff`, `temp`, `manager`, `util`. If the honest name is that vague,
  the thing is probably doing several jobs.
- **A comment that disambiguates a parameter is evidence the type is wrong.** `/* id is an account
  on some paths and a user on others */` means the signature should be a union, and then the
  compiler enforces what the comment merely hoped for.
- **Name the intermediate rather than the expression.** `if (results.length === PAGE_LIMIT)` invites a
  sentence above it; `const pageIsFull = results.length === PAGE_LIMIT` retires the sentence. A local
  whose name is a concept is the cheapest comment-removal tool you have.
- **We prefer names built from the words the code already defines.** When a module holds one thing
  in two shapes, each shape already has its word (a persisted `InvoiceRecord` is a *record*, an
  `Invoice` is an *invoice*), and a name that moves between them reads best in those words:
  `invoiceOfRecord(record)` rather than `parsedRow(data)`. A word the code never defines, such as
  *row* or *parsed*, leaves the reader to work out which shape is meant. Likewise, where a stored
  `ScheduleInterval` is an *interval* and a day's entry on screen is a *range*, the method that turns
  the first into the second is `rangesByDay(intervals)`.
- **We prefer a method name that holds the noun of what it is handed**, so the call reads whole
  where it is made: `totalWithDiscount(discount)`, `linesInInvoice(invoice)`. A name that ends in a
  preposition, `linesOf(invoice)`, leaves its object to a parameter the reader of the call cannot
  see. So `sessionsOnDate(date)`, not `sessionsOn`, and `durationInSummaries(summaries)`, not
  `durationOf`. Reviewers have asked for this more than once.
- **A name is not a comment with the spaces removed.** `pageIsFull` is a name;
  `weCanOnlyReportAtLeastBecauseTheQueryPages` is a smuggled comment. If the identifier reads as a
  sentence, you did not fix the code — you hid the comment inside it, which is worse, because now
  it rots at every call site.
- **We prefer names without articles, possessives or demonstratives.** `the`, `a`, `an`, `its` and
  `this` make a name longer without telling the reader anything: `hasNoticedDocument`, not
  `hasNoticedThisDocument`; `daysBetweenDates`, not `daysBetweenTheDates`. This holds for variables,
  functions, methods, types, constants and test fixtures. A vague quantifier goes the same way:
  `hasMenus`, not `hasSeveralMenus`, where the plural already says there is more than one. Story export
  names and translation keys are prose, shown as titles and copy, and keep theirs. Reviewers have
  asked for this repeatedly.

### A reviewer must never have to ask what a name means

Naming comments in review tend to be the same question in different words: "what is expiring
here?", "who are these users?", "what does answered mean in this context?", "why the member term?",
"why the term announce?". A name that draws the question is wrong, however correct the code behind
it. These are the rules those questions come from:

- **Reuse the code's word for a concept, and never coin one.** Search for the concept before naming
  it. A cache entry the docs call an *entry* is not a *member*, an event is *emitted*, not
  *announced*, a value kept in local storage is *stored*, not *remembered*, and a mode for looking at
  other places is not *travel* when the user's coordinates do not move. A new word for an existing
  concept is a second vocabulary the reader has to map back, and it needs the user's approval before
  it is written.
- **Use the operation's own verb, never narration.** Code and test names say what the code does in
  the terms of the code: `returns`, `throws`, `rejects`, `fails validation`, `emits`, `assigns`,
  `contains`, `has`, `can`. A verb that narrates the code as if it were a person talking reads as a
  mock or as machine-written prose, and reviewers reject it on sight: *answers*, *answered*,
  *announces*, *refuses* (it sounds like a silent drop, not a thrown error), *names* (as in
  "names no location" for *contains no location*), *turns around* (for *assigns*), *problem* (for
  *error* or *issue*). A test name is stated with certainty: *can*, never *may*.
- **A time names its subject and what happened to the subject then.** `latestExpiringAt` on an
  account leaves the reader asking what expires; `latestSessionExpiresAt` says whose time it is.
  The event is the subject's own, never the mechanism that produced the value: a session sold at
  auction *starts* at its bidding time, so the time is `latestSessionStartedAt`, not
  `latestSessionBiddingAt`, which names the auction behind the session and leaves the reader asking
  what bidding has to do with the account. Two times of one subject read as a pair in one form of the
  verb, `StartedAt` beside `ExpiresAt`, never `ExpiringAt`. The same holds for counts, amounts and
  ids: the name carries the noun of the thing measured.
- **Report the concept the consumer means, under its own name.** When a consumer would use one
  value as a stand-in for another (ordering by an expiry because it tracks the latest arrival), the
  stand-in is where the confusing name comes from. Return the concept itself (when the latest
  session started) and let the name say exactly that; the stand-in stops needing an explanation.
- **A description names what it describes.** A schema description (GraphQL, OpenAPI), a test title
  or an error message speaks of the model's own entities in the model's words: "When the last live
  session in this workspace expires", never "When the last of these users stops counting", which
  points at nothing the reader can see.
  A schema description says what the value means and nothing about how it is worked out: not the
  id it is counted by, the vendor it comes from or the screen that reads it. Those change with the
  code, and a description that repeats them has to change too, in every type that copies it.
- **A value is named for where it comes from, not for how it arrived.** Ids an analytics response
  carries are `analyticsAccountIds`, not `answeredAccountIds`; a fixture is named for what the test
  made it (`firstAccount`), never for a place it does not set (`londonAccount` for an account the test
  gives no address).
- **A model is named for what it holds, never for the screen that draws it.** A flame badge or a heat
  map is how a dashboard draws a project's activity; the model is `ProjectActivity`, not
  `ProjectHeatmap`.

The check runs before every commit, because a reviewer runs it on every pull request: list each name
the change adds (identifiers, fields, schema descriptions, test titles, error messages) and read it
as someone who has not seen the code. If any word in it is not the word the code already uses for
that concept, or the name is only clear once you have read its definition, rename it before
committing.

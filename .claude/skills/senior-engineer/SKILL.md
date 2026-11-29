---
name: senior-engineer
description: Engineering judgment for writing, designing, and reviewing code — how to choose between simplicity and abstraction, where a boundary belongs, how failures should propagate, how to make code explain itself instead of commenting it, and how far a change should reach. Use this whenever writing or refactoring code, shaping a module/API/service boundary, designing a React component API, handling a webhook or any third-party response, adding a validation or limit, writing user-facing copy or error messages, reviewing or auditing a diff, resolving PR review comments, laying out a module's files and deciding what belongs on a class versus in loose functions, ordering the declarations of a file and deciding where a constant lives, or deciding whether something should be extracted, wrapped, generalized, or left duplicated. Trigger it even when the task sounds routine — "add this field", "fix this bug", "tidy this up", "make it reusable", "clean up this branch" — because the failure modes it prevents (speculative abstraction, drive-by refactors, errors logged and swallowed, unrecognised external input treated as a no-op, a vendor's error codes and enum values leaking through the API into clients, an error class named for the vendor that failed or extending anything but the application's error base, a vendor module that imports a domain model or calls a domain service, limits invented with nothing enforcing them, comments a reviewer will delete on sight, names a reviewer has to ask about (a new word for a concept the code already names, narration such as answers, announces or refuses, a time field that does not say what it times), files that export a grab-bag of functions, types and errors, one constants file collecting every unrelated value of a module, a behaviour split across so many single-consumer files that nobody can read it, the same rule stated once as configuration and once as a condition so the two silently drift, review feedback fixed on one line while the same pattern stands elsewhere, boundaries drawn around screens instead of ownership) show up in ordinary changes far more than in big designs.
---

# Senior Engineer

Optimize for the person who reads this in six months with none of your context. That person is
usually you, and they are usually in a hurry, debugging something else. Everything below follows
from that: boring beats clever, local beats indirect, and an abstraction has to earn its keep
before it exists.

It follows most sharply for comments: **you do not write them.** The reader in six months is served
by code that says what it does — a named function, an honest type, a variable holding a concept
instead of an expression — and prose beside the code competes with that, then rots. Every sentence
you were about to put in a comment is a refactor you were about to skip.

This is not a quality bar you clear by writing better comments. It is a closed rule with a closed
list of exceptions, and it lives in `.junie/comments.md`: the adjudication order, the DELETE
triggers, the eight-clause Keep list, the sweep protocol, and the accounting you report. Read that
file before you touch code. The rest of this skill is how to write code that never wanted a comment
in the first place.

The comments that survive are mostly one shape: a checkable fact about something *outside* this
repository — a library quirk, a provider's sentinel values, a browser behaviour, a DST rule — that a
version bump could make wrong. The distance between that and what you want to write is the whole
point: it is a fact about the world, not a justification of your design.

Deleting is the default, but it is not the safe default, and the asymmetry runs the other way from
how it feels. An unnecessary comment is struck by the next reviewer in seconds; a deleted external
fact leaves nothing behind to notice, and the next person rediscovers it from a support ticket. So
when a comment mentions anything outside this repo, do the strike-out the policy prescribes — cut
the clauses about what *we* decided and look at what is left — rather than matching it against a
DELETE trigger and moving on. And note that writing the test, naming the constant or narrowing the
type does not discharge it: those record what *we* do, and the fact you are holding is about what
*they* send.

## When principles collide

They will. The order matters more than the principles themselves, because most bad code comes from
applying a good principle at the wrong moment. The comment rule above is not in this ordering,
because it is not a trade-off: it does not yield to KISS, to a deadline, or to a passage you find
genuinely subtle. Nothing in this list licenses an exception to it.

1. **YAGNI.** Don't build for requirements that don't exist. No config flag, extension point,
   generic parameter, or "we might need this later" seam. Speculative flexibility is a cost paid
   today for a benefit that usually never arrives — and when the real requirement lands, it rarely
   matches the shape you guessed.
2. **KISS.** Between two correct solutions, take the one a new hire understands in thirty seconds.
   Cleverness that needs explaining is a maintenance liability with a fuse on it.
3. **DRY, for real duplication only.** Real duplication is the *same logic changing for the same
   reason*, at two or more live call sites. Code that merely looks alike is incidental, and merging
   it couples two things that were free to diverge. Duplication is cheaper than the wrong
   abstraction — the duplication is visible, the wrong abstraction is load-bearing.
4. **SOLID as a diagnostic.** Reach for it when there's a symptom: a class with two unrelated
   reasons to change, a switch that grows every sprint, a test that can't isolate a dependency.
   Restructuring working code to satisfy a principle with no attached symptom is churn.

## Before you write

**Name the problem before the solution, every time.** Before acting on a request, a review comment
or a bug report, answer four questions: what is the problem, what is the intent, what is the goal,
and why does it matter. A request usually arrives as a solution ("measure the width", "add a
cache", "split this hook"), and the solution carries a claim about a problem that may not hold.
Check the claim before building: measure the cost, read what actually runs, and find out what the
person is trying to achieve. Machinery built for a problem that turns out to be small is
complexity with nothing to pay for it[^problem-first].

**Read the surrounding code first.** Match its conventions, naming, and idioms even where you'd
choose differently on a blank page. A change that reads like the file it lives in is easier to
review and safer to modify than one that's individually better but stylistically foreign.

**Say the one thing worth saying.** If the request is ambiguous, or the simplest correct solution
differs from what was asked, or there's a genuine trade-off that shapes the design — say it in a
sentence or two, then build. Don't narrate the rest of your reasoning, and don't block on questions
you can answer by reading the code.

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

**React work has its own playbook.** Before designing or reshaping a component API, load the
`composition-patterns` skill. The failure it prevents is specific and easy to walk into: a component
grows one more boolean or optional prop for each new caller, and each one doubles the states it can
be in, until no one can tell what a given usage actually renders. Worse is the mode that isn't even
a prop, where the component reads a permission or a context internally and silently becomes two
components. The fix is explicit variants composing shared internals, and it costs far less to apply
before the second mode exists than to unpick afterwards.

The same skill covers where a conditional belongs. A component should not be the thing that decides
it shouldn't exist: when a condition means "render none of this", it goes above the hooks, in the
parent or in a thin wrapper. React runs every hook before it reaches your `if`, so an early return at
the bottom of a hook list has already mounted the query, the mutation observer and the subscription
to render nothing — once per row, in a table. Permissions and feature flags are the obvious cases,
but so is entity state that makes the component meaningless, absent data with no fallback, and
anything dev-only. Only a component boundary stops React from calling the hooks underneath it, which
is why a hook feeding an early return is the same bug with extra indirection.

For a full decomposition, where the question is which bounded contexts exist at all rather than where
one module ends, load the `domain-decomposition-api-design-advisor` skill. It carries the parts too
heavy for everyday judgment: a consistency map, the differing compatibility expectations of public
versus internal contracts, and an ADR outline.

## Where abstraction earns its keep

The threshold is **two or more real call sites today**, or a concept that genuinely deserves a name
in the domain's language. Until then, write it twice and let the shape reveal itself — the second
call site tells you what actually varies, which the first one can only suggest.

Things that look like abstraction but aren't:

- **A wrapper around a purpose-built abstraction.** If a helper exists to make something safe and
  predictable, wrapping it adds a layer and subtracts nothing.
- **A cross-domain service named for a mechanism** — `ThingInvalidator`, `DataSyncManager`,
  `FooHelper`. A service named for a mechanism rather than a subject is a god object in waiting.
  When a concern spans entities, find the entity whose *subject* it is and put it there. If that
  creates a cycle, extract a dependency-leaf inside that entity's folder rather than inventing a
  neutral utility module.
- **Machinery for a problem you could delete.** Before designing the mechanism, ask whether the need
  can be removed. If caching a volatile value forces invalidation logic, stop caching the volatile
  value — don't build the invalidator. This is the highest-leverage question in the list and the
  easiest to skip.

Prefer composition to inheritance; reserve inheritance for genuine is-a relationships with shared
invariants. Keep mutable state out of classes where practical: a class whose methods are pure is
testable without a harness and can't drift, and it is still the place behaviour belongs — see the
next section.

## One unit per file, behaviour on a class

A reader navigates by name. They find a thing by guessing the file it lives in, and they understand
a file by reading its one declaration. A file that exports a function, the type of its options, the
error it throws and the helpers under it has to be read in full to find any one of them, and every
export added later makes the next search slower. Structure is how this codebase answers "where is
X?", so it has two rules, and the second mostly follows from the first.

**A file exports one unit, and is named after it.** A unit is one class, one standalone function, or
one set of declarations with no behaviour — a constants file, a file of related types. What a file
must not be is a mix: behaviour plus the types, errors and constants that grew up around it, all
exported from one place. Each class, and each error class above all, gets its own file spelled
after it (`payment-declined-error.ts` exports `PaymentDeclinedError`), and the barrel `index.ts` is
where they meet, filed with the contract[^layout]. What stays behind with a unit is what only that unit uses: unexported
constants and helpers, and a type that describes nothing but its own parameters or result. The
moment another file imports that type, it has become a unit of its own and moves out, to its own
file or to a file of related types. A constant is the one export that may stay beside its unit, when
it states that unit's own rule; where constants live has its own section below.

**We prefer naming a file of declarations for what it declares.** A file of types is `types.ts`, or
`<subject>-types.ts` beside other files of types, and a constants file is named for what its values
mean: `ticket-states.ts` holds `TICKET_STATES` and the `TicketState` type built from it. A domain
noun on its own (`ticket.ts`) is the name we give a subject's service or class, so a reader who opens
it expects behaviour[^declaration-files].

Error classes go wrong most often, because the natural place to write one is beside the code that
throws it. But an error is imported by code that never calls the thrower — a retry policy checking
`instanceof`, an error boundary, a mapper in another layer — and none of those should have to import
the thrower's file, or know which function it is, to name the error.

```ts
// ✗ charge.ts: behaviour, its options type, its error and its helper, all exported together
export type ChargeOptions = { idempotencyKey: string }
export class PaymentDeclinedError extends ApplicationError { … }
function toMinorUnits(amount: Money): number { … }
export async function charge(card: CardToken, amount: Money, options: ChargeOptions) { … }

// ✓ one exported unit per file
// models/payment-declined-error.ts   export class PaymentDeclinedError
// payment-gateway.ts                 export class PaymentGateway { charge(…); private toMinorUnits(…) }
```

**Behaviour lives on a class, not in loose exported functions.** Functions that share a subject, a
piece of configuration or a dependency are one class that has not been declared yet: the shared
input becomes the constructor, the functions become methods, and the module-level helpers only they
call become private methods. Three shapes give it away:

- **A factory returning an object literal of closures**, usually with a hand-written type beside it
  describing the object. That is a class written longhand: the type and the implementation are kept
  in step by hand, the helpers are closures nobody can see, and there is no name to inject or mock.
- **Free functions below a class that only the class calls.** They are its private methods, living
  outside it.
- **Several exported functions taking the same leading argument** — `invoiceTotal(currency, …)`,
  `invoiceLineLabel(currency, …)`. That argument is a constructor.

```ts
// ✗ a class written longhand
export type InvoiceFormatter = { total: (lines: Line[]) => string; lineLabel: (line: Line) => string }
export function createInvoiceFormatter(currency: Currency): InvoiceFormatter {
    const format = (amount: number) => formatMoney(amount, currency)
    return { total: (lines) => format(sum(lines)), lineLabel: (line) => `${line.name} ${format(line.amount)}` }
}

// ✓ the same thing, declared
export class InvoiceFormatter {
    constructor(private readonly currency: Currency) {}
    total(lines: Line[]): string { return this.format(sum(lines)) }
    lineLabel(line: Line): string { return `${line.name} ${this.format(line.amount)}` }
    private format(amount: number): string { return formatMoney(amount, this.currency) }
}
```

**Hold an instance only when there is something to hold.** Functions that share configuration or a
dependency become an instance: the shared input is the constructor argument, and callers keep one
(`new InvoiceFormatter(currency)`). Functions that share only a subject — access rules, a mapper, an
uploader with no settings — become static methods, called on the class
(`AssetAccess.canRead(asset, actor)`). An instance nobody configures is ceremony at every call site,
and registering one for injection spreads a constructor parameter into every consumer and every test
that builds one, all to carry nothing. Inside a class that is instantiated anyway, helpers stay
private instance methods beside their siblings, so the public API still reads first.

This is not the speculative abstraction YAGNI warns about. The class adds no seam, flag or layer; it
is the container, and it is the container this codebase already uses for services, mappers and
adapters. A class whose methods hold no mutable state is exactly as testable as the free functions
it replaces — what "prefer pure functions" protected against was hidden mutable state, and that
still holds inside a class.

Two boundaries keep the rule honest:

- **React components and hooks stay functions**, because that is React's model; a component's file
  keeps its own props type and variants beside it. The rule is for the non-React TypeScript around
  them: services, adapters, mappers, clients, URL builders, shared packages.
- **A single self-contained function can stay a function** when it has no helpers, no configuration
  and no sibling sharing its subject; a class around it would be a trench coat. So can a function
  that is handed around as a value (`provider.library = loadLibrary`), where a method would lose its
  `this`. A locale, a currency or a time zone passed in beside the value is configuration even when
  only one function takes it, so a formatter is a class holding it, and a component gets one from a
  hook that builds it in the language being shown[^formatters].

## Locality, and what splitting costs

*One unit per file* is a rule about what a file **exports**. Read as a quota every function must
reach, it produces the opposite of what it is for: six files whose names you must already know to
find, each four lines long, none meaning anything alone. The reader looking for one behaviour opens
six files instead of one, and the navigation the rule was meant to buy is exactly what it spent.

So the two rules pull against each other, and the order is fixed: **the abstraction threshold wins.**
A helper with one consumer that changes only when that consumer changes is not a unit — it is a
private function, and it belongs *inside* its consumer's file, unexported. It becomes a unit the day
a second consumer imports it, and moving it out then costs one rename. Before giving something its
own file, count:

- **Two or more consumers today** → its own file, named after it.
- **One consumer, changing for the same reason** → private, inside that consumer.
- **One consumer, but changing for a *different* reason** — a vendor's response shape, a platform
  quirk, a rule the product owns → its own file. Reason-to-change outranks call count.

Once several files do belong to one concern, put them in **one directory named for that concern**
rather than scattering them across `hooks/`, `utils/` and `components/` by their shape. A folder
named for a mechanism answers "what kind of thing is this?", which nobody asks. A folder named for a
subject answers "where is the language code?", which is the only question anyone has.

**The React carve-out above is not a licence.** *Hooks stay functions* says how to write them, not
that each one earns a file. A hook called from exactly one component, whose whole job is that
component's effect, belongs in that component's file.

## A file reads like a page

A reader goes down a file once, from the top, and should not have to scroll back up to understand
the line in front of them. Three rules give a file that order.

**Constants come first.** Declare them together at the top, after the imports and before the first
function, component, hook or class. A constant dropped between two functions, beside its first use,
is found only by scrolling, and a file with three such islands reads as unordered however tidy each
island is. The one thing that may stand above a constant is what it is built from: a type it is
annotated with, a value that has to exist first. A constant assembled from the definitions of its
own file, a map of the handlers or stories declared above it, is the exception and stays below them.

**Then every function sits above the ones it calls.** This is the stepdown rule of *Clean Code*. The
unit the file is named after is the headline; the helpers it calls follow, and theirs follow them. A
reader meets each name before its details and can stop at any depth having understood everything
above it. A helper placed above its caller is a detail read before anyone has said what it is for.
Components follow the same rule: a child sits below the parent that renders it. Function
declarations are hoisted, so nothing in the language asks for the bottom-up order.

**A local variable is declared where it is needed.** Beside its first use, not gathered at the top
of its function: every line between a declaration and its use is a line the reader carries the
value across. What stays early is what has to happen early: hooks in the order React requires, and
whatever a test must have in place before it acts, an interceptor, an observer, a wait for the page.

## A literal says what it means

We prefer naming a literal whose meaning the literal itself does not show, even when it is read
once. The name is the sentence a reader would otherwise rebuild from the digits:

- a pattern: `ORDER_REFERENCE = /^[A-Z]{2}-\d{6}$/`;
- a count with a unit: `GRACE_PERIOD = 2 * minutesInHour`;
- a reference value: `EPOCH = new Date(0)`;
- a length that follows another value: `typed.padStart(COMPACT_DATE.length, '0')`, where
  `COMPACT_DATE = 'yyyyMMdd'` is the pattern the padding serves.

We prefer using a value that already names itself as it is: a library's constant (`minutesInHour`),
a time written the way its field stores it (`'00:00'`), a plain value returned by a method whose
name says what it is. A second name for such a value (`ONE_HOUR = minutesInHour`) sends the reader
to look up the first one and tells them nothing new[^literals].

## A constant lives beside what it means

Which file a constant sits in follows the unit whose rule it states. Count its consumers the way you
would for a helper:

- **One consumer** → private, at the top of that consumer's file.
- **One owner, read elsewhere** (a test that waits out a debounce, a sibling that matches a height)
  → exported from the owner's file. Whoever opens the hook sees how long it waits, and whoever
  follows the number lands on what waits for it.
- **Several consumers and no single owner** → a small constants file named for what the values
  *mean*, holding those and nothing else[^constants].

What it never is: one `const.ts` for a whole module. A file named for its module instead of a
meaning has no rule for what belongs in it, so it grows by one unrelated line per feature, every
value in it is cut off from the code that explains it, and it stops being "where the constants are"
the first time one is declared anywhere else. A reviewer's question about such a file is always the
same: either everything goes here, or what is this file for? When a shared constants file has
outgrown one meaning, split it by meaning; do not add to it.

## A rule stated twice will drift

DRY is usually read as "don't write the same code twice", and the duplication that actually hurts
does not look alike. The same rule can be stated once as configuration and once as a condition, and
the two never resemble each other enough to trip the instinct:

```
detector order:  ["path", "searchParam", "cookie", "header"]   ← "the path beats the search param"
client guard:    pathLanguage ?? searchLanguage                ← the same rule, said again
```

Both are right the day they are written. Then one side gains a source, or their precedence diverges,
and they disagree in a way no test for *either* one catches, because each is still correct about
itself.

The tell is that you start compensating: a test pinning both, a review checklist, a comment
reminding the next person to update the other place. **Those are patches over a design problem and
all of them decay.** The fix is to delete one of the statements — make the rule a single declaration
and have both consumers call it. When two runtimes cannot share the code, share the data: one
ordered list, read by each side.

The same shape, wearing other clothes: a validation duplicated in a form and in a resolver; a cookie
or query-parameter name spelled out in a writer and again in a reader; an enum's ordering encoded
both in a sort and in a UI list; a permission expressed in a guard and again in a hidden menu item.

## Every fact has one source, and facts shown together share one snapshot

A screen is a function of state, and the bugs that survive review are rarely in the function. They
are in which state it reads. So before the components, write the state down: every fact the screen
shows or acts on, where it lives, who may change it, and which other facts it is derived from. The
sources come in a few kinds, and each needs exactly one owner:

- **Requested:** what the user asked for. The address, a form's draft, a selection.
- **Confirmed:** what the authority says is true, which can differ from the request. The server
  resolves "Automatic" to a range, clamps a date, rejects a value.
- **In flight:** a request made and not yet answered.
- **Ephemeral:** an open menu, a hover, a focused field.
- **Derived:** everything computed from the others.

Draw it as a system, not a set of files: the owners, the arrows between them, and the moments when
two versions of one fact exist at once. Those moments are where the bugs are. Two rules follow.

**One fact, one source.** When a fact can be read from two places, two parts of the screen will read
it from different ones, and they will disagree the first time the places differ: while a request is
in flight, after the authority normalises it, when a fixture ignores it. Each part is right about
itself, so no test of either catches it. The fix is structural, never a more careful read: derive
the fact once, in one model built by the state's owner, and stop exposing the raw sources. A hook
that returns the request, the confirmation and a loading flag hands every caller the choice of which
to believe. A hook that returns one derived selection takes that choice away. If a consumer can
reach a raw source, assume one will.

**Facts shown together come from one snapshot.** Anything rendered side by side must come from the
same version of the state: the numbers and the period they were counted for, the list and the filter
that produced it, the total and the rows it adds up. Keeping the previous result on screen while the
next one loads is right (`composition-patterns`, `state-preserve-content-while-refetching`), and it
splits the world into two versions, the one shown and the one being fetched. Every fact about a
result travels with the result: the data comes back with the input it was loaded for, and its
readers take both from there. Kept data drawn with flags read from the newest input ("today is
included", "nothing to compare yet", "the first day") is the two-sources bug in time instead of in
space.

What this looks like in an interface:

- **Accept one description of a thing.** A function that takes both a `period` and a `comparison`
  built from it lets every caller mix them. Take one, and let it answer every question about itself.
- **Derived facts live on the object that owns the data,** as getters (`comparison.includesToday`,
  `comparison.isFirstDay`), never as the same expression in every component. A rule recomputed in
  five places is five rules, and they drift independently.
- **Name the versions of a value when they differ in meaning,** requested, confirmed, shown, and let
  one model choose between them in one sentence of code: the request while its answer loads, the
  answer once it lands.
- **Related UI state is one machine.** Two overlays behind one trigger, a menu and its calendar, are
  one state with transitions, not two booleans that separate handlers flip.
- **A model reads only its owner's inputs.** A view that needs one more fact asks the model for it;
  it does not reach past the model to the raw source, because that is how the second source is born.

Prove it at the transitions, not in the steady states: a story or test that changes the input while
the old answer is still on screen, and fixtures that answer what they are asked. A fixture that
returns the same answer whatever it is sent hides exactly this class of bug, because in it the
request and the answer never agree, and real use is the first place they do.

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
  are the commonest offender; see *An error is a contract too*.
- **If it costs materially more than the obvious alternative, let the name carry that.** Someone
  choosing between two names should be able to feel which one is expensive before they measure,
  because most callers never measure.

The bullets below are the cases that go wrong most often:

- **Never name for the current consumer** — not for the role, permission group, team, or feature
  that happens to use it today. `SupportBusinessQuery` becomes a lie the moment a second role is
  granted access, and then it's a rename plus every import that referenced it. Name for capability
  or content: what the thing does or holds, not who is currently allowed to ask for it.
- **Access control is enforced per operation, so the container shouldn't advertise it.** Each
  method already carries its own check (`@Permission('business:viewAny')`), and that check is the
  real, enforced source of truth — a role baked into a class or file name is an unenforced copy of
  it that drifts the first time the permission is granted somewhere else. This cuts both ways: it
  means a role-named class is a rename waiting to happen, and it means a new operation for a
  different audience usually belongs on the existing capability-named class rather than in a new
  class spun up to hold it. Splitting by audience duplicates the subject and forces callers to know
  which copy their role maps to.
- Avoid `data`, `info`, `handleStuff`, `temp`, `manager`, `util`. If the honest name is that vague,
  the thing is probably doing several jobs.
- **A comment that disambiguates a parameter is evidence the type is wrong.** `/* id is a business
  on some paths and a user on others */` means the signature should be a union, and then the
  compiler enforces what the comment merely hoped for.
- **Name the intermediate rather than the expression.** `if (moments.length === LIMIT)` invites a
  sentence above it; `const pageIsFull = moments.length === LIMIT` retires the sentence. A local
  whose name is a concept is the cheapest comment-removal tool you have.
- **We prefer names built from the words the code already defines.** When a module holds one thing
  in two shapes, each shape already has its word (a persisted `InvoiceRecord` is a *record*, an
  `Invoice` is an *invoice*), and a name that moves between them reads best in those words:
  `invoiceOfRecord(record)` rather than `parsedRow(data)`. A word the code never defines, such as
  *row* or *parsed*, leaves the reader to work out which shape is meant[^shape-words].
- **We prefer a method name that holds the noun of what it is handed**, so the call reads whole
  where it is made: `totalWithDiscount(discount)`, `linesInInvoice(invoice)`. A name that ends in a
  preposition, `linesOf(invoice)`, leaves its object to a parameter the reader of the call cannot
  see[^argument-nouns].
- **A name is not a comment with the spaces removed.** `pageIsFull` is a name;
  `weCanOnlyReportAtLeastBecauseTheQueryPages` is a smuggled comment. If the identifier reads as a
  sentence, you did not fix the code — you hid the comment inside it, which is worse, because now
  it rots at every call site.
- **We prefer names without articles, possessives or demonstratives.** `the`, `a`, `an`, `its` and
  `this` make a name longer without telling the reader anything: `hasNoticedDocument`, not
  `hasNoticedThisDocument`; `daysBetweenDates`, not `daysBetweenTheDates`. This holds for variables,
  functions, methods, types, constants and test fixtures. A vague quantifier goes the same way:
  `hasMenus`, not `hasSeveralMenus`, where the plural already says there is more than one. Story export
  names and translation keys are prose, shown as titles and copy, and keep theirs[^articles].

### A reviewer must never have to ask what a name means

Every naming comment a reviewer leaves on this codebase is the same question in different words:
"what is expiring here?", "who are these guests?", "what does answered mean in this context?", "why
the member term?", "why the term announce?". A name that draws the question is wrong, however
correct the code behind it. These are the rules those questions come from[^naming-reviews]:

- **Reuse the code's word for a concept, and never coin one.** Search for the concept before naming
  it. A Redis entry the guide calls an *entry* is not a *member*, an event is *emitted*, not
  *announced*, a value kept in local storage is *stored*, not *remembered*, a mode
  for looking at other places is not *travel* when the guest's coordinates do not move. A new word
  for an existing concept is a second vocabulary the reader has to map back, and it needs the
  user's approval before it is written.
- **Use the operation's own verb, never narration.** Code and test names say what the code does in
  the terms of the code: `returns`, `throws`, `rejects`, `fails validation`, `emits`, `assigns`,
  `contains`, `has`, `can`. A verb that narrates the code as if it were a person talking reads as a
  mock or as machine-written prose, and reviewers reject it on sight: *answers*, *answered*,
  *announces*, *refuses* (it sounds like a silent drop, not a thrown error), *names* (as in
  "names no location" for *contains no location*), *turns around* (for *assigns*), *problem* (for
  *error* or *issue*). A test name is stated with certainty: *can*, never *may*.
- **A time names its subject and what happened to the subject then.** `latestExpiringAt` on a
  location leaves the reader asking what expires; `latestSessionExpiresAt` says whose time it is.
  The event is the subject's own, never the mechanism that produced the value: an ad session
  *starts* at its bidding time, so the time is `latestSessionStartedAt`, not
  `latestSessionBiddingAt`, which names the auction behind the session and leaves the reader asking
  what bidding has to do with a guest. Two times of one subject read as a pair in one form of the
  verb, `StartedAt` beside `ExpiresAt`, never `ExpiringAt`. The same holds for counts, amounts and
  ids: the name carries the noun of the thing measured.
- **Report the concept the consumer means, under its own name.** When a consumer would use one
  value as a stand-in for another (ordering by an expiry because it tracks the latest arrival), the
  stand-in is where the confusing name comes from. Return the concept itself (when the latest
  session started) and let the name say exactly that; the stand-in stops needing an explanation.
- **A description names what it describes.** A GraphQL description, a test title or an error
  message speaks of the model's own entities in the model's words: "When the last live ad session
  at this location expires", never "When the last of these guests stops counting", which points at
  nothing the reader can see.
  A GraphQL description says what the value means and nothing about how it is worked out: not the
  id it is counted by, the vendor it comes from or the screen that reads it. Those change with the
  code, and a description that repeats them has to change too, in every type that copies it.
- **A value is named for where it comes from, not for how it arrived.** Ids a PostHog response
  carries are `posthogLocationIds`, not `answeredLocationIds`; a fixture is named for what the test
  made it (`firstLocation`), never for a place it does not set.
- **A model is named for what it holds, never for the screen that draws it.** *Eyes*, *menu uses*
  and *most seen* are how the Dashboard draws a location's ad sessions; the fragment is
  `AnonLocationItem`, not `CampaignEyesLocation`.

The check runs before every commit, because a reviewer runs it on every pull request: list each name
the change adds (identifiers, fields, GraphQL descriptions, test titles, error messages) and read it
as someone who has not seen the code. If any word in it is not the word the code already uses for
that concept, or the name is only clear once you have read its definition, rename it before
committing.

## Make the code say it

The rule is that you write no comments. That is not a subtraction, because the sentence you were
about to write is usually real knowledge — it just has a better home than a comment, and a comment
is a refactor with the work left out. The habit to build is a single question: **what would this
line have to look like for the sentence to be unnecessary?**

| The sentence you wanted to write | The change that says it instead |
|---|---|
| "A full page means we can only report *at least* this many" | `const pageIsFull = moments.length === MOMENTS_LIMIT` |
| "Land on the first gap, not the top of the form" | Extract `firstIncompleteSection(details)` |
| "This prop is never rendered; it labels the control for screen readers" | Rename the prop `accessibleLabel` |
| "This id is a business on some paths and a user on others" | A union type — the compiler enforces it |
| "`dayOfWeek` counts from Monday, `Date#getDay` counts from Sunday" | A branded `MondayFirstDay` and `toDateFnsDay()` — the mix-up stops compiling |
| "Every rule steps at least a day forward, so this terminates" | A test named for the property |
| "Don't reformat on every keystroke or the field can't be cleared" | A test that types `""` and asserts the box empties |
| "Temporary until X ships" | `TODO(QM-1234)`, or a ticket and nothing in the code |
| "This CSS variable is read by StreakRewardsCard" | Export the class name; both sides import one symbol and *Find Usages* works |
| "Deleting this makes the card paint twice" | A test named for the symptom — a comment protects nothing |
| "Two digits at 0.65em each = 1.3em" | `SEGMENT_MIN_WIDTH_EM = ROLLING_DIGIT_WIDTH_EM * DIGITS_PER_SEGMENT` |
| "This is how the team does X, always" | A bullet in `AGENTS.md` |

Four moves cover nearly all of it:

- **Name the intermediate.** A boolean, a threshold or a slice buried inside a condition is the most
  common thing a comment compensates for. Lift it into a `const` whose name is the point.
- **Extract the predicate or the step.** A block that needs a heading is a function that needs a
  name. The heading becomes the name, and the behaviour becomes testable in the same move.
- **Narrow the type.** A comment disambiguating a value, an argument or a state is evidence the type
  admits things it shouldn't. A union, a branded id or a discriminated variant states it, and the
  compiler keeps it true — which a comment cannot. This is the only answer to a **convention
  mismatch**, where two systems meeting at one line disagree about an index base, a unit, a sign or a
  timezone. Writing "theirs counts from Monday, ours from Sunday" above `(d.getDay() + 6) % 7` feels
  like the most useful comment you will ever write; it is the most dangerous, because the person who
  introduces the bug is reading the expression, not the sentence above it. Brand the value, name the
  conversion for the direction it runs, and let the mix-up stop compiling.
- **Write the test.** Anything phrased as "don't break this" or "this holds because…" is an
  assertion, and an assertion belongs where it fails loudly instead of going quietly stale.

Two limits keep this from becoming the loophole it could be. **Most sentences do not deserve
rescuing** — what you want to say is usually already on the screen, and the correct action is to say
nothing and move on. And **a refactor performed only to house a comment is worse than either
option**: if the extraction has no independent merit, drop the sentence and leave the code as it is.
The floor never moves. The comment goes.

## User-facing copy

Strings in locale files are read by customers, not engineers, so they follow different rules from
comments. The bar is whether someone on the support team would have written it that way.

- **Match the voice already in the file.** Read the neighbouring keys before adding one. A string
  that sounds foreign next to its siblings is the clearest tell that it was generated rather than
  written, and consistency matters more here than your own phrasing preference.
- **No em dashes.** They are the strongest single signal of machine-written text. A full stop, a
  comma, or a plain "so" carries the same meaning and reads like a person wrote it.
- **Second person, active voice.** "You already have a workspace" beats "A workspace already exists
  for this user". Passive constructions like "the role is claimed automatically" are how a system
  describes itself, not how a person explains something.
- **Say what happens next.** A message that only reports a state leaves the reader stuck. Pair the
  fact with the consequence: what they can do about it, or what the system will do for them.

Error messages are user-facing copy too, which means an error worth showing deserves its own code
rather than sharing a generic fallback. A code that resolves to "Something went wrong" tells the
person nothing, and the specific message you wrote in the exception never reaches them.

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
every location. Nothing is conserved across them, each is complete alone, and a person is waiting to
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

**An error is a contract too.** It is what callers catch and what the error filter forwards, so it
obeys the same rule as a field — and breaks it more often, because the natural place to write one is
inside the adapter, in the adapter's words. Four things decide it:

- **Every error extends the application's error base[^application-error], and its code and status
  declare the audience.** A failure a client can act on has a code of its own, which resolves to a
  translation, and a status the client branches on; its message is copy. Any other failure, one
  thrown for the code that catches it (a retry policy, a state machine, a worker choosing between
  retry and dead-letter), takes the generic code and a 500, and the client sees the generic code.
  An error a script throws is the one exception, since no filter ever sees it[^application-error].
- **The name says what failed, in the caller's terms, never who was asked.** `VideoDeleteError`,
  not `AcmeVideoDeleteError`; `FileNotReadyError`, not `AcmeFileNotActiveError` — which names the
  vendor *and* its status word. The folder carries the vendor's name, because it is the thing you
  replace; what it throws, returns and emits is in your vocabulary, so a swap renames nothing a
  caller catches and moves no code or locale string.
- **The message is on the wire.** Whatever the error filter forwards is contract, and here that
  includes the message[^application-error] — verbatim, to the browser's network tab and to every
  external consumer, whether or not a screen renders it. That holds for an error with the generic
  code too. The vendor's id, status and response text stay out of it. The vendor's error rides on
  `cause`, which the error filter never sends, and the adapter's `catch` logs the status and body
  as structured fields — that is where "log it for our own monitoring" lives.
- **The folder says it before the file is opened.** The contract folder[^layout] holds the API
  models, inputs, enums and events, and every error beside them, one file per class, whether a
  client can act on it or not; the code inside the file says which. An error in an `errors/` folder,
  or one extending anything but the application's base outside a script, breaks the rule.

**A vendor is a module of its own, and it does not know your domain.** Everything that speaks to a
vendor lives in one top-level module named for it — `acme/`, beside the domain modules — whichever
domains use it[^vendor-module]. Its services return the vendor's vocabulary as a closed type in the
vendor's own words, never a domain model, an API enum or an error with a client code; the moment a file
under `acme/` imports from a domain's contract folder, the vendor has learned the domain and every
other consumer of the module inherits that coupling. The domain that calls it owns the translation,
in a folder named for the provider inside the domain module (`media/acme/`): the mapper into domain
terms, the listener for what the vendor reports, and the errors those two throw. A domain service
touches a vendor value only to hand it to that mapper. And only the domain that owns the stored
thing imports the vendor module at all: everything else asks that domain — the media domain's own
download method, never the vendor's client — so the domain alone decides where its things live, and
a second backend is one module's change instead of every caller's.

Upward, the vendor module never calls a domain service — that is a cycle drawn through two modules
that would then be one. A webhook verifies, parses and emits an event in the vendor's terms
(`AcmeVideoStateReportedEvent`, carrying the vendor's state object), and it awaits the listeners it
emits to[^events], so a failing listener still fails the delivery and the vendor retries. The
domain's listener decides whether the report concerns it at all. The swap test now has two halves
and both must hold: replacing the vendor deletes `acme/` plus one folder per domain, and a domain
module reads without opening the vendor's, because the vendor's words stop at the mapper.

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

This is the same instinct as *Every limit needs an authority behind it*, pointed the other way: there
you ask who imposes a constraint you are enforcing; here you ask who owns a word you are speaking.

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
values are read, and the method goes away[^storage-encoding].

## Editable fields must survive being half-edited

A field the user types into passes through states that are not valid values. Clearing "34" to type
"45" goes through `"3"` and then `""`. Correcting a typo goes through a mistyped string. Backspacing
a decimal goes through `"1."`. Every one of those is a legitimate keystroke, not an error.

**Never clamp, coerce, round or reformat on every keystroke.** The user deletes the last character,
the handler reads `""`, coerces it to the minimum, and writes `1` back into the box they were trying
to empty. Now they cannot type the number they wanted without deleting a digit they never typed.
The same bug wearing other clothes: uppercasing as they type, stripping spaces mid-word, reformatting
a phone number so the caret jumps, snapping a date the moment the year is one digit short.

The shape that works:

- **Hold what they typed**, as the string they typed it in, and let it be transiently invalid.
- **Derive the real value** from that string for anything downstream, treating unparseable as absent
  rather than as the minimum.
- **Normalise on blur or on submit** — clamp the range, drop leading zeros, reformat — because those
  are the moments the user has said they are finished.
- **Report invalidity where it costs nothing**: disable the submit, show the message. Do not fix it
  under their cursor.

A `min`/`max` on the element is a browser hint and validation boundary, not an input filter. It does
not stop the value being empty, and it must not be enforced by rewriting state on change.

The tell during review: a `setState` inside `onChange` that passes the value through `Math.max`,
`Math.min`, `parseInt`, `Number`, `.trim()`, `.toUpperCase()` or a formatter. Ask what the field
shows when it is empty, and when it holds a single character.

## A test that cannot fail proves nothing

A test earns trust by failing when the code is wrong. Both habits below guard against the same thing: a test that
passes for a reason other than the code being right.

**A mock fails when the code calls what the test did not set up.** A mock that answers anything lets the code under
test reach a collaborator the test never considered, get `undefined` back, and carry on to a green result. It is worst
exactly where it looks harmless: a validation that "passed", a lookup that "found nothing", a queue that "accepted" a
job. So a mock is strict: the methods a test sets up answer, and every other call throws. A catch-all, such as
`useMocker(() => ({}))` or an auto-mock left at its defaults, is the same mistake dressed as setup. Give a result the
code reads the value the scenario implies. Declare a call whose result nobody reads where the mock is built, so a
reader sees what is faked[^strict-mocks].

**Watch the test fail before you rely on it.** Break the line it is meant to protect and run it. If it still passes,
it was pinning something else. This matters most before a refactor: move code only under tests you have seen fail for
the behaviour being moved, and add the missing ones first, in a commit of their own.

## Scope discipline

Change what the task requires and nothing else. No drive-by refactors, no renaming unrelated
variables, no reformatting adjacent code, no "improving while you're in there." A diff that mixes
the fix with unrelated cleanup is harder to review, harder to revert, and harder to bisect.

When you spot a real problem outside the scope, name it in one line and move on. Let the person
decide whether it's worth a separate change — scaling the work down is their call, not yours.

**What you do change beyond the task lands in its own commits.** The bug a new test exposed, the
option the change left without callers, the split that made a component testable: each is its own
commit, never folded into the feature's, and so is every step of a refactor that stands on its own.
Order them so each commit builds alone — a fix the feature relies on first, a cleanup the feature
makes possible right after it. How to split, order and verify them is in `.junie/workflow.md`.

**Deleting a comment you added is never out of scope**, and neither is deleting one your change
rewrote or moved. Scope discipline is about not widening a diff with unrelated behaviour; it is not
a reason to leave a comment standing, and "that would grow the diff" is the excuse to watch for in
yourself. Comments that were already on `dev` and that your change does not touch stay put — that is
Keep clause 1, not an exemption you get to extend.

## An improvement replaces the way it improves on

When a change brings in a better way of doing something the app already does — a skeleton where a
spinner was, one shared component where each screen drew its own, a library hook where effects were
written by hand — the old way does not stay beside it. Every place that does *the same thing*
switches to the new way in the same change. Otherwise the change itself creates the inconsistency:
one card loads one way and the same card elsewhere loads another, and the next reader has to guess
which of the two is the convention. Keeping two ways of doing one thing, right after introducing the
better one, is a decision that one of them is wrong, left for someone else to find.

The boundary is "the same thing", and it holds in both directions:

- **In:** the places that render, load or do exactly what the improvement covers. The same card
  loading on another screen, the same list's next page, the same action reached from elsewhere.
- **Out:** neighbours that would need a new piece of their own. Building a skeleton for a post does
  not mean building one for a grid tile; that is a different improvement, and it gets the one-line
  mention from *Scope discipline*.
- **Out:** searching the codebase for patterns the change never meets. This rule follows the
  improvement you made; it is not a licence for a sweep.

It does not contradict *Scope discipline*, which forbids cleanup unrelated to the task. Here the
cleanup is the task's own consequence. Land it as its own commit after the improvement: the new piece
where the task needs it, then its adoption in the other places, so each reads and reverts alone[^improvement].

## A review comment names a pattern, not a line

A reviewer who flags one instance is stating a rule and pointing at the first place they saw it
broken. Fixing only that line leaves them to find the rest, and a second thread reading "same as
above" is the reviewer doing your search for you. So before resolving a thread:

- **Name the rule the comment implies**, in general terms. Not "move this error", but "an exported
  error lives in its own file"; not "rename this method", but "a mutation's name says what it
  changes".
- **Apply it to every instance in the change**, including files the reviewer did not comment on,
  and say where else you applied it, so they can check the rule rather than re-read the diff.
- **Treat a preference stated in general terms as a convention.** "I would rather have classes than
  exported functions" outlives the PR. It belongs where conventions live — this skill, `AGENTS.md` —
  so the next change starts from it instead of relearning it in review.

This does not widen scope: it is one rule applied to the change under review. Instances in code the
change does not touch are the out-of-scope case, and get the one-line mention from *Scope
discipline*.

## Tripwires

Symptoms worth stopping for. Each is a prompt to look, not an automatic rewrite:

| Symptom | What it usually means |
|---|---|
| Function needs "and" to describe it | It's two functions |
| Nesting past 2–3 levels | Guard clauses and early returns are missing |
| A literal with meaning | Name it |
| A constant whose value is another constant (`ONE_HOUR = minutesInHour`) | Use the name it repeats |
| A fixed calendar date that only carries a time of day | Count the minutes from a UTC midnight `TZDate`, as the date rule in `AGENTS.md` says |
| The same storage marker compared in several methods | Translate it once where values are read and once where they are written |
| A method name ending in a preposition whose object is only its parameter | Put the parameter's noun in the name |
| Primitives that always travel together | They're one concept without a name |
| A method mostly reaching into another object's data | The logic belongs on that object |
| A module that changes for many unrelated reasons | Split by reason to change |
| A comment explaining a name or a parameter | The name or the type is wrong |
| A comment reconciling two conventions (index base, unit, sign, zone) | The value needs a brand, not a sentence |
| A comment naming a file that reads this value | The contract needs an exported symbol, not a sentence |
| A comment saying "deleting this breaks X" | X needs a test; the comment protects nothing |
| A literal derived from another literal | Name both and write the arithmetic |
| A sentence you want to place above a line | That line is missing a name, a function, or a type |
| `so`, `rather than`, `instead of` in a comment you're drafting | You're justifying the code instead of fixing it |
| A `/** … */` above a prop or a type field | Rename the field; the doc goes either way |
| An identifier that reads as a sentence | A comment smuggled into a name |
| `the`, `a`, `its`, `this` or `several` inside an identifier | Drop it; it adds length, not meaning |
| A name whose every word is also true of its neighbours | It identifies nothing; name what is unique to it |
| *answers*, *announces*, *refuses*, *names*, *problem* or *may* in an identifier or a test name | Narration; use the operation's verb: returns, emits, throws, contains, error, can |
| A word for a concept the code already names differently (*member*, *remembered*, *travel*) | A second vocabulary; use the code's word or ask before coining one |
| A time, count or id field without the noun of what it measures (`latestExpiringAt`) | The reader has to ask what it is; name its subject and its event |
| A time named for the mechanism that produced it (`latestSessionBiddingAt`) | Name what happened to the subject: `latestSessionStartedAt` |
| Two times of one subject in two forms of the verb (`StartedAt` beside `ExpiringAt`) | Use one form: `latestSessionStartedAt` and `latestSessionExpiresAt` |
| A value reported only because a consumer uses it as a stand-in for another concept | Report the concept itself under its own name |
| A description or test title that says *these*, *it* or *they* about something not in view | Name the entity in the model's words |
| Two "different" things that always change together | They're one thing |
| An abstraction with one call site | Inline it until the second arrives |
| Several new files in one change, each with a single consumer | One behaviour split past the point anyone can read it; inline until a second consumer exists |
| A concern's pieces spread across `hooks/`, `utils/` and `components/` | Group by subject, not by shape; readers ask "where is X", never "what kind of thing is X" |
| The same rule as a config value here and a condition there | It will drift, and each side's tests still pass; make it one declaration both call |
| A component reads one concept from two objects (the address and the answer, the input and the result) | Two sources; derive one model from them and stop exposing the raw ones |
| A hook or function takes two parameters that describe the same thing | Callers will mix them; take one and let it answer for itself |
| The same derived expression in several components (`x ?? fallback`, `day === today`) | One rule restated per caller; make it a getter on the object that owns the data |
| Data kept from an earlier request drawn with flags read from the latest input | Two snapshots on one screen; facts travel with the data they describe |
| Two overlays, toggles or modes behind one control, each with its own boolean | One state machine split in two; model the states and the transitions once |
| A fixture that returns the same answer whatever it is asked | It hides every disagreement between request and answer; make it answer the request |
| Reaching for a test or checklist to keep two places in step | A compensation for duplication; delete one of the places instead |
| An effect whose guard reads a value that is not in its dependency list | Not idempotent: any re-run re-asserts it over whatever changed since |
| A factory returning an object of closures, with a type declared to describe it | A class written longhand; declare the class |
| Module-level functions under a class that only the class calls | Its private methods, living outside it |
| Exported functions that all take the same leading argument | That argument is a constructor |
| `new X()` with no arguments, or an injected provider with no state and no dependencies | Nothing to hold; make its methods static |
| An exported error class in the file that throws it | Its own file; whoever catches it should not import the thrower |
| A file exporting behaviour alongside types, errors or constants | One exported unit per file, named after it |
| A constant declared between two functions | Constants sit together at the top of the file |
| A helper declared above the function that calls it | Callers first; the file reads top-down |
| Declarations gathered at the top of a function, lines away from their use | Declare each where it is first needed |
| A new line in a constants file named for its module | The constant belongs with its owner, or in a file named for its meaning |
| A second review thread saying "same as above" | You fixed the line, not the rule |
| A new component or pattern in one place while the same thing elsewhere still does it the old way | The improvement is half-landed; switch the other instances in the same change |
| A flag parameter that switches behavior | Usually two functions wearing a trench coat |
| A condition below a stack of hooks that returns null | The denial belongs above the hooks |
| A data hook or `refetchInterval` inside a component rendered once per item | One request and one poll each; fetch once for the set |
| An API with `thing(id)` and no `things(ids)`, behind a list screen | The endpoint is deciding the screen's request count |
| `Math.min`/`parseInt`/`.trim()` inside an input's `onChange` | The field cannot be cleared or half-typed |
| A `catch` that logs and returns | A swallow, if anything outside the process is now inconsistent |
| "Don't fail the whole batch over one row" | A quiet recurring leak bought with a loud one-off failure |
| A `default:` branch that picks a sensible value | Unrecognised input is being treated as routine |
| One falsy return for "nothing to do" and "unknown" | Two cases wearing one value; the caller cannot tell them apart |
| A mutation typed `Boolean` or `void` whose input was a list | The outcome shape lost the items |
| `every`/`some` used as a gate over user-supplied items | One bad item is rejecting the good ones |
| `Promise.all` over independent writes | Siblings still run; you stopped watching, not working |
| One transaction spanning items that share no invariant | A failure discards work that was already correct |
| A retry that resubmits the whole input | The items that succeeded are about to be redone |
| A cap you cannot trace to an external authority | You invented the constraint |
| A guard on the dimension the chosen protocol exists to remove | The real limit is a different dimension |
| A `switch` over string literals this layer did not define | The mapping belongs at the adapter, not here |
| A contract field typed `String` that consumers branch on | It is a closed set; make it an enum |
| A domain enum fed by a third party with no `UNKNOWN` member | The first value they add becomes an unhandled case |
| Swapping a dependency would touch a screen or a locale file | Its vocabulary escaped the adapter |
| A vendor's raw code shipped "for debugging" beside the mapped one | Two protocols; someone will branch on the raw one |
| A vendor's name in an error class | The folder may carry the vendor's name; what it throws may not |
| An error class extending `Error` or `CustomError` outside a script | Every error extends the application's base, with the generic code and a 500 when no client can act on it |
| A vendor's status, id or response text interpolated into an error message | The message is on the wire; the detail goes on `cause` and in the adapter's log line |
| An error class in an `errors/` folder | Every error is filed with the contract, in `models/`, whoever can act on it |
| A file under the vendor's module importing a domain model, enum or service | The vendor has learned the domain; return its own closed type and let the domain map it |
| A domain service switching on a vendor's values outside its provider folder | The mapper belongs in `<domain>/<provider>/` |
| A webhook handler calling a domain service | Emit the vendor's event; the domain's listener decides whether it cares |
| A module outside the owning domain importing a vendor module | Ask the domain that owns the thing; it chooses the backend |
| Deleting a comment that names an outside system | Do the strike-out first; the residue may be clause 7 |
| A mock that answers whatever it is asked | The test cannot tell a call it meant from one it never considered; make unconfigured calls throw |
| A test nobody has seen fail | Break the code it covers and run it before trusting it |

## Before you present the work

Run this silently and fix what it finds — don't annotate the review, and don't narrate it:

1. Does it solve exactly what was asked, with no speculative extras?
2. Does it compile and typecheck, with correct imports and types?
3. Is there a simpler way to get the same behavior?
4. Any duplication, dead code, unused abstraction, or misleading name left behind?
5. Are errors handled explicitly at the boundaries, and does it break existing callers or tests?
6. Does every failure path either restore the invariant or propagate — no log-and-continue, no
   falsy return standing in for "unrecognised", and no batch of independent items collapsed into
   one status?
7. Can every limit and validation be traced to something outside this code that imposes it?
8. Does any vendor vocabulary cross the adapter — in a field, an enum, an error's name, an error's
   message, a return type or a file filed with the contract — and would swapping that dependency
   reach beyond the vendor's module and one provider folder per domain?
9. Does every file export one unit named after it, with errors in their own files and shared
   behaviour on a class rather than loose functions or a factory of closures — static when the class
   has nothing to hold? Does each file read top-down, with its constants first, every function above
   the ones it calls and each local declared where it is first needed, and is no constant kept in a
   constants file named for the whole module?
10. Can a reader understand each behaviour this change adds by opening one file, and is every rule
    it introduces stated in exactly one place?
11. Can every fact the change puts on screen be traced to exactly one source, and does everything
    drawn together, kept data included, come from one snapshot of the state?
12. Read as someone who has not seen the code, does every name the change adds (identifier, field,
    GraphQL description, test title, error message) use the word the code already has for its
    concept and the operation's own verb, and say what it is without its definition open?
13. Would you put your name on this in a review?

Then run the comment sweep in `.junie/comments.md` over every file you touched — enumerate
mechanically first, adjudicate second, re-run to confirm. This one step is *not* silent: report the
`found / deleted / kept / trimmed` accounting, with a Keep clause number beside each survivor.
Reporting "nothing needed removing" on a change where the sweep printed lines is a failed sweep; so
is a sweep that deleted a fact about an outside system without doing the strike-out first.

Revise until all thirteen are yes and the accounting balances, then present the result.

**The one thing worth saying out loud:** if a real trade-off shaped the design — simplicity against
extensibility, duplication against coupling, consistency against latency — state it in a line, along
with the alternative you turned down and what made it lose. A note that records only the option you
picked cannot be re-examined later, when the constraint behind it has quietly changed. Everything
else about the review stays silent.

## Where this lands in this repo

The rules above are written against a generic codebase so they stay true when files move. These
notes are the only place the skill names real code; when the code changes, update them, not the
prose.

[^application-error]: The application's error base is `ApplicationError` under `qub-menu-backend/src/error-handling/`. Its `code` resolves through `locales/*/backend-errors.json`, `900` is the generic code, and `ApplicationErrorFilter` sends the exception's `message`, code and status to clients, never its `cause`. Every backend error extends it (`RedisUnavailableError` and `LocationAdSessionsMissingError` take `900` and 500), asked for in review on qubhq/qub-menu#480. An error a script throws (`scripts/`, `prisma/migration-scripts/`) extends `CustomError` from `ts-custom-error` instead.
[^layout]: A module's `models/` folder is the contract: GraphQL models, inputs, enums, events and every `ApplicationError`.
[^declaration-files]: `packages/schedule/src/weekdays.ts` holds `WEEKDAYS` and the `Weekday` type built from it, and the Dashboard's schedule card types are in `src/components/schedule/types.ts`.
[^formatters]: `ScheduleFormatter` in `@qubhq/schedule` and the Dashboard's `SessionDurationFormatter` hold their locale, and components get them from `useScheduleFormatter` and `useSessionDurationFormatter`. Asked for in review on qubhq/qub-menu#471, where the session duration had started as `formatSessionDuration(seconds, locale)`.
[^vendor-module]: `qub-menu-backend/src/cloudflare/` (Stream and Images) and `src/stripe/` are vendor modules. The video domain's provider folder is `video-asset/cloudflare-stream/`, holding the mapper and the listener; other modules reach images and videos through `ImageAssetUnsafeService` and `VideoAssetService`, never the Cloudflare services.
[^literals]: The Dashboard's schedule code names its literals this way: `TYPED_ALL_DAY` in `ScheduleTimeField.tsx`, `THREE_DIGIT_TIME`, `FOUR_DIGIT_TIME` and `UTC_MIDNIGHT` in `schedule-time.ts`, and `SHORTEST_SPAN` in `ScheduleWeekView.tsx`, while `ruleAfterRule` in `ScheduleDialog.tsx` writes `'00:00'` as it is.
[^constants]: In Display's ads module the wait before the sticky brand moves, which the banner's rule and the row's rule both read, is `sticky-brand-wait.ts`, the ad badge's delay and transition sit together in `ad-badge-compact-timing.ts`, and the ad item markers, a menu's and a location page's, in `ad-item-markers.ts`. `ads/const.ts` predates the rule and takes no new lines.
[^shape-words]: In `@qubhq/schedule` a stored `ScheduleInterval` is an *interval* and a `DayHours` entry is a *range*, so `WeekHours` has `rangesByDay(intervals)` and `minutesTakenByPreviousDay(previous)`.
[^argument-nouns]: `CampaignBudgets.availableWithBalance(balance)` in the Dashboard's campaign budget sheet, `ticksInSpan(span)` in `ScheduleWeekView.tsx` and `ruleAfterRule(last)` in `ScheduleDialog.tsx`. Asked for again on #469 (`hourlyAdSessionsOnDate(date)`, not `hourlyAdSessionsOn`) and #480 (`adSessionsDurationInSummaries(summaries)`, not `adSessionsDurationOf`).
[^articles]: Asked for in review on qubhq/qub-menu#422 (`hasATotalToHold`, `daysBetweenTheDates`, `OpenedByItsTrigger`), #433 (`hasNoticedThisDocument` in Display's `AreaChangeNotice`) and #435 (`hasSeveralMenus` in the menu's bottom bar).
[^naming-reviews]: Asked for in review on qubhq/qub-menu#427 (`problemWith`, `CampaignBudgetTodaysBudget`), #431 (`REMEMBERED_BALANCE_TYPE`, for `STORED`), #433 (travel mode), #453 (`answersOneMinimumPerInterval`, "sounds like a mocking method"), #455 (`announce`), #467 ("who may ignore", for "who can ignore"), #468 (`oradea` for `firstLocation`), #476 (`liveMembers`, "names no location", `announcing`, `CampaignEyesLocation`, `answered`), #479 (`turnStickyBrandBannerAround`, "refuses"), #480 (`answeredLocationIds`, for `posthogLocationIds`) and #481 (`latestExpiringAt` with "When the last of these guests stops counting", "answers" for "returns", `latestSessionBiddingAt` for `latestSessionStartedAt`, `latestSessionExpiringAt` beside it for `latestSessionExpiresAt`).
[^storage-encoding]: `WeekHours` in `@qubhq/schedule` reads an interval stored as ending at 23:59 as a range ending at midnight, minute 1440, in `rangesByDay`, and writes 23:59 back only in `rangeIntervals`.
[^strict-mocks]: In the backend, `qub-menu-backend/test/setup/failOnUnmockedCalls.ts` makes every jest-mock-extended and `@suites/unit` mock throw `UnmockedCallError` on a call nobody set up, and the fakes most specs share are fixtures in `test/fixtures`. The rules, with the `// given`, `// when`, `// then` layout of a test, are in `.junie/testing.md`.
[^events]: With `@nestjs/event-emitter`, `emitAsync` awaits every listener and rejects if one does; `emit` is fire-and-forget.
[^improvement]: Display's home feeds got skeletons of a moment post and of the location cards in place of spinners (QM-1065); the same skeletons then replaced the spinners wherever those cards load (a shared moment, a location's feed view, the map's location popover, the next page of a feed), while the grid view kept its spinner because no tile skeleton was made.
[^problem-first]: On QM-1127 (qubhq/qub-menu#532) a review comment noted that a food item row mounted its actions twice, as buttons and as a More options menu with CSS hiding one, and suggested measuring the table's width in JS. That became `useIsWide`, a `MutationObserver` and a context per owner, and took two follow-up bug fixes, before anyone checked what the hidden copy cost: Radix mounts no closed dialog, sheet or menu content, so it was a few cheap hooks per visible row. The goal, a table that fits a phone, never needed more than container queries.

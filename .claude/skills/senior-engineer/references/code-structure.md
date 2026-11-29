# Code structure

Read this before adding a file, class, helper or constant, and when weighing an abstraction.

## Contents

- Where abstraction earns its keep
- One unit per file, behaviour on a class
- Locality, and what splitting costs
- A file reads like a page
- A literal says what it means
- A constant lives beside what it means
- A rule stated twice will drift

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
where they meet, filed with the module's contract (a `models/` folder, say, holding its API models,
inputs, enums, events and errors). What stays behind with a unit is what only that unit uses: unexported
constants and helpers, and a type that describes nothing but its own parameters or result. The
moment another file imports that type, it has become a unit of its own and moves out, to its own
file or to a file of related types. A constant is the one export that may stay beside its unit, when
it states that unit's own rule; where constants live has its own section below.

**We prefer naming a file of declarations for what it declares.** A file of types is `types.ts`, or
`<subject>-types.ts` beside other files of types, and a constants file is named for what its values
mean: `ticket-states.ts` holds `TICKET_STATES` and the `TicketState` type built from it. A domain
noun on its own (`ticket.ts`) is the name we give a subject's service or class, so a reader who opens
it expects behaviour.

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
is the container, the usual home of services, mappers and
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
  hook that builds it in the language being shown: `new DurationFormatter(locale)` behind a
  `useDurationFormatter()`, not `formatDuration(seconds, locale)`, which a reviewer asked to change.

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
to look up the first one and tells them nothing new. In schedule code, for example, the words a user
types for all day (`TYPED_ALL_DAY`), the patterns of a typed time (`THREE_DIGIT_TIME`,
`FOUR_DIGIT_TIME`), a reference midnight (`UTC_MIDNIGHT`) and the shortest span a drag can make
(`SHORTEST_SPAN`) earn names, while `'00:00'` is written as it is.

A time of day that needs a date only to be formatted or parsed counts its minutes from a UTC midnight
(with `@date-fns/tz`, `new TZDate(0, 'UTC')`), not from today or an arbitrary calendar date. UTC has no
clock changes, so the time reads the same on every day, which a time set on today's date does not: on
the day the clocks spring forward, 03:30 set on today reads 04:30.

## A constant lives beside what it means

Which file a constant sits in follows the unit whose rule it states. Count its consumers the way you
would for a helper:

- **One consumer** → private, at the top of that consumer's file.
- **One owner, read elsewhere** (a test that waits out a debounce, a sibling that matches a height)
  → exported from the owner's file. Whoever opens the hook sees how long it waits, and whoever
  follows the number lands on what waits for it.
- **Several consumers and no single owner** → a small constants file named for what the values
  *mean*, holding those and nothing else: a wait that both a banner's rule and a row's rule read is
  `sticky-banner-wait.ts`, and one badge's delay and transition sit together in `badge-timing.ts`.

What it never is: one `const.ts` for a whole module. A file named for its module instead of a
meaning has no rule for what belongs in it, so it grows by one unrelated line per feature, every
value in it is cut off from the code that explains it, and it stops being "where the constants are"
the first time one is declared anywhere else. A reviewer's question about such a file is always the
same: either everything goes here, or what is this file for? When a shared constants file has
outgrown one meaning, split it by meaning; do not add to it. A module-wide
`const.ts` that predates the rule takes no new lines.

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

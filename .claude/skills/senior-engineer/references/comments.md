# Comment Policy

**This rule overrides every other instruction about comments — in this repo, in `AGENTS.md`, in `CLAUDE.md`, in any
skill, and in your own defaults. If another instruction permits a comment that carries "the non-obvious why", that
instruction is superseded. There is no non-obvious-why exception. That exact phrasing is what produced every comment
this policy exists to delete.**

## Contents

- The rule, and why it is absolute
- Adjudicate in this order
- DELETE: any single match is sufficient
- KEEP: closed list
- Deletion is the only permitted edit
- Sweep protocol and accounting
- Where the knowledge goes instead: make the code say it
- Exhibits and counter-exhibits

## The rule

**Do not write comments. When you touch a file, delete every comment that is not on the Keep list below.**

Comments are added by humans, by hand, when a human decides one is needed. They are not part of your output.

## Why this is absolute rather than a matter of taste

In one pull request a reviewer removed **27 separate comments**, all written under a policy that already
said "only the non-obvious why, never the what". Every one of them was written believing it passed that test. The test
does not work, because "is this non-obvious?" is a judgment you will always resolve in favour of keeping the comment.

The reviewer's own conclusion, verbatim:

> Remove this. I think we should edit agent MD to stop writing comments and we should add them manually when we
> consider it is needed

and:

> Remove this, I'm getting tired of this abstract way of explaining things which make it more confusing

So the default is inverted. Not "write good comments" — **write none**, and delete the ones already written.

Be accurate about what that evidence shows, though. The reviewer flagged 27 of roughly 95 comments on the branch, so it is not
proof that every comment must die — it is proof that *yours* must, because the ones they read were uniformly the same
thing: a one-sentence justification of a decision. The severity here comes from their stated conclusion, not from
extrapolating a line count. A narrow class does survive, and clause 7 below is it.

## Adjudicate in this order

Two steps, in this order, on every candidate:

1. **Strike out every clause about what *we* decided, chose, or preferred.** If what remains is a checkable claim
   about something *outside* this repository, KEEP clause 7 applies to that residue: trim the comment to it and
   stop. The DELETE triggers never see it.
2. **Otherwise apply the DELETE triggers to the whole comment.** One match, it goes.

The order is the entire safeguard. A comment that mixes an external fact with our reasoning will trip a DELETE
trigger on the reasoning — most often clause 1, because a sentence that pairs the two is almost always joined by
"so". Run the triggers first and the fact dies as collateral. Step 1 is mechanical, you will usually come out of
it empty-handed, and it is not a loophole to go looking for — but skipping it is how the only record of an
external constraint gets destroyed by a sweep that looked entirely correct.

```
// Only one subscription is allowed per account, so this points at production.
```
→ strike "so this points at production"; keep the per-account limit. Not the reverse, and not both gone.

**A comment in a file the sweep's extension list does not cover is still subject to this policy — and still
protected by it.** Infrastructure and config files (`.tofu`, `.tf`, `.yaml`, Dockerfiles) are where clause 7
concentrates, because they have no types, tests or names to carry a fact instead. Being outside the search
pattern is not licence to delete on sight; if you are editing the file, adjudicate properly.

## DELETE — any single match is sufficient

You do not weigh these against each other and you do not look for reasons a comment survives. One match, it goes.

1. **Justification epigrams.** The body contains `so`, `so that`, `rather than`, `instead of`, `, not …`, or
   `because` used to explain a choice. *(22 of the 27 removed comments matched this alone.)*
2. **Any comment on a type or interface member.** Prop docs, field docs, option docs. All of them, without exception.
3. **A single-sentence `/** … */` above a function, hook, component, constant, or type.** The "header epigram" shape.
4. **Anthropomorphism or metaphor.** Code that "owns", "hears", "stays quiet", "fails loudly", "reads the same",
   "sits where", "keeps", "wants", "knows"; nouns like "veil", "wash", "gap".
5. **Restating the code**, including at one remove — naming the mechanism the line already names.
6. **Describing what a caller, a sibling component, or the backend does.** Not this file's business.
7. **Defending a design decision**, arguing against an alternative, or pre-empting a reviewer's objection. If it needs
   defending, the reviewer will ask, and they may be right — one such comment in that PR was met with
   *"I don't get it why this would be a problem, we should control it by invalidating the query, no?"*
8. **Usage instructions** ("Drop inside a `relative isolate` surface", "call before X").
9. **Explaining a name.** Rename the symbol and delete the comment.
10. **A `//` comment inside a function body** explaining the next statement or a branch.
11. **Migration/temporary notes** without a tracker id ("drop this once …", "for now", "until we …").
12. **Section banners and group headers** inside a function or a file: `// --- setup ---`, `// Errors`,
    `// Helpers`, or a header introducing the functions below it. A function that needs a banner is
    two functions; a file that needs one is several files, one per exported unit, and a group of
    functions that needs a header is a class whose name is that header. The `// given`, `// when` and
    `// then` of a backend test are the one exception, Keep clause 10.
13. **Reconciling two conventions in prose** — "`dayOfWeek` counts from Monday, `Date#getDay` counts from Sunday",
    "the API sends cents, we display dollars", "this side is UTC, that side is local". This one feels like the most
    useful comment you will ever write, and it is the most dangerous, because it substitutes for a fix. The next
    person does not read it; they read the expression, and `(date.getDay() + 6) % 7` tells them nothing. Encode the
    convention so the compiler refuses the mix-up, then delete the comment. See the worked example below.
14. **Describing an untyped, unlinked cross-file contract** — a CSS custom property, `data-` attribute, event name,
    storage key, or a shared number that one file writes and another reads. Prose is not a link: nobody greps for a
    sentence. Export a symbol that both sides import, so *Find Usages* and go-to-definition reach every participant,
    then delete the comment. Two files agreeing by convention is not a contract, it is a coincidence waiting to
    break.
15. **"Deleting this would break X"** — "without this the card paints twice", "content arriving later would never
    reveal the navigation". A comment does not protect anything; the person deleting the code is reading the code.
    Protect it for real: a test named for the symptom, an assertion that throws, or a name that makes the line
    obviously load-bearing. If none of those is proportionate, the honest answer is that the code is not actually
    protected — say so in the PR, not in a comment.
16. **Deriving a magic number in prose** — "two padded digits at 0.65em each = 1.3em, which is the floor". Name the
    constant *and the scope it belongs to*, and write the derivation as an expression:
    `SEGMENT_MIN_WIDTH_EM = ROLLING_DIGIT_WIDTH_EM * DIGITS_PER_SEGMENT` beats `1.3` under a sentence, because the
    arithmetic is now checked and the operand is navigable back to the component that owns it. This trigger is
    about a *derivation argued in prose*. It is not about a unit label: `// 100 MB` beside a byte count is Keep
    clause 8 and stays, and rewriting the literal as an expression is not a substitute for it.
17. **Anything you wrote in this session or this branch that is not on the Keep list.**

## KEEP — closed list, nothing else qualifies

This list is exhaustive. If a comment is not literally one of these eleven, it is deleted. Do not reason by analogy
from them and do not construct a twelfth — clause 7 is the one that will tempt you, because almost anything can be
narrated as though it were about the outside world. Hold it to the falsifiability test, not to how useful the
sentence feels.

1. **Comments that already existed on the base branch** and that your change does not touch. Not yours to churn.
2. **Tooling directives**: `eslint-disable*`, `@ts-expect-error`, `biome-ignore`, `prettier-ignore`, `@vite-ignore`,
   `c8 ignore` — including the short reason the tool requires.
3. **A URL that is the payload**: a permalink to a spec, an upstream issue, or undocumented third-party behaviour that
   cannot be re-derived from this repo. The link must be the point; a sentence with a link appended is not this.
4. **`TODO(ABC-123)` / `FIXME(ABC-123)`** carrying a real id from the issue tracker. No id, no comment.
5. **Generated-file banners and licence headers.**
6. **A comment the user or a PR reviewer explicitly asked you to write, in words.** Cite the request when you keep it.
7. **A checkable fact about behaviour outside this repository** that the reader cannot recover by reading the code:
   a library quirk documented nowhere, a browser or input-device behaviour, a provider's API contract or sentinel
   values, a platform, calendar or DST rule. The test is falsifiability against something external — a version
   bump, a browser update or a different device could make the sentence *wrong*. Apply it with the strike-out from
   *Adjudicate in this order*: cut every clause about what *we* decided; if a checkable external claim is still
   standing, keep that residue. "nuqs moves the `?tab=` param shallowly", "`addMonths` clamps 31 Jan to 28 Feb",
   "the API reports `-1` for a value it has not computed and `0` for one it could not read", "only one webhook
   subscription is allowed per account" all qualify. "The editor tab edits a local working copy" does not — that
   is us. Neither does a **convention mismatch** ("theirs counts from Monday, ours from Sunday"): it names an
   outside system and still fails the clause, because it is a claim about *our* boundary and a comment cannot hold
   a boundary. That is DELETE trigger 13, and the fix is a type.

   **A test, a name or a type covering the same line does not displace this clause.** They record what *we* do
   with a value; the clause is about what the *other system* sends. A test named `treats -1 as unknown` pins down
   our handling and says nothing about whose convention `-1` is — a reader still cannot tell an external sentinel
   from someone being defensive, and the test goes on passing after the provider changes it. So ask the question
   the clause actually asks — *can a reader recover this fact about the outside world from anything in this
   repository?* — not the weaker question of whether some test happens to touch the same line. Where both are
   warranted, write both; the test and the comment are not competing for the same slot.

   **The clause is scoped to the layer that actually touches the outside system.** An external fact is keepable
   in the adapter that talks to that system; the *same sentence*, deeper in, is not a comment you keep — it is
   evidence that something leaked in and the comment is offering to make the leak comfortable. So when you want
   to write "these values come from <vendor>" in a file that does not talk to <vendor>, you have found a design
   problem wearing a documentation problem's clothes. Move the values to the adapter and translate them into
   terms this codebase owns; the comment then has nothing to explain, because the vendor's words are no longer
   here. Watch for this specifically when a file switches over string literals it did not define — that is the
   shape the temptation takes, and annotating it is the one response that makes it permanent.
8. **A unit or magnitude gloss on a numeric constant** — `// 100 MB`, `// 30 minutes`, `// 3 days`. Two or three
   words, on the declaration line, naming what the number *is* in human units. No prose, no justification, no
   second clause: the moment it says why the number was chosen it is a justification epigram and goes. It earns
   its place because a reader scanning constants reads magnitudes, not arithmetic. Writing the literal as an
   expression (`100 * 1024 * 1024`) is a good thing to do independently and is *not* a substitute — the reader
   still has to do the multiplication, so if you find yourself offering the expression *instead of* the gloss,
   you have traded the thing they wanted for the thing you preferred.
9. **Upstream text carried into an ejected file, unchanged.** A file ejected from a framework, such as React Router's
   `entry.server.tsx` or `entry.client.tsx`, is a hand-maintained copy of the template the framework ships, and the
   only thing that makes it maintainable is that it can be diffed against upstream. When you port an upstream
   change into one, the comments that came with it are part of what you are porting — reproduce them exactly. The
   clause covers text that exists in the upstream file and nothing else: a comment you write yourself in an ejected
   file is adjudicated like any other, and editing upstream's wording so that it stops tripping a DELETE trigger is
   the failure *Deletion is the only permitted edit* describes, not compliance with it. A divergence from upstream
   you decide not to port is recorded in a ticket, not in a comment.
10. **`// given`, `// when` and `// then` in a backend test.** The three steps of a test, each marked on a line of
    its own, with `// when / then` and `// given / when / then` where steps share a statement. A reviewer asked for
    them: "I wish we would keep the // given // when // then formatting, it made tests easier
    to read". The marker is the whole comment: words after it are a comment of their own and are adjudicated as one.
    No other section marker is kept by this clause, in a test or anywhere else; DELETE trigger 12 still reaches
    those. How a test is laid out under the markers is in [testing.md](testing.md#test-layout).
11. **`// TODO: Replace Mock with real implementation` above mock code, with the real implementation under it.** A mock
    lives where its real code will, and every piece of it (a query, a resolved field, a service method, a constant
    that only shapes invented numbers) carries the marker on the line above, followed by what the real code
    returns, what it reads and from where, and the logic it follows, taken from the task or its plan, so whoever replaces it
    starts from the comment. Asked for in words: "put a comment on top of it
    like `// TODO: Replace Mock with real implementation` a unique message we can easily grep by". The comment goes with the mock.

Note what is *absent*: "explains a subtle bug", "prevents a future regression", "documents a workaround", "warns the
next developer", "the reasoning was hard to reconstruct". Those are not exceptions. Nor is **"why this implementation
rather than the obvious one"** — the sequential-writes and raw-string-input comments feel like the most defensible
thing you will write, and they are the exact shape of all 27 that were deleted. If the obvious implementation is wrong, the
test that fails under it is the argument; the sentence is not. See *Where the knowledge goes
instead*.

**A reviewer's explicit ruling on a specific comment outranks every clause here, in both directions.** If someone
said "remove this", it goes even where clause 7 would have saved it — ``// Controlled rather than `defaultMonth`,
which is read once on mount`` is a genuine react-day-picker fact, and it was deleted because a reviewer asked. And if someone
asks for a comment, it stays under clause 6 whatever the DELETE triggers say. You are applying their judgment, not
adjudicating against it.

## Deletion is the only permitted edit

You have a strong, documented tendency to comply with the letter of this rule while defeating it. Each of these is a
violation, not a compromise:

- **Rewriting the comment** so it no longer trips a DELETE trigger. Rephrasing to dodge the word `so` is the single
  most common cheat. **Delete it.**
- **Shortening it**, or splitting one sentence into a shorter one.
- **Converting `/** … */` to `//`** or the reverse.
- **Smuggling it into an identifier.** Naming the intermediate is the right move, and *Make the code say it*
  below tells you to reach for it — but a *name* is a concept (`pageIsFull`), whereas
  `weCanOnlyReportAtLeastBecauseTheQueryPages` is this comment with the spaces removed. If the identifier reads as a
  sentence, you hid the comment instead of deleting it, and now it rots at every call site. The same test applies to
  a string, a type alias, or a test name invented only to carry the prose.
- **Refactoring solely to house it.** Extracting a function purely so the sentence has somewhere to live is worse
  than either option. If the extraction has no independent merit, drop the sentence and leave the code alone.
- **Moving it** to a README, an `AGENTS.md` bullet, or a commit message *as a substitute for deleting it*, when the
  content is a restatement rather than durable project knowledge.
- **Keeping "just the load-bearing half."** For a comment that fails the clause-7 strike-out there is no
  load-bearing half, and the whole thing goes. The one exception is the strike-out itself: when the residue *is* a
  checkable external fact, trimming to that residue is not a compromise, it is the prescribed operation, and
  deleting the block instead is the error this section is otherwise warning you about wearing a different hat.
  The tell that separates them: a strike-out only ever *removes* clauses. If you found yourself rewording,
  softening or re-deriving anything to make the survivor read well, you were rephrasing to dodge a trigger.
- **Declaring it pre-existing without checking.** Run `git log -S` or `git blame` before claiming clause 1.

If deleting a comment makes the code unclear, that is a signal about the *code*: rename the symbol, extract the
function, or narrow the type — and delete the comment anyway. The comment does not come back in a new outfit.
*Make the code say it*, below, has the four moves and the sentence-to-code tables; use it when the deletion leaves a
real gap, which is rarer than it will feel.

## Sweep protocol — run this in full, every time

You also tend to search sparsely so that few comments are found. So the sweep is mechanical and complete: enumerate
first, adjudicate second. Never scan "for suspicious ones" — you will find few, which is the failure mode.

**Step 1 — enumerate.** A candidate is any *added* line, in a file this branch changed, that matches any of:

| # | What to match | Why it is listed separately |
| --- | --- | --- |
| a | Line begins with `//` | The common case |
| b | Line begins with `/*` | Block comment opener |
| c | Line begins with `*` | Continuation line of a block — miss this and a four-line JSDoc reports as one |
| d | Line contains `{/*` | JSX comment. Begins with `{`, so (a)–(c) never see it |
| e | Line contains `//` **not** preceded by `:` or `/` | A comment trailing code. The `:` exclusion is what stops `https://` inside a string from matching |

Over the extensions that carry comments — `ts tsx js jsx mjs cjs css scss gql graphql vue svelte tofu tf yaml yml`
and the others the script knows; it names on stderr any changed file whose type it does not, and you check those by
hand. In files whose comments start with `#` (YAML, GraphQL, shell, Terraform), a `#` counts
as `//` does in the table. Stylesheets are on that list because a `/* … */` above a CSS custom property is the same
comment wearing a different suit, and infra and config files are on it because that is where clause-7 facts collect,
having no type or test available to hold them. Extend the list rather than skipping a file: an unenumerated comment is
adjudicated by nobody, which is how one gets deleted without a clause and how another survives without one.

Diff the **merge base against the working tree**, never `origin/main...HEAD`. The line numbers have to match the files
you are about to edit; diffing against `HEAD` means your first deletion renumbers everything below it and the
verification in Step 4 goes blind.

On bash or zsh, run the bundled implementation from inside the repository. `$SKILL` is this skill's folder, the one
holding `SKILL.md`. Name the base when the pull request targets something other than the remote's default branch:

```bash
bash "$SKILL/scripts/find_added_comments.sh"
bash "$SKILL/scripts/find_added_comments.sh" origin/release
```

**On PowerShell, or any shell where that will not run, write the equivalent for the host and satisfy the table
above** — the criteria are the rule, the script is only one way to apply them. Do not quietly fall back to a
one-line `grep '^\s*//'`: that is the version one team tried first, and it silently missed seven JSX comments
and a CSS comment on a single branch. A sweep that under-reports is worse than no sweep, because the clean result it
prints is indistinguishable from a clean file.

Whatever you write, prove it on this probe before trusting it (the bundled script checks itself with `--self-test`).
**Every one of these five must appear in the output** — if any is missing, the enumerator is broken and any clean
report it gives you is worthless:

```
    // a plain line comment
    /** a one-line block */
     * a continuation line of a block
    {/* a JSX comment */}
    const x = 1 // a trailing comment
```

**Over-reporting is fine and is not a bug to fix.** These two shapes trip the bundled script, because
telling a comment from a string needs a real tokenizer and a shell pipeline does not have one:

```
    const url = 'https://example.com/a//b'
    const re = /https?:\/\//
```

Adjudicate them as what they are — code, not comments — and move on. Do **not** narrow the pattern to make them go
away: every clause in the table above is load-bearing, and trimming one to quieten the output is how a sweep starts
missing real comments. A noisy list you read is worth more than a tidy list you trust.

**Step 2 — write the count down before you touch anything**, so the number is fixed before judgment starts. It counts
*lines*, so a four-line block counts four times. That is deliberate: over-counting is safe, under-counting is not.

**Step 3 — adjudicate in list order**, running the two steps of *Adjudicate in this order* on each. Default DELETE;
keeping requires naming the Keep clause number. Delete whole blocks, never the middle of one — the sole exception
being a clause-7 strike-out, which removes the clauses that are ours and keeps the external residue. Run the
formatter afterwards, because removing a line can leave doubled blank lines.

**Step 4 — re-run Step 1 until every line it still prints is one you are keeping.** This is not ceremony; one pass is not
guaranteed to be a fixpoint. Anything else still printed is a comment you decided to leave — it needs a clause number
or it goes.

**Step 5 — prove you did not over-delete.** Keep clause 1 protects comments that were already on the base branch, and the
only honest check is set-based: every line your uncommitted edits removed must be one this branch added. Name the same
base as in Step 1:

```bash
bash "$SKILL/scripts/find_added_comments.sh" --removed
bash "$SKILL/scripts/find_added_comments.sh" --removed origin/release
```

Empty output means every line you removed was one this branch added. Anything printed is a line you took from someone
else, and it goes back. Run it while the sweep is your only uncommitted change, because any other edit to an older line
shows up too.

## Accounting — required in your reply

Report, in this exact form, and never in prose that blurs the numbers:

```
Comments found: N
Deleted: M
Kept: K       (each: file:line — Keep clause #)
Trimmed: T    (each: file:line — the clause-7 residue that survived)
```

`N` must be the raw count from Step 1, including the ones you kept. `M + K + T` must equal `N`; if it does not, you
edited comments instead of deleting them, which is the cheat above. Reporting "no comments needed removal" on a branch
where Step 1 printed anything is a failed sweep — re-run it.

`T` exists so that a strike-out has to be declared rather than passed off as a deletion, and so that a sweep which
reports `T: 0` on a branch that talks to an external system is visibly worth a second look. **A high delete count is
not a good result.** The number that matters is whether every line is on the right side, and an over-eager sweep and
a lazy one produce equally wrong diffs — the difference is only that the lazy one is easier to catch afterwards.

## Where the knowledge goes instead: make the code say it

The rule is that you write no comments. That is not a subtraction, because the sentence you were
about to write is usually real knowledge — it just has a better home than a comment, and a comment
is a refactor with the work left out. The habit to build is a single question: **what would this
line have to look like for the sentence to be unnecessary?**

Deleting comments does not mean discarding what you know. Each destination cannot silently rot, which a comment can:

| What you wanted to say | Where it goes |
| --- | --- |
| This input is invalid / this state is impossible | A type, or a guard clause that throws a named error |
| This edge case must keep working | A test named after the case |
| This is how the team does X, always | A bullet in the project's agent instructions (`AGENTS.md`, `CLAUDE.md`) |
| This module has real complexity to explain | A `README.md` beside it |
| This third-party behaviour is documented somewhere | Keep clause 3 — the permalink, alone |
| This third-party behaviour is documented nowhere | Keep clause 7 — the fact itself, stripped of our reasoning. A test of our handling is not a substitute |
| These values come from a vendor, and this file is not the adapter | Not a comment. Translate them at the adapter into a type this codebase owns |
| This number is 104857600 bytes | Keep clause 8 — `// 100 MB` |
| This is a temporary shape | Keep clause 4 — `TODO(ABC-123)`, or a real ticket and nothing in the code |
| This name is confusing | Rename it |
| This function is hard to follow | Split it |
| Where each part of this file starts | One exported unit per file; the file name is the heading |
| These functions share a config, or belong together | A class: the shared input is the constructor, the functions are its methods |
| Two sides disagree on index base, unit, sign, or zone | A branded type plus named conversions — the compiler rejects the mix-up |
| Two files share a CSS variable, event name, or number | One exported symbol both import, so *Find Usages* reaches both |
| Deleting this line would break something | A test named for the symptom, or a name that says the line is load-bearing |
| This literal is derived from that one | A named constant whose value is the expression |

The same, in concrete cases:

| The sentence you wanted to write | The change that says it instead |
|---|---|
| "A full page means we can only report *at least* this many" | `const pageIsFull = results.length === PAGE_LIMIT` |
| "Land on the first gap, not the top of the form" | Extract `firstIncompleteSection(details)` |
| "This prop is never rendered; it labels the control for screen readers" | Rename the prop `accessibleLabel` |
| "This id is an account on some paths and a user on others" | A union type — the compiler enforces it |
| "`dayOfWeek` counts from Monday, `Date#getDay` counts from Sunday" | A branded `MondayFirstDay` and `toDateFnsDay()` — the mix-up stops compiling |
| "Every rule steps at least a day forward, so this terminates" | A test named for the property |
| "Don't reformat on every keystroke or the field can't be cleared" | A test that types `""` and asserts the box empties |
| "Temporary until X ships" | `TODO(ABC-123)`, or a ticket and nothing in the code |
| "This CSS variable is read by RewardsCard" | Export the class name; both sides import one symbol and *Find Usages* works |
| "Deleting this makes the card paint twice" | A test named for the symptom — a comment protects nothing |
| "Two digits at 0.65em each = 1.3em" | `SEGMENT_MIN_WIDTH_EM = ROLLING_DIGIT_WIDTH_EM * DIGITS_PER_SEGMENT` |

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

### Worked example: a convention mismatch (DELETE trigger 13)

This comment sat above a schedule filter, and it was accurate, and it was useless:

```ts
/** `dayOfWeek` counts from Monday, following `weekdays`, where `Date#getDay` counts from Sunday. */
const dayOfWeek = (new TZDate(new Date(), timezoneId).getDay() + 6) % 7
```

Nothing stops the next person writing `getDay()` straight into a Monday-based slot; the comment is two lines away
and they are reading the expression. Deleted, and replaced by a type that cannot be got wrong:

```ts
declare const mondayFirstDayBrand: unique symbol
export type MondayFirstDay = number & { readonly [mondayFirstDayBrand]: never }

export function toMondayFirstDay(date: Date): MondayFirstDay {
    return asMondayFirstDay((date.getDay() + 6) % 7)
}
export function toDateFnsDay(day: MondayFirstDay): Day {
    return ((day + 1) % 7) as Day
}
```

`toDateFnsDay(getDay(date))` is now a compile error, and so is `toDateFnsDay(3)`. The `% 7` arithmetic exists once,
behind a name that states which direction it runs. The comment described the trap; the type removes it.

## Exhibits — 27 comments a reviewer removed from one pull request

Read these as the calibration set (their project nouns are generalised here). If a comment you are about to write would fit in this list, it is already deleted.

```
/** Never rendered: it names the control for screen readers and titles the picker dialog. */
/** A stored file id is not the download id, so anything showing a file has to resolve one to the other. */
/** Doubles as the URL hash that scrolls to and rings this block. */
/** For lists whose items each open several queries, where mounting them all at once is the real cost. */
/** The photos a product has and what they are called, so the media card reads the same wherever it is shown. */
/** Side by side once there is room, so the divider has to switch edges with them. */
/** Sits where the old links used to be, because that is where someone looking for them will be. */
/** The window the draft opens with, so the row shows what clicking it produces. */
// Controlled rather than `defaultMonth`, which is read once on mount: changing the rule has to ...
/** The rule owns these dates, so a click here must change nothing. */
 * Drop inside a `relative isolate overflow-hidden` surface. The veil is what keeps the row's type ...
/** Spelled out rather than built from the value, so a rename fails loudly and the keys stay greppable. */
/** Deliberately short: these are the repeats people actually pick, not every rule a calendar can express. */
// End and check-in keep their offset from the start date, so overnight events stay overnight.
// Every rule moves at least a day forward, so this reaches the future and stops.
/** Scoped by header rather than by argument, so without `accountId` every account shares one entry. */
/** The editor tab edits a local working copy, so nothing else hears about a change unless it is told. */
// "Complete profile" should land on the first gap, not on the top of the form.
// State rather than a field: it is never missing, so it gets no prompt and no edit link.
// The query pages rather than counts, so a full page can only be reported as "at least this many".
// The printed code carries the plain link; the on-screen one adds a marker so sharing it online counts as no visit.
/** Anchors on the edit form's cards, so a link lands on the exact field it is about. */
/** Editing lives on the section, so a filled row stays quiet. */
/** The page's own actions, shown beside the name so they stay reachable once the row sticks. */
/** Says what to add, so it reads as the action it is: "Add a phone number". */
// Typed by field so a photo added to the media groups cannot be left unwatched here.
/** A migration aid: drop the notice, the badge and this key once people have found the tab. */
```

Every one reads as insight. Every one was deleted. Yours will read the same way to you, and it will be deleted too —
so do not write it.

## Counter-exhibits — the shapes reviewers put back

The exhibit set above calibrates one direction only, and read alone it will take you past the floor. Deleting a
comment that should have stayed is a real failure, not a safe default: unlike an over-written comment, which the
next reviewer strikes in a second, a deleted external fact leaves nothing behind to notice.

These are the shapes that have been restored after a sweep. Each was deleted under a trigger that looked airtight,
and in each case the same underlying error: reaching for a DELETE trigger before doing the strike-out.

| Restored shape | Deleted under | Why that was wrong |
| --- | --- | --- |
| `// 100 MB`, `// 30 minutes` | 5 (restating), 16 (deriving in prose) | The reader wants the magnitude. Clause 8 |
| A provider's sentinel values, error codes or documented-nowhere quirk | 3 (header epigram) | Clause 7. Its shape is not what disqualifies it |
| The same, where a test covers our handling of it | "the knowledge went into the test" | The test records us, not them. Clause 7 |
| An external constraint stated alongside our reaction to it | 1 (contains "so") | Only our half had to go. Strike out, keep the residue |
| An external fact in an infra or config file | outside the sweep's extensions | Same policy, both directions |

The failure mode these share is worth naming, because it feels like rigour while it is happening: **the DELETE
triggers are easy to apply and clause 7 is hard, so under any doubt the pull is toward deleting.** The triggers
match on surface features you can see at a glance — a word, a shape, a position — while clause 7 asks a question
you have to actually think about. Whenever you are about to delete a comment that mentions something outside this
repo, that asymmetry is operating on you. Do the strike-out explicitly, in writing, before you conclude.

The reviewer's own framing when restoring one of these:

> this is external information that should have been kept, maybe not so verbose, because it has implementation
> details, but should have been kept

"Maybe not so verbose" is the strike-out, stated in plain words: not deletion, not rewording — removal of the
clauses that are ours.

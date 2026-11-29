---
name: senior-engineer
description: >-
  Engineering judgment for writing, designing and reviewing code: when to abstract, module and
  third-party boundaries, error handling, naming, file layout, a strict no-comments policy with a
  sweep script, tests, scope and commits. Use this skill whenever code is written, changed, refactored
  or reviewed, even when the task sounds routine ("add this field", "fix this bug", "tidy this up",
  "make it reusable", "clean up this branch"). Use it too when shaping a module, API or component
  interface, integrating a service or webhook, adding a validation or limit, handling batches or
  retries, writing error messages or user-facing copy, naming things, writing tests, resolving PR
  review comments or splitting commits. The failures it prevents (speculative abstraction, drive-by
  refactors, swallowed errors, leaked vendor vocabulary, invented limits, comments and names a
  reviewer rejects) show up in ordinary changes far more than in big designs.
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
list of exceptions, and it lives in [references/comments.md](references/comments.md): the
adjudication order, the DELETE triggers, the eleven-clause Keep list, the sweep protocol, and the
accounting you report. Read that file before you touch code. The rest of this skill is how to write
code that never wanted a comment in the first place.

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

## How to use this skill

This file holds the judgment that applies to every change. The detail, with its reasons and examples,
is in `references/`. Before writing or reviewing, read the file for each area the change touches; most
changes touch two or three.

| The change... | Read |
|---|---|
| touches code at all | [references/comments.md](references/comments.md) |
| adds or renames an identifier, field, test title, error message or schema description | [references/naming.md](references/naming.md) |
| adds or rearranges files, classes, functions, constants or literals, or has you weighing an abstraction | [references/code-structure.md](references/code-structure.md) |
| adds or reshapes a module, service or API, talks to a third party, or converts a stored encoding | [references/boundaries.md](references/boundaries.md) |
| defines, throws or handles errors, reads outside input, processes many items or adds a limit | [references/errors-and-failures.md](references/errors-and-failures.md) |
| touches a component API, screen state, a form field or a string customers read | [references/ui-and-copy.md](references/ui-and-copy.md) |
| adds or changes tests | [references/testing.md](references/testing.md) |
| plans commits, replaces an old way with a better one or answers review comments | [references/changes-and-review.md](references/changes-and-review.md) |
| is a review or an audit | [references/tripwires.md](references/tripwires.md) first, then the files its rows point to |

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
complexity with nothing to pay for it. In one case a reviewer noted that a table row mounted its
actions twice, as buttons and as an overflow menu with CSS hiding one, and suggested measuring the
table's width in JavaScript. That grew into a hook, a `MutationObserver` and a context, and took two
follow-up bug fixes, before anyone checked what the hidden copy cost: a closed menu or dialog
(Radix, for one) mounts no content, so it was a few cheap hooks per visible row. The goal, a table
that fits a phone, never needed more than container queries.

**Read the surrounding code first.** Match its conventions, naming, and idioms even where you'd
choose differently on a blank page. A change that reads like the file it lives in is easier to
review and safer to modify than one that's individually better but stylistically foreign.

**Say the one thing worth saying.** If the request is ambiguous, or the simplest correct solution
differs from what was asked, or there's a genuine trade-off that shapes the design — say it in a
sentence or two, then build. Don't narrate the rest of your reasoning, and don't block on questions
you can answer by reading the code.

**When the change needs a boundary** (a new module, service or API surface), settle it before writing
code, with [references/boundaries.md](references/boundaries.md) open. Not every task does; a bug fix
doesn't.

## The rules in brief

The headlines, so that none is missed. Each is argued, with its edge cases, in the file beside it.

- **Structure** (`code-structure.md`). Abstract at the second real call site or for a real domain
  concept, not before. One exported unit per file, named after it; functions that share a subject or
  configuration are a class (React components and hooks stay functions). A one-consumer helper stays
  private in its consumer unless it changes for its own reason. A file reads top-down. Each rule is
  stated exactly once.
- **Naming** (`naming.md`). Name a thing for what makes it unique and for its guarantee rather than
  its mechanism, never for its current consumer. Use the word the code already has for a concept, and
  the operation's own verb.
- **Boundaries** (`boundaries.md`). Draw them around invariants and ownership. A vendor's words stop
  at its adapter, and the vendor's module does not know your domain.
- **Errors** (`errors-and-failures.md`). Handle them where uncertainty enters; logging is not handling.
  "Nothing to do" and "I don't recognise this" are different outcomes. Independent items fail
  independently; writes that share an invariant fail together. Every limit needs an authority outside
  the code.
- **Interfaces** (`ui-and-copy.md`). One fact, one source. Never rewrite a field under the user's
  cursor. Explicit variants over modes. Copy reads as if a person wrote it.
- **Tests** (`testing.md`). Mocks are strict, and a test counts once you have seen it fail.
- **Scope** (`changes-and-review.md`). Change what the task requires and nothing else; anything more is
  its own commit. An improvement switches every place that does the same thing, and no further. A
  review comment names a pattern, not a line.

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
    schema description, test title, error message) use the word the code already has for its
    concept and the operation's own verb, and say what it is without its definition open?
13. Would you put your name on this in a review?

Then run the comment sweep in [references/comments.md](references/comments.md) over every file you
touched — enumerate mechanically first (`scripts/find_added_comments.sh`), adjudicate second, re-run to
confirm. This one step is *not* silent: report the
`found / deleted / kept / trimmed` accounting, with a Keep clause number beside each survivor.
Reporting "nothing needed removing" on a change where the sweep printed lines is a failed sweep; so
is a sweep that deleted a fact about an outside system without doing the strike-out first.

Revise until all thirteen are yes and the accounting balances, then present the result.

**The one thing worth saying out loud:** if a real trade-off shaped the design — simplicity against
extensibility, duplication against coupling, consistency against latency — state it in a line, along
with the alternative you turned down and what made it lose. A note that records only the option you
picked cannot be re-examined later, when the constraint behind it has quietly changed. Everything
else about the review stays silent.

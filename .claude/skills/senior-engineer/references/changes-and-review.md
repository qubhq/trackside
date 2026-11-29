# Scope, commits and review

Read this when planning commits, when you spot something outside the task, when replacing an old
way with a better one, and when resolving review comments.

## Contents

- Scope discipline
- Commits
- An improvement replaces the way it improves on
- A review comment names a pattern, not a line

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
makes possible right after it. How to split, order and verify them is under *Commits* below.

**Deleting a comment you added is never out of scope**, and neither is deleting one your change
rewrote or moved. Scope discipline is about not widening a diff with unrelated behaviour; it is not
a reason to leave a comment standing, and "that would grow the diff" is the excuse to watch for in
yourself. Comments that were already on the base branch and that your change does not touch stay put
— that is Keep clause 1 in [comments.md](comments.md), not an exemption you get to extend.

## Commits

- **One logical change per commit.** A fix, cleanup or refactor made while working on something else is
  its own commit, even when that work is what exposed it; the feature's commit carries only the
  feature.
- **Split a refactor into the steps that stand on their own,** such as moving a component to its own
  file, turning a prop into a slot, or separating a view from the container that fetches for it: one
  commit each.
- **Every commit builds, typechecks and passes its tests on its own,** so any one of them can be
  reviewed, reverted or bisected alone. Order them to make that true: a fix the feature's tests rely on
  lands before the feature, and a cleanup that only the feature makes possible lands right after it.
- **Verify every commit, not just the last one.** When a file changes across several commits, check the
  intermediate states out in a scratch `git worktree` and run typecheck, lint on the touched files and
  the tests there.
- **Follow the repository's conventions for commit subjects, pull request titles and branch names.**
  Where a subject carries a ticket id you do not know, ask for it before the first commit rather than
  inventing one. Where a squash merge takes its subject from the pull request title, give the title the
  same form.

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
where the task needs it, then its adoption in the other places, so each reads and reverts alone. For
example: once skeletons of a post card and a location card had replaced the spinners on a home feed,
the same skeletons replaced them wherever those cards load (a shared post, a profile's feed, a map
popover, the next page of a feed), while the grid view kept its spinner because no tile skeleton had
been built.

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
  exported functions" outlives the PR. It belongs where conventions live — this skill or the project's agent instructions —
  so the next change starts from it instead of relearning it in review.

This does not widen scope: it is one rule applied to the change under review. Instances in code the
change does not touch are the out-of-scope case, and get the one-line mention from *Scope
discipline*.

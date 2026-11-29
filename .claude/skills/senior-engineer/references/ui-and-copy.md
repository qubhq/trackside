# Interfaces and copy

Read this when touching a component API, screen state, a form field, or any string a customer reads.

## Contents

- Component APIs, and where a condition belongs
- Every fact has one source, and facts shown together share one snapshot
- Editable fields must survive being half-edited
- User-facing copy

## Component APIs, and where a condition belongs

**Explicit variants, not modes.** The failure is specific and easy to walk into: a component grows
one more boolean or optional prop for each new caller, and each one doubles the states it can be in,
until no one can tell what a given usage actually renders. Worse is the mode that isn't even
a prop, where the component reads a permission or a context internally and silently becomes two
components. The fix is explicit variants composing shared internals, and it costs far less to apply
before the second mode exists than to unpick afterwards.

**Where a conditional belongs.** A component should not be the thing that decides
it shouldn't exist: when a condition means "render none of this", it goes above the hooks, in the
parent or in a thin wrapper. React runs every hook before it reaches your `if`, so an early return at
the bottom of a hook list has already mounted the query, the mutation observer and the subscription
to render nothing — once per row, in a table. Permissions and feature flags are the obvious cases,
but so is entity state that makes the component meaningless, absent data with no fallback, and
anything dev-only. Only a component boundary stops React from calling the hooks underneath it, which
is why a hook feeding an early return is the same bug with extra indirection.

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
next one loads is right: a full-region loader is for having nothing to show, so a refinement keeps
the old answer, marks the activity on the control that caused it without moving any content, and drops
the old data only when it answers a different question, such as another account. Keeping it also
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

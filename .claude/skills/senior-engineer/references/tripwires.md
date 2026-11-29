# Tripwires

Symptoms worth stopping for. Each is a prompt to look, not an automatic rewrite. Read this when
reviewing a diff or auditing code. Rows are grouped under the file that covers their area: many are
argued there, and the rest stand on their own.

## Structure and abstraction

Explained in [code-structure.md](code-structure.md).

| Symptom | What it usually means |
|---|---|
| Function needs "and" to describe it | It's two functions |
| Nesting past 2–3 levels | Guard clauses and early returns are missing |
| A literal with meaning | Name it |
| A constant whose value is another constant (`ONE_HOUR = minutesInHour`) | Use the name it repeats |
| A fixed calendar date that only carries a time of day | Count the minutes from a UTC midnight; see *A literal says what it means* in `code-structure.md` |
| Primitives that always travel together | They're one concept without a name |
| A method mostly reaching into another object's data | The logic belongs on that object |
| A module that changes for many unrelated reasons | Split by reason to change |
| An abstraction with one call site | Inline it until the second arrives |
| Several new files in one change, each with a single consumer | One behaviour split past the point anyone can read it; inline until a second consumer exists |
| A concern's pieces spread across `hooks/`, `utils/` and `components/` | Group by subject, not by shape; readers ask "where is X", never "what kind of thing is X" |
| The same rule as a config value here and a condition there | It will drift, and each side's tests still pass; make it one declaration both call |
| Reaching for a test or checklist to keep two places in step | A compensation for duplication; delete one of the places instead |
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
| A flag parameter that switches behavior | Usually two functions wearing a trench coat |

## Naming

Explained in [naming.md](naming.md).

| Symptom | What it usually means |
|---|---|
| A method name ending in a preposition whose object is only its parameter | Put the parameter's noun in the name |
| `the`, `a`, `its`, `this` or `several` inside an identifier | Drop it; it adds length, not meaning |
| A name whose every word is also true of its neighbours | It identifies nothing; name what is unique to it |
| *answers*, *announces*, *refuses*, *names*, *problem* or *may* in an identifier or a test name | Narration; use the operation's verb: returns, emits, throws, contains, error, can |
| A word for a concept the code already names differently (*member*, *remembered*, *travel*) | A second vocabulary; use the code's word or ask before coining one |
| A time, count or id field without the noun of what it measures (`latestExpiringAt`) | The reader has to ask what it is; name its subject and its event |
| A time named for the mechanism that produced it (`latestSessionBiddingAt`) | Name what happened to the subject: `latestSessionStartedAt` |
| Two times of one subject in two forms of the verb (`StartedAt` beside `ExpiringAt`) | Use one form: `latestSessionStartedAt` and `latestSessionExpiresAt` |
| A value reported only because a consumer uses it as a stand-in for another concept | Report the concept itself under its own name |
| A description or test title that says *these*, *it* or *they* about something not in view | Name the entity in the model's words |

## Comments

Explained in [comments.md](comments.md).

| Symptom | What it usually means |
|---|---|
| A comment explaining a name or a parameter | The name or the type is wrong |
| A comment reconciling two conventions (index base, unit, sign, zone) | The value needs a brand, not a sentence |
| A comment naming a file that reads this value | The contract needs an exported symbol, not a sentence |
| A comment saying "deleting this breaks X" | X needs a test; the comment protects nothing |
| A literal derived from another literal | Name both and write the arithmetic |
| A sentence you want to place above a line | That line is missing a name, a function, or a type |
| `so`, `rather than`, `instead of` in a comment you're drafting | You're justifying the code instead of fixing it |
| A `/** … */` above a prop or a type field | Rename the field; the doc goes either way |
| An identifier that reads as a sentence | A comment smuggled into a name |
| Deleting a comment that names an outside system | Do the strike-out first; the residue may be clause 7 |

## Boundaries and vendors

Explained in [boundaries.md](boundaries.md).

| Symptom | What it usually means |
|---|---|
| The same storage marker compared in several methods | Translate it once where values are read and once where they are written |
| An API with `thing(id)` and no `things(ids)`, behind a list screen | The endpoint is deciding the screen's request count |
| A `switch` over string literals this layer did not define | The mapping belongs at the adapter, not here |
| A contract field typed `String` that consumers branch on | It is a closed set; make it an enum |
| A domain enum fed by a third party with no `UNKNOWN` member | The first value they add becomes an unhandled case |
| Swapping a dependency would touch a screen or a locale file | Its vocabulary escaped the adapter |
| A vendor's raw code shipped "for debugging" beside the mapped one | Two protocols; someone will branch on the raw one |
| A file under the vendor's module importing a domain model, enum or service | The vendor has learned the domain; return its own closed type and let the domain map it |
| A domain service switching on a vendor's values outside its provider folder | The mapper belongs in `<domain>/<provider>/` |
| A webhook handler calling a domain service | Emit the vendor's event; the domain's listener decides whether it cares |
| A module outside the owning domain importing a vendor module | Ask the domain that owns the thing; it chooses the backend |
| Two "different" things that always change together | They're one thing |

## Errors and failures

Explained in [errors-and-failures.md](errors-and-failures.md).

| Symptom | What it usually means |
|---|---|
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
| A vendor's name in an error class | The folder may carry the vendor's name; what it throws may not |
| A server error class extending `Error` or `CustomError` outside a script | Every error extends the application's base, with the generic code and a 500 when no client can act on it |
| A vendor's status, id or response text interpolated into an error message | The message is on the wire; the detail goes on `cause` and in the adapter's log line |
| An error class in an `errors/` folder beside a contract folder | Every error is filed with the contract (a `models/` folder, say), whoever can act on it |

## Interfaces

Explained in [ui-and-copy.md](ui-and-copy.md).

| Symptom | What it usually means |
|---|---|
| A component reads one concept from two objects (the address and the answer, the input and the result) | Two sources; derive one model from them and stop exposing the raw ones |
| A hook or function takes two parameters that describe the same thing | Callers will mix them; take one and let it answer for itself |
| The same derived expression in several components (`x ?? fallback`, `day === today`) | One rule restated per caller; make it a getter on the object that owns the data |
| Data kept from an earlier request drawn with flags read from the latest input | Two snapshots on one screen; facts travel with the data they describe |
| Two overlays, toggles or modes behind one control, each with its own boolean | One state machine split in two; model the states and the transitions once |
| An effect whose guard reads a value that is not in its dependency list | Not idempotent: any re-run re-asserts it over whatever changed since |
| A condition below a stack of hooks that returns null | The denial belongs above the hooks |
| A data hook or `refetchInterval` inside a component rendered once per item | One request and one poll each; fetch once for the set |
| `Math.min`/`parseInt`/`.trim()` inside an input's `onChange` | The field cannot be cleared or half-typed |

## Tests

Explained in [testing.md](testing.md).

| Symptom | What it usually means |
|---|---|
| A fixture that returns the same answer whatever it is asked | It hides every disagreement between request and answer; make it answer the request (`ui-and-copy.md`) |
| A mock that answers whatever it is asked | The test cannot tell a call it meant from one it never considered; make unconfigured calls throw |
| A test nobody has seen fail | Break the code it covers and run it before trusting it |

## Scope and review

Explained in [changes-and-review.md](changes-and-review.md).

| Symptom | What it usually means |
|---|---|
| A second review thread saying "same as above" | You fixed the line, not the rule |
| A new component or pattern in one place while the same thing elsewhere still does it the old way | The improvement is half-landed; switch the other instances in the same change |

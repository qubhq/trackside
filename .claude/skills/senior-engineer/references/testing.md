# Tests

Read this when adding or changing tests, and before refactoring code that tests should protect.

## A test that cannot fail proves nothing

A test earns trust by failing when the code is wrong. The habits below guard against the same thing: a test that
passes for a reason other than the code being right.

**A mock fails when the code calls what the test did not set up.** A mock that answers anything lets the code under
test reach a collaborator the test never considered, get `undefined` back, and carry on to a green result. It is worst
exactly where it looks harmless: a validation that "passed", a lookup that "found nothing", a queue that "accepted" a
job. So a mock is strict: the methods a test sets up answer, and every other call throws. A catch-all, such as
`useMocker(() => ({}))` or an auto-mock left at its defaults, is the same mistake dressed as setup. Give a result the
code reads the value the scenario implies. Declare a call whose result nobody reads where the mock is built, so a
reader sees what is faked (`mockDeep<ReviewQueue>({ addJob: jest.fn() })`). Where the mocking library
allows it, make strictness the default for the whole suite: a setup file that makes every
jest-mock-extended or `@suites/unit` mock throw on a call nobody configured, and fails the test even
when the code under test caught that error.

**Watch the test fail before you rely on it.** Break the line it is meant to protect and run it. If it still passes,
it was pinning something else. This matters most before a refactor: move code only under tests you have seen fail for
the behaviour being moved, and add the missing ones first, in a commit of their own.

**A fixture answers what it is asked.** One that returns the same answer whatever it is sent hides every disagreement
between a request and its answer; see *Every fact has one source* in [ui-and-copy.md](ui-and-copy.md).

## Test layout

- **Keep a test focused, and mirror the naming patterns of the tests around it.**
- **A test's name says the outcome it proves, not the steps it takes:** "adds no second build for a
  project whose build is already waiting when the daily job runs", not "asks for the daily builds".
- **A name inside a test says what the test made the value.** Two accounts with nothing of their own
  are `firstAccount` and `secondAccount`, and one the test gave a waiting build is
  `accountWithWaitingBuild`; an id is `'first-account'`. A real place's or person's name belongs only
  to a value the test actually puts there.
- **A backend test is written as given, when, then**, each step under a marker on a line of its own:
  `// given`, `// when`, `// then`. Steps that are one statement share a marker: `// when / then` for
  an `await expect(...).rejects`, `// given / when / then` for a one-line test. A test with nothing of
  its own to set up starts at `// when`. A marker is those words and nothing else; what a step means is
  said by the test's name. These markers are the comments a test keeps (Keep clause 10 in
  [comments.md](comments.md)).
- **A test file reads like a class:** its constants and setup first, then the tests, then the helpers
  they call, as function declarations below the last test that uses them, where a class keeps its
  private methods. A helper that more than one file uses goes into a fixture or support file.
- **Do not skip a test** unless its flakiness is known and written down.

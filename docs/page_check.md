# Page check

The facts and the collapsing hang on the pages of YouTrack, so a change of YouTrack can stop them without an error. To check that they still work, run:

```bash
pnpm check:pages
```

It shows the facts on a board, and on an issue on its page, in the preview beside a list and in the pop-up over a board, of [the public YouTrack](https://youtrack.jetbrains.com), which is ahead of youtrack.cloud, and fails when an issue that YouTrack's API says is there has none of them, or when YouTrack is requested without the login of the page. It checks that every unresolved card in view has facts, and that the row of uncategorized cards shows the numbers and the parents that the API has. It opens a subtask from the list of a swimlane, and fails when YouTrack does not open the pop-up of its card. It lists the headings of an issue in the table of contents, beside the description on a wide window and in the menu of its button on a narrow one, and fails when they are not those of the description. It also collapses the swimlanes of the board, and fails when others are collapsed than the API says, or when YouTrack is asked to save one. Such a request never leaves the browser. The `Check the pages of YouTrack` workflow runs it every day. When it says that YouTrack has no issue, no swimlane or no subtask with a card to check, the board or the issue in `page_check/pages.check.ts` is empty, and needs to be replaced by another.

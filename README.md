Trackside for YouTrack is a browser extension built with [WXT](https://wxt.dev). It is not affiliated with or endorsed by JetBrains.

It is based on [Youtrack Brilliant](https://github.com/abrilliantov/youtrack-brilliant) by abrilliantov.

For the name YouTrack: Copyright © 2026 [JetBrains s.r.o.](https://www.jetbrains.com) YouTrack and the YouTrack logo are trademarks of JetBrains s.r.o.

## Getting Started

[mise](https://mise.jdx.dev) installs the tools pinned in `mise.toml` and `mise.lock`. pnpm comes from corepack at the `packageManager` version in `package.json`.

With mise installed and [activated](https://mise.jdx.dev/getting-started.html) in your shell, install the tools:

```bash
mise install
```

Without mise, `bin/mise` downloads it and the tools into `.mise`, and runs commands with them, for example `bin/mise exec -- pnpm dev`.

Then install the packages and run the development server:

```bash
pnpm install
pnpm dev
```

Load `.output/chrome-mv3-dev` as an unpacked extension in your browser. The popup and the content script update as you change them.

## Structure

- `src/entrypoints/popup` is the popup where features are turned on and off, and where the settings are entered. It shows whether they connect to YouTrack.
- `src/entrypoints/youtrack_pages.content` is the content script of the pages of YouTrack. Its `issue_facts` shows facts about issues: on the swimlanes and the cards of a board, on linked issues, and on the page of an issue. Its `uncategorized_cards` shows what the row of YouTrack's uncategorized cards leaves out: how many of them are resolved, and which are subtasks. Its `swimlane_collapsing` collapses the swimlanes of a board.
- `src/entrypoints/background` is the service worker that opens and searches issues from the address bar of the browser, after the keyword `yt`. It also shows on the toolbar icon that the settings do not connect to YouTrack, and requests issues for the content script.
- `src/utils/features` registers the features, and stores which ones are on.
- `src/utils/settings` reads and saves the settings, and tells the pages of YouTrack that they changed.
- `src/utils/page_requests` are the requests that the content script sends to the service worker.
- `src/utils/youtrack_api` requests issues, the uncategorized cards of a board and the user of the token from YouTrack. Its `YOUTRACK_CLOUD_PATTERN` says where the content script runs, which address the popup accepts, and which hosts the popup and the service worker may request.

## The permanent token

The token is a secret with every right of its user in YouTrack, so only the popup and the service worker read it. The content script runs in a process that it shares with the page, and neither reads the settings nor requests anything from YouTrack.

- The settings are in `browser.storage.local`, which Chrome keeps from content scripts once the service worker has set its access level. It does so whenever it starts. They are not in `browser.storage.sync`, which would copy the token to the Google account of the user.
- The address is stored with the token, in one change. With one of them stored before the other, the token would be sent to the wrong YouTrack.
- A draft of the settings is in `browser.storage.session`, which content scripts cannot read.
- The content script sends a `PageRequest`, which the service worker answers for a page of the YouTrack in the settings only. Chrome says which page sent it. Every parameter is checked before it becomes part of an address.
- Everything that the content script stores, such as the feature switches, is in `browser.storage.sync`.

The token is in plain text in the profile of the browser, which Chrome encrypts for no extension.

## Features

A _feature_ is something the extension does that the user can turn on or off. Its _feature switch_ says whether it is on. A feature is on until it is turned off, or off until it is turned on when it is registered with `isOffByDefault`, which is for what changes a page by itself.

Register a feature in its group in `FEATURE_GROUPS`, with an id, a name, and a description where the name does not say enough. The popup shows a switch for it. The id is also the key under which its switch is stored, so it never changes.

Many features show a _fact_ about an issue in a _place_, such as the state in a swimlane. Every place shows each fact that YouTrack does not already show there. A card shows the state as its column, the priority and the assignee as fields, and the subtasks as a count, so a card has only the facts that are left, and only where its issue is unresolved and the card is larger than S. A fact is stated once, in `FACTS`, and `factFeature("swimlane_state", "state")` is the feature of a fact in a place. The popup shows them as a matrix of fact and place, with a sample of the badge that a row of issues has for the fact. `SAMPLE_BADGES` has the samples, and the compiler rejects a fact without one. Every other feature is on the page Behavior, with its description.

- For a fact, `pnpm check` then reports the list that has no component for it, `SWIMLANE_BADGES`, `CARD_BADGES`, `LINKED_ISSUE_BADGES` or `SUBTASKS_TITLE_FACTS`. The component gets the issue, and returns `null` for an issue that it has nothing to show of. The facts are shown in the order of the group. Where every fact is off, the page is not observed and no issue is requested.
- In the content script, a component reads the switches from `FeatureSwitchesContext`. Nothing is rendered before they are read.
- Anything else asks `(await FeatureSwitchesStore.read()).isOn("id")` when it starts, or `FeatureSwitchesStore.watch` when it has to follow the switch.

The compiler rejects an id that is not registered.

The facts rely on the names that YouTrack gives by default: the fields `State`, `Priority` and `Assignee`, the link that reads `depends on`, and the title `Parent for` on the page of an issue. The filter of the uncategorized cards relies on the link `Subtask of`. Where an administrator renamed one of them, or YouTrack shows that title in another language, its fact is missing, without an error. The title has no attribute that tells it apart, and the list under it, which has one, is not on the page while the links are collapsed.

## Uncategorized cards

YouTrack puts a card into the row Uncategorized Cards when it belongs to no swimlane of the board. Where swimlanes are issues, that is a card without a parent, or one whose parent has no swimlane: it is not in the sprint, or it is of a type that has none.

- One request returns the cards and their parents, so the two numbers and the parents are always of one time. The documented API has no rows, so it is the request that the page of a board makes itself, with the filter of the board.
- YouTrack's own number of cards also counts those that the user may not read, so it can be larger. The circle beside it compares spent time with the estimation.
- The parent is on the card only in this row. In a swimlane, the title already shows it.
- The number of subtasks is a link to the board with a filter. YouTrack reads the filter of an address only when it loads a board, so the link loads it again.

## Collapsing swimlanes

YouTrack saves each swimlane that is collapsed with its arrow, and nothing says whether it saves it for the user or for everyone on the board. The extension saves nothing in YouTrack. It hides the cards of a swimlane in the browser, and keeps from YouTrack the clicks on the title of a swimlane that it collapses.

- `CollapsedSwimlanes` decides which swimlanes are collapsed: all of them, the resolved, the empty. `Swimlane` knows how YouTrack builds one.
- A swimlane is collapsed and never hidden, and only when it has an arrow to expand it with.
- A swimlane that the user expanded stays expanded until the board is left, the button is pressed, or one of the three features is switched.
- A swimlane that YouTrack collapsed is left to YouTrack. A click on it reaches YouTrack, which expands it.
- A swimlane in which YouTrack focuses a card is expanded, so that no shortcut changes a card that nobody sees.
- A board whose swimlanes are all collapsed is stored with its host and its id.

A card cannot be dropped on a swimlane that the extension collapsed, until it is expanded.

## Styles

Everything that the extension shows is built with [Ring UI](https://github.com/JetBrains/ring-ui), the components that YouTrack is built with, so that it does not look out of place.

- Use the component of Ring UI for the thing, as it looks by default, so that a thing looks the same in every place: a user is the rounded square of `Avatar`, also where a page of YouTrack draws a circle. Look at the page first for how YouTrack says such things there.
- A component says how something looks. Our CSS only says where it is: no colors, no fonts, no borders, no radius. Use `Text` for text.
- The page owns the theme. Nothing of ours sets a `--ring-*` property, so the badges are light or dark with YouTrack. The popup has the `ThemeProvider` of Ring UI.
- The color of a state or a priority belongs to the project, and YouTrack returns it.

YouTrack's own content stays where it is, and nothing of ours is before it or inside a link of it. A badge comes after what it is about, a `--ring-unit` apart, and badges are half of it apart. In a list of issues they are a column at the end of the rows. Where YouTrack has a gap of its own there, it is that one.

A row of issues shows a fact as a badge. The page of an issue says it as a sentence, in `Text` and `Link`, where YouTrack already says such things: after "Created by" and "Updated by", and after a count of links. Nothing is put where YouTrack has nothing of its kind.

A badge is a component of Ring UI in a `Badge`, which places it in its row. `TextBadge` is the one for a text. Ring UI calls its component `Tag`, but a tag in YouTrack is what a user adds to an issue, so no name of ours contains it. A badge is never positioned, because YouTrack covers linked issues with "Expand all", and adds nothing to the height of its row.

The styles are plain CSS files. A library that inserts styles at runtime, such as styled-components, would insert them into the shadow root of every issue.

- The facts of an issue are in a shadow root, where the rules of the page do not apply, so their classes need no CSS modules. They still inherit from the page, such as the font and the `--ring-*` properties.
- The button of a board is in a shadow root too, beside YouTrack's own buttons, with `toolbar_button.css`. `collapsed_swimlanes.css` and `linked_issues.css` are the only stylesheets of ours that apply to the page itself, and only while they are needed. `linked_issues.css` lets only the summary of a linked issue make room for the badges, because YouTrack also shrinks the column of the stars in a row that is too full, and the ids move with it.
- A board can have hundreds of cards, so `PageHosts` has `onlyInView`, with which only the cards in and near the view have a host, and request their issues.
- `page_hosts.css` is imported with `?inline`, and each `PageHosts` shares it as one stylesheet among its shadow roots. Without `?inline`, WXT adds the file to the page, where it does not reach the facts.
- `@ring-ui tag, avatar;` in a CSS file stands for the rules of these components. `ring_ui_rules.ts` puts them there in the build, the tests and the page check. Name every component that the facts use. The whole style sheet of Ring UI would set the light theme on every shadow root, and is 189 kB instead of 7 kB.
- `@jetbrains/ring-ui-built` is compiled, so it needs no webpack. Its rules are in a cascade layer, in `page_hosts.css`, `toolbar_button.css` and `popup.css`, where a rule of ours wins over them in any order.
- In the popup, a component imports the CSS file beside it. Once its classes collide with another component's, rename the file to `.module.css`.

## React Compiler

The [React Compiler](https://react.dev/learn/react-compiler) memoizes the components and the hooks, so they need no `useMemo` and no `useCallback`. `react_compiler.ts` adds it to the build, the development server and the tests. Vitest does not read the Vite plugins of `wxt.config.ts`, so `vitest.config.ts` adds it too.

- `HostedIssue` still needs `memo`. The compiler caches the list of hosted issues as a whole, so without `memo` one new row renders `HostedIssue` for every row.
- The compiler skips code that it does not support, without an error. `pnpm check` reports such code.

## Icon

The icon is an arrow and a T. The T is an arrow itself, which takes the first one and rises with it. It uses nothing of the YouTrack logo, because the [brand guidelines of JetBrains](https://www.jetbrains.com/company/brand/) do not allow altering or imitating it.

The drawing is `src/assets/icon.svg`, and `icon_dark.svg` and `icon_light.svg` are the same in black and in white. The gap between the two is wide enough to stay open at 16 pixels. Each build makes the PNG files from `icon.svg` with [Auto Icons](https://wxt.dev/auto-icons). In development they are gray.

The store asks for [a margin of 16 pixels](https://developer.chrome.com/docs/webstore/images) around a square icon. This one is mostly empty, so it has none.

## Checks

The tests are in `tests` and run in the Google Chrome that is installed on your machine.

```bash
pnpm test
pnpm check
```

`pnpm check` checks the formatting, the lint rules and the types. To fix the formatting and what the lint rules can fix, run:

```bash
pnpm fix
```

## Page check

The facts and the collapsing hang on the pages of YouTrack, so a change of YouTrack can stop them without an error. To check that they still work, run:

```bash
pnpm check:pages
```

It shows the facts on a board and on an issue of [the public YouTrack](https://youtrack.jetbrains.com), which is ahead of youtrack.cloud, and fails when an issue that YouTrack's API says is there has none of them. It checks that every unresolved card in view has facts, and that the row of uncategorized cards shows the numbers and the parents that the API has. It also collapses the swimlanes of the board, and fails when others are collapsed than the API says, or when YouTrack is asked to save one. Such a request never leaves the browser. The `Check the pages of YouTrack` workflow runs it every day. When it says that YouTrack has no issue or no swimlane to check, the board or the issue in `page_check/pages.check.ts` is empty, and needs to be replaced by another.

## Making production build

Run the following:

```bash
pnpm build
```

This creates a production bundle in `.output/chrome-mv3`. To create the zip that is published to the store, run:

```bash
pnpm package
```

## Submit to the Chrome Web Store

Upload the first version to the store by hand. After that, the `Submit to Web Store` workflow submits new versions through [`wxt submit`](https://wxt.dev/guide/essentials/publishing.html), once these secrets are set in the repository:

- `CHROME_EXTENSION_ID`
- `CHROME_PUBLISHER_ID`
- `CHROME_SERVICE_ACCOUNT_CLIENT_EMAIL`
- `CHROME_SERVICE_ACCOUNT_PRIVATE_KEY`

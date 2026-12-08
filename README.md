<div align="center">

<img src="src/assets/icon.svg" width="96" alt="">

# Trackside for YouTrack

**Stop clicking into issue after issue. See time in state, blockers,<br>subtasks and assignee on every YouTrack swimlane.**

<a href="https://chromewebstore.google.com/detail/lnmkbcgcepljidhoakkiccpdkfhdcgba"><picture><source media="(prefers-color-scheme: dark)" srcset="https://developer.chrome.com/static/docs/webstore/branding/image/HRs9MPufa1J1h5glNhut.png"><img src="https://developer.chrome.com/static/docs/webstore/branding/image/YT2Grfi9vEBa2wAPzhWa.png" height="58" alt="Available in the Chrome Web Store"></picture></a>&nbsp;&nbsp;&nbsp;&nbsp;<a href="https://www.jetbrains.com/youtrack/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/works_with_youtrack_cloud_dark.png"><img src="docs/images/works_with_youtrack_cloud_light.png" height="58" alt="Works with YouTrack Cloud"></picture></a>

[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/lnmkbcgcepljidhoakkiccpdkfhdcgba?logo=googlechrome&logoColor=white&label=Chrome%20Web%20Store&style=for-the-badge)](https://chromewebstore.google.com/detail/lnmkbcgcepljidhoakkiccpdkfhdcgba) ![Firefox: coming soon](https://img.shields.io/badge/Firefox-coming_soon-ff7139?logo=firefoxbrowser&logoColor=white&style=for-the-badge) [![Last updated](https://img.shields.io/chrome-web-store/last-updated/lnmkbcgcepljidhoakkiccpdkfhdcgba?label=updated&style=for-the-badge)](https://chromewebstore.google.com/detail/lnmkbcgcepljidhoakkiccpdkfhdcgba)<br>
[![Last commit](https://img.shields.io/github/last-commit/qubhq/trackside?style=for-the-badge)](https://github.com/qubhq/trackside/commits/main) [![Conventional Commits](https://img.shields.io/badge/Conventional_Commits-1.0.0-fe5196?logo=conventionalcommits&logoColor=white&style=for-the-badge)](https://www.conventionalcommits.org)<br>
[![WXT](https://img.shields.io/badge/WXT-67d55e?logo=wxt&logoColor=white&style=for-the-badge)](https://wxt.dev) [![React](https://img.shields.io/badge/React-20232a?logo=react&logoColor=61dafb&style=for-the-badge)](https://react.dev) [![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white&style=for-the-badge)](https://www.typescriptlang.org) [![Ring UI](https://img.shields.io/badge/Ring_UI-444b55?logo=jetbrains&logoColor=white&style=for-the-badge)](https://github.com/JetBrains/ring-ui)

[Features](#features) • [Install](#install) • [Set up](#set-up) • [Privacy](#privacy) • [Contributing](#contributing)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/board_dark.png">
  <img src="docs/images/board_light.png" alt="A board with two swimlanes. The title of each swimlane has badges with its priority, state, time in state, whether it is blocked, its subtask progress and its assignee. The cards have badges with their time in state and whether they are blocked.">
</picture>

</div>

A YouTrack board shows each swimlane as a title and an id. To see who has an issue and what holds it up, you open it. Then the next one, and the next.

Trackside puts the answers right on the board, beside each title. It is a Chrome extension built with [Ring UI](https://github.com/JetBrains/ring-ui), the components YouTrack itself is made of, so it looks like it was always there, in light and in dark.

## Features

|                  | What it says                                       | Board swimlanes | Board cards | Linked issues | Issue page |
| ---------------- | -------------------------------------------------- | :-------------: | :---------: | :-----------: | :--------: |
| Priority         | The priority, in the color of your project         |        ✓        |             |               |            |
| State            | The state, in the color of your project            |        ✓        |             |       ✓       |            |
| Time in state    | How long an unresolved issue has been in its state |        ✓        |      ✓      |       ✓       |     ✓      |
| Blocked          | That it depends on an issue that is not resolved   |        ✓        |      ✓      |       ✓       |     ✓      |
| Subtask progress | How many of its subtasks are resolved              |        ✓        |             |       ✓       |     ✓      |
| Assignee         | Who has it                                         |        ✓        |             |       ✓       |            |

The gaps are where YouTrack says it already. Cards have theirs while their issue is unresolved, and at every size but S.

The subtask progress looks like the one that YouTrack shows on a card. A click on it lists the subtasks, and opens the one you choose.

### Linked issues and the page of an issue

Linked issues get the same badges, and so do the inward mentions that YouTrack lists with them. The page of an issue says it in words, where YouTrack says who created and updated it, and so do the pop-up over a board and the preview beside a list.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/issue_dark.png">
  <img src="docs/images/issue_light.png" alt="The page of an issue. It says that the issue is open for 21 days and blocked by SHOP-12, and that 1 of its 4 subtasks is resolved. Each linked issue has badges at the end of its row.">
</picture>

### Table of contents

Where the description of an issue has headings, they are listed on its left, as YouTrack lists those of an article, and the one you are reading is marked. A click scrolls to it. The issue moves over to make room for them where the window is wide enough, and where it is not, a button beside the summary lists them.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/table_of_contents_dark.png">
  <img src="docs/images/table_of_contents_light.png" alt="The page of an issue, with the headings of its description listed on its left: Order history on the phone, Problem, Goal and Out of scope. The first is marked as the one being read.">
</picture>

### Collapsing swimlanes

A button on the toolbar of a board collapses all swimlanes and expands them again, so that a long board fits on one screen. Resolved and empty swimlanes collapse by themselves, once you turn that on. Nothing of it is saved in YouTrack, so the board stays as it is for everyone else.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/collapsed_swimlanes_dark.png">
  <img src="docs/images/collapsed_swimlanes_light.png" alt="The same board with every swimlane collapsed to its title and its badges.">
</picture>

### Uncategorized cards

The row of the uncategorized cards says how many of them are resolved, and how many are subtasks whose parent has no swimlane. A click on that number filters the board for them, and each of these cards names its parent.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/uncategorized_cards_dark.png">
  <img src="docs/images/uncategorized_cards_light.png" alt="The row of uncategorized cards, with 2 of 5 resolved and 2 subtasks. The cards of the subtasks name their parent.">
</picture>

### Address bar search

Type `yt` and a space in the address bar, then the id of an issue to open it, or words to search for.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/address_bar_search_dark.png">
  <img src="docs/images/address_bar_search_light.png" alt="The address bar of Chrome with Trackside for YouTrack and the word card. It offers to open or search YouTrack for card, and suggests four issues about cards, from two YouTracks.">
</picture>

### Every feature has a switch

The popup turns every feature on and off, place by place. The icon of the extension shows when the facts of a page or your token do not work, and the popup says why.

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/popup_dark.png">
  <img src="docs/images/popup_light.png" width="512" alt="The popup, with a switch for each thing that is shown and each place where it is shown.">
</picture>

</div>

## Install

[Install Trackside from the Chrome Web Store](https://chromewebstore.google.com/detail/lnmkbcgcepljidhoakkiccpdkfhdcgba). It works on the pages of YouTrack Cloud as soon as it is installed.

The store can be a version behind while it reviews a new one. To use the newest version before then, build it:

```bash
git clone https://github.com/qubhq/trackside.git
cd trackside
bin/mise exec -- pnpm install
bin/mise exec -- pnpm build
```

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Choose **Load unpacked**, and the folder `.output/chrome-mv3`.

`bin/mise` downloads the versions of Node.js and pnpm that the build needs, and leaves the ones you have alone.

## Set up

There is nothing to set up. Open a YouTrack where you are logged in, and Trackside shows what you may see there.

To search from the address bar, add your YouTrack:

1. Open your YouTrack, click the icon of Trackside, choose **Settings** and then **Add YouTrack**. The popup already has the address.
2. Follow the link to **Account Security**, and create a permanent token with the scope **YouTrack**. Without a token, the address bar opens issues but suggests none.
3. Enter the token and choose **Save**. The popup says **Connected** with your name.

Add as many YouTracks as you use. The address bar opens issues in the first one, which **Make default** changes, and suggests them from every one with a token. A token also stands in on the pages of its YouTrack when YouTrack does not take your login there.

Trackside needs a YouTrack Cloud whose address ends in `.youtrack.cloud`. YouTrack Server is not supported.

It finds what it shows by the names that YouTrack gives by default: the fields `State`, `Priority` and `Assignee`, and the links `depends on` and `Subtask of`. Where an administrator renamed one of them, what relies on it is missing.

## Privacy

Nothing is sent to us. There is no server of ours, no analytics and no tracking. Trackside requests issues from your YouTrack only, with your login or your token, which stay between your browser and your YouTrack, and it changes nothing there.

[The privacy policy](PRIVACY.md) says what Trackside handles, where it keeps it, and what each permission is for.

## Contributing

Report a problem or ask for a feature in [the issues](https://github.com/qubhq/trackside/issues/new/choose). Pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) says how to set up the project and check a change, and [docs](docs/README.md) how it works and why.

## Credits

Trackside is based on [Youtrack Brilliant](https://github.com/abrilliantov/youtrack-brilliant) by abrilliantov. It is built with [WXT](https://wxt.dev), [React](https://react.dev) and [Ring UI](https://github.com/JetBrains/ring-ui).

Trackside is not affiliated with or endorsed by JetBrains. For the name and the logo of YouTrack: Copyright © 2026 [JetBrains s.r.o.](https://www.jetbrains.com) YouTrack and the YouTrack logo are trademarks of JetBrains s.r.o.

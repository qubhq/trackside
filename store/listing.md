# The listing in the Chrome Web Store

What to enter in the developer dashboard, tab by tab, for [the listing](https://chromewebstore.google.com/detail/lnmkbcgcepljidhoakkiccpdkfhdcgba). The name and the summary come from the manifest: `name` in `wxt.config.ts`, and `description` in `package.json`, at most 132 characters.

## Store listing

**Description.** The store shows it as plain text.

```text
Trackside puts the answers right on your YouTrack board. Glance at a swimlane and you know who's on it and what's holding it up. Your stand-up takes one look instead of a dozen clicks, and the stuck issue shows up before anyone has to ask.

For YouTrack Cloud, at any address that ends in .youtrack.cloud.

It looks like it was always there. Trackside is built with Ring UI, the components YouTrack itself is made of, so it fits right in, light or dark.

ON YOUR BOARD
• Priority and state, in your project's colors
• How long an issue has sat in its state, like 6d
• Blocked, when it depends on an issue that isn't done yet
• Subtask progress, like 3/7. Click it to list the subtasks and open one.
• Who it's assigned to

Cards, linked issues and the issue page show them too, wherever YouTrack doesn't already.

FEWER CLICKS EVERYWHERE
• Collapse every swimlane with one button. Next time, it's still collapsed. Resolved and empty swimlanes can collapse themselves, too.
• Uncategorized subtasks show their parent, and the row says how many cards are done.
• Long issues get a table of contents. Click a heading to jump to it.
• Type yt and a space in the address bar, then SHOP-12 to jump straight to it, or a few words to search. It works across every YouTrack you add.
• Turn any badge on or off, wherever it shows.

NO SETUP NEEDED*
Install it, open your board, and the answers are there.
* Address bar search is set up in the popup: add your YouTrack to open issues, and a permanent token to get suggestions as you type.

PRIVATE AND READ-ONLY
Nothing is sent to us: no server of ours, no analytics, no tracking. Trackside only shows what you can already see in YouTrack, and never changes a thing there.

Trackside isn't affiliated with or endorsed by JetBrains. YouTrack and the YouTrack logo are trademarks of JetBrains s.r.o.
```

**Graphic assets.** The store icon is [store_icon.png](store_icon.png): the icon drawn at 96 pixels in 128, with the transparent margin of 16 pixels that the store asks for. The icons of the extension have no margin, so that they are as large as they can be in the toolbar. Upload the screenshots in this order:

1. [Board](screenshot_1_board.png): a swimlane with its cards, and the uncategorized cards with their parent, where the facts of Trackside are the only color
2. [Issue page](screenshot_2_issue_page.png): what blocks an issue, and its linked issues with their facts
3. [Collapsing swimlanes](screenshot_3_collapsing_swimlanes.png): a long board with every swimlane collapsed by one button
4. [Address bar search](screenshot_4_address_bar_search.png): the suggestions from two YouTracks, drawn after what Chrome shows, because no script can type into the address bar
5. [Always there](screenshot_5_always_there.png): a swimlane with the popup open over it, cut into light and dark, beside what Trackside promises and that there is more

What each one says, and why, is in [screenshots.md](screenshots.md). Their text is set in Inter, and what is typed in JetBrains Mono, both under the SIL Open Font License, from the packages `@fontsource-variable/inter` and `@fontsource/jetbrains-mono`. The extension itself keeps the system font, as YouTrack does. The small promo tile is [small_promo_tile.png](small_promo_tile.png), and the marquee promo tile [marquee_promo_tile.png](marquee_promo_tile.png). What they say, and why, is in [promo_tiles.md](promo_tiles.md).

| Field          | Value                                                   |
| -------------- | ------------------------------------------------------- |
| Category       | Workflow & Planning                                     |
| Language       | English                                                 |
| Official URL   | qubhq.com, once it is verified in Google Search Console |
| Homepage URL   | https://github.com/qubhq/trackside                      |
| Support URL    | https://github.com/qubhq/trackside/issues               |
| Mature content | No                                                      |

## Privacy

**Single purpose.**

```text
Trackside shows facts about YouTrack issues on the pages of YouTrack Cloud: their priority, state, time in state, blockers, subtask progress and assignee. It also helps to read a board, by collapsing its swimlanes, to read a long issue, by listing the headings of its description, and to open an issue from the address bar.
```

**Why `storage` is needed.**

```text
To keep the addresses of the user's YouTracks and the permanent tokens that the user enters in the popup, which features are on, which boards are collapsed, and which open page of YouTrack could not request its facts. The addresses and the tokens are in local storage, which content scripts cannot read.
```

**Why `https://*.youtrack.cloud/*` is needed.**

```text
Every YouTrack Cloud has its own address under youtrack.cloud. The content script shows the facts on its pages, and requests them from the REST API of the same YouTrack with the login of the page. The service worker sends each permanent token of the user only to the address that the user entered with it.
```

**Remote code.** No, I am not using remote code.

**Data usage.** Tick these, because Trackside handles them on the user's computer and with the user's YouTrack:

- Personally identifiable information: the names of the user and of assignees, from YouTrack
- Authentication information: the permanent token, and the login that YouTrack keeps in its pages
- Website content: the issues on the pages of YouTrack

Tick all three certifications. **Privacy policy:** https://github.com/qubhq/trackside/blob/main/PRIVACY.md

## Test instructions

The reviewers get everything ready: **Username** `reviewer` and **Password** its password from the YouTrack of the review, which [the release](../docs/release.md#the-youtrack-of-the-review) describes, and a permanent token of `reviewer` in the last line. The token is entered only in the dashboard, never here.

```text
1. Open https://trackside-review.youtrack.cloud/agiles/218-1 and log in with the account above.
2. Swimlanes and cards show facts.
3. Open SHOP-2: linked issues show facts, and its headings are listed on the left, or on a narrow window behind a button by the summary.
4. Trackside icon > Settings > Add YouTrack: paste the token below and Save.
5. Type yt, a space and SHOP-2 in the address bar: it suggests the issue.
Token: <the permanent token of reviewer>
```

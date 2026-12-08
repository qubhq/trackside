# The listing in the Chrome Web Store

What to enter in the developer dashboard, tab by tab. The name and the summary come from the manifest: `name` in `wxt.config.ts`, and `description` in `package.json`, at most 132 characters.

## Store listing

**Description.** The store shows it as plain text.

```text
Stop opening issue after issue to find out how your board is doing.

Trackside writes the answers right on your YouTrack board: who has each issue, how far along it is, how long it has sat in its state, and whether something is blocking it. Your stand-up takes one look instead of a dozen clicks, and the issue that is stuck stands out before anyone has to ask.

It looks like it was always part of YouTrack, because it is built with Ring UI, the components that YouTrack itself is made of, in light and in dark. Install it, open your board, and it starts talking.

WHAT YOU SEE ON EVERY SWIMLANE
• Priority and state, in the colors of your project
• Time in state: how long an unresolved issue has been in its state
• Blocked: that it depends on an issue that is not resolved
• Subtask progress, as YouTrack shows it on a card. A click lists the subtasks, and opens the one you choose.
• Assignee: who has it

Cards, linked issues and the page of an issue show them too, wherever YouTrack does not say them already.

MORE THAT SAVES YOU CLICKS
• Collapse every swimlane with one button, so that a long board fits on one screen. Resolved and empty swimlanes can collapse by themselves. Nothing of it is saved in YouTrack, so the board stays as it is for everyone else.
• The row of uncategorized cards says how many of them are resolved, and which are subtasks whose parent has no swimlane.
• A long issue gets a table of contents, as an article in YouTrack has: the headings of its description beside it, with the one you are reading marked. A click scrolls to it.
• Type yt and a space in the address bar, then the id of an issue to open it, or words to search for. Add as many YouTracks as you use, and it suggests issues from each one as you type.
• When a page of YouTrack cannot show its facts, the icon of Trackside says so, and the popup says why.
• Turn every feature on and off, place by place.

NOTHING TO SET UP
Trackside uses your login in YouTrack, so it shows what you may see there, and nothing more. Only the address bar asks for your YouTrack, which you add in the popup, and for a permanent token with the scope YouTrack, to suggest issues as you type. Trackside works with YouTrack Cloud, whose address ends in .youtrack.cloud.

PRIVATE BY DESIGN
Nothing is sent to us. There is no server of ours, no analytics and no tracking. Trackside requests issues from your YouTrack only, and changes nothing there.

Trackside is not affiliated with or endorsed by JetBrains. YouTrack and the YouTrack logo are trademarks of JetBrains s.r.o.
```

**Graphic assets.** The store icon is [store_icon.png](store_icon.png): the icon drawn at 96 pixels in 128, with the transparent margin of 16 pixels that the store asks for. The icons of the extension have no margin, so that they are as large as they can be in the toolbar. Upload the screenshots in this order:

1. [Before and after](screenshot_1_before_and_after.png)
2. [Linked issues](screenshot_2_linked_issues.png), with the subtasks of one
3. [Collapsing swimlanes](screenshot_3_collapsing_swimlanes.png)
4. [Address bar search](screenshot_4_address_bar_search.png), drawn after what Chrome shows, because no script can type into the address bar
5. [Uncategorized cards](screenshot_5_uncategorized_cards.png)

Their text is set in Inter, and what is typed in JetBrains Mono, both under the SIL Open Font License, from the packages `@fontsource-variable/inter` and `@fontsource/jetbrains-mono`. The extension itself keeps the system font, as YouTrack does. The small promo tile is [small_promo_tile.png](small_promo_tile.png), and the marquee promo tile [marquee_promo_tile.png](marquee_promo_tile.png).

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

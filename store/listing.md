# The listing in the Chrome Web Store

What to enter in the developer dashboard, tab by tab. The name and the summary come from the manifest: `name` in `wxt.config.ts`, and `description` in `package.json`, at most 132 characters.

## Store listing

**Description.** The store shows it as plain text.

```text
A swimlane on a YouTrack board is a title and an id. Who has it, how far it is and what holds it up is on the page of its issue, so you open one issue after another to find out. Trackside writes it on the page you are already looking at.

On every swimlane of a board:
• Priority and state, in the colors of your project
• Time in state: how long an unresolved issue has been in its state
• Blocked: that it depends on an issue that is not resolved
• Subtask progress, as YouTrack shows it on a card. A click lists the subtasks, and opens the one you choose.
• Assignee: who has it

Cards, linked issues and the page of an issue show them too, where YouTrack does not say them already.

And more:
• Collapse all swimlanes with one button, so that a long board fits on one screen. Resolved and empty swimlanes can collapse by themselves. Nothing of it is saved in YouTrack.
• The row of uncategorized cards says how many of them are resolved, and which are subtasks whose parent has no swimlane.
• Type yt and a space in the address bar, then the id of an issue to open it, or words to search for.
• Turn every feature on and off, place by place.

It is built with Ring UI, the components that YouTrack itself is built with, so it looks like it was always there, in light and in dark.

Set up: open your YouTrack, click the icon of Trackside, and enter a permanent token with the scope YouTrack. Trackside needs a YouTrack Cloud whose address ends in .youtrack.cloud.

Privacy: nothing is sent to us. Trackside requests issues from your YouTrack only, and changes nothing there.

Trackside is not affiliated with or endorsed by JetBrains. YouTrack and the YouTrack logo are trademarks of JetBrains s.r.o.
```

**Graphic assets.** The store icon is [store_icon.png](store_icon.png): the icon drawn at 96 pixels in 128, with the transparent margin of 16 pixels that the store asks for. The icons of the extension have no margin, so that they are as large as they can be in the toolbar. Upload the screenshots in this order:

1. [Board swimlanes](screenshot_1_board_swimlanes.png)
2. [Linked issues](screenshot_2_linked_issues.png)
3. [Subtask progress](screenshot_3_subtask_progress.png)
4. [Collapsing swimlanes](screenshot_4_collapsing_swimlanes.png)
5. [Uncategorized cards](screenshot_5_uncategorized_cards.png)

The small promo tile is [small_promo_tile.png](small_promo_tile.png), and the marquee promo tile [marquee_promo_tile.png](marquee_promo_tile.png).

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
Trackside shows facts about YouTrack issues on the pages of YouTrack Cloud: their priority, state, time in state, blockers, subtask progress and assignee. It also helps to read a board, by collapsing its swimlanes, and to open an issue from the address bar.
```

**Why `storage` is needed.**

```text
To keep the address of the user's YouTrack and the permanent token that the user enters in the popup, which features are on, and which boards are collapsed. The address and the token are in local storage, which content scripts cannot read.
```

**Why `https://*.youtrack.cloud/*` is needed.**

```text
Every YouTrack Cloud has its own address under youtrack.cloud. The content script shows the facts on its pages, and the service worker requests the issues from its REST API with the user's token. Requests go only to the address that the user entered.
```

**Remote code.** No, I am not using remote code.

**Data usage.** Tick these, because Trackside handles them on the user's computer and with the user's YouTrack:

- Personally identifiable information: the names of the user and of assignees, from YouTrack
- Authentication information: the permanent token
- Website content: the issues on the pages of YouTrack

Tick all three certifications. **Privacy policy:** https://github.com/qubhq/trackside/blob/main/PRIVACY.md

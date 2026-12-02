# Features

A _feature_ is something the extension does that the user can turn on or off. Its _feature switch_ says whether it is on. A feature is on until it is turned off, or off until it is turned on when it is registered with `isOffByDefault`, which is for what changes a page by itself.

Register a feature in its group in `FEATURE_GROUPS`, with an id, a name, and a description where the name does not say enough. The popup shows a switch for it. The id is also the key under which its switch is stored, so it never changes.

The README lists every feature for the people who use them, in the words of the popup. Add a new one there too.

Many features show a _fact_ about an issue in a _place_, such as the state in a swimlane. Every place shows each fact that YouTrack does not already show there. A card shows the state as its column, the priority and the assignee as fields, and the subtasks as a count, so a card has only the facts that are left, and only where its issue is unresolved and the card is larger than S. A fact is stated once, in `FACTS`, and `factFeature("swimlane_state", "state")` is the feature of a fact in a place. The popup shows them as a matrix of fact and place, with a sample of the badge that a row of issues has for the fact. `SAMPLE_BADGES` has the samples, and the compiler rejects a fact without one. Every other feature is on the page Behavior, with its description.

- For a fact, `pnpm check` then reports the list that has no component for it, `SWIMLANE_BADGES`, `CARD_BADGES`, `LINKED_ISSUE_BADGES` or `SUBTASKS_TITLE_FACTS`. The component gets the issue, and returns `null` for an issue that it has nothing to show of. The facts are shown in the order of the group. Where every fact is off, the page is not observed and no issue is requested.
- In the content script, a component reads the switches from `FeatureSwitchesContext`. Nothing is rendered before they are read.
- Anything else asks `(await FeatureSwitchesStore.read()).isOn("id")` when it starts, or `FeatureSwitchesStore.watch` when it has to follow the switch.

The compiler rejects an id that is not registered.

In a row, the subtask progress is what YouTrack shows on a card: its icon, and how many of the subtasks are resolved. A click lists them as YouTrack's list does, with a filter, each by its id and summary shortened to 32 characters, and the resolved ones crossed out. They are requested only then. A subtask whose card is on the board opens in YouTrack's pop-up, as a double click on the card does. Any other opens on its page, because a board opens the pop-up from its address only for an issue that is on it.

YouTrack shows an issue in a _view_: on its page, in the preview beside a list, and in the pop-up over a board. The place "Issue page" is all three. `IssueView` says whose view an element is in. The preview and the pop-up have the id of their issue in the line that says who created it. Only the page has it nowhere but in the address, so the address comes second: another view can be over the page.

The place "Linked issues" is every row under the links of an issue. YouTrack also lists there, under "Inward mentions", the issues that mention it and are not linked to it, and they have the same badges.

The facts rely on the names that YouTrack gives by default: the fields `State`, `Priority` and `Assignee`, the link that reads `depends on`, and the title `Parent for` on the page of an issue. The filter of the uncategorized cards relies on the link `Subtask of`. Where an administrator renamed one of them, or YouTrack shows that title in another language, its fact is missing, without an error. The title has no attribute that tells it apart, and the list under it, which has one, is not on the page while the links are collapsed.

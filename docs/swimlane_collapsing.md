# Collapsing swimlanes

YouTrack saves each swimlane that is collapsed with its arrow, and nothing says whether it saves it for the user or for everyone on the board. The extension saves nothing in YouTrack. It hides the cards of a swimlane in the browser, and keeps from YouTrack the clicks on the title of a swimlane that it collapses.

- `CollapsedSwimlanes` decides which swimlanes are collapsed: all of them, the resolved, the empty. `Swimlane` knows how YouTrack builds one.
- A swimlane is collapsed and never hidden, and only when it has an arrow to expand it with.
- A swimlane that the user expanded stays expanded until the board is left, the button is pressed, or one of the three features is switched.
- A swimlane that YouTrack collapsed is left to YouTrack. A click on it reaches YouTrack, which expands it.
- A click on a link, a button or a popup in a title is not a click on the title, also in a shadow root of ours, such as the list of subtasks.
- A swimlane in which YouTrack focuses a card is expanded, so that no shortcut changes a card that nobody sees.
- A board whose swimlanes are all collapsed is stored with its host and its id.

A card cannot be dropped on a swimlane that the extension collapsed, until it is expanded.

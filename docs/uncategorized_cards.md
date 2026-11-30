# Uncategorized cards

YouTrack puts a card into the row Uncategorized Cards when it belongs to no swimlane of the board. Where swimlanes are issues, that is a card without a parent, or one whose parent has no swimlane: it is not in the sprint, or it is of a type that has none.

- One request returns the cards and their parents, so the two numbers and the parents are always of one time. The documented API has no rows, so it is the request that the page of a board makes itself, with the filter of the board.
- YouTrack's own number of cards also counts those that the user may not read, so it can be larger. The circle beside it compares spent time with the estimation.
- The parent is on the card only in this row. In a swimlane, the title already shows it.
- The number of subtasks is a link to the board with a filter. YouTrack reads the filter of an address only when it loads a board, so the link loads it again.

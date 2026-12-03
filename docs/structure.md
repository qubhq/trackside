# Structure

- `src/entrypoints/popup` is the popup where features are turned on and off, and where YouTracks are saved, each with an optional token. It shows whether each token connects, explains what failed on the open page or with a token, and below the settings shows its version, who made it, and a link that reports a problem with the version filled in.
- `src/entrypoints/youtrack_pages.content` is the content script of the pages of YouTrack. Its `issue_facts` shows facts about issues: on the swimlanes and the cards of a board, on linked issues, and on the page of an issue. Its `uncategorized_cards` shows what the row of YouTrack's uncategorized cards leaves out: how many of them are resolved, and which are subtasks. Its `swimlane_collapsing` collapses the swimlanes of a board.
- `src/entrypoints/background` is the service worker that opens and searches issues from the address bar of the browser, after the keyword `yt`. It also shows on the toolbar icon that a saved YouTrack does not take its token, and answers the requests of the content script with the token where the login of the page does not work.
- `src/utils/features` registers the features, and stores which ones are on.
- `src/utils/settings` reads and saves the saved YouTracks, of which the first is the default of the address bar, and tells the pages of YouTrack that they changed.
- `src/utils/page_requests` are what the content script asks YouTrack: with the login of the page, or else through the service worker with the token.
- `src/utils/page_failures` are the failures of pages, which the content script reports, the service worker keeps and shows on the icon, and the popup explains.
- `src/utils/youtrack_api` requests issues, the uncategorized cards of a board and the user of the token from YouTrack. Its `YOUTRACK_CLOUD_PATTERN` says where the content script runs, which address the popup accepts, and which hosts the popup and the service worker may request.
- `store` is the listing of the extension in the Chrome Web Store: what to enter in the developer dashboard, its pictures, and the script that fills the YouTrack of the review.

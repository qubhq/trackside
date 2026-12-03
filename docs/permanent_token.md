# The permanent token

A page of YouTrack is requested with its own login, and with the permanent token only where that login does not work. The token is a secret with every right of its user in YouTrack, so only the popup and the service worker read it. The content script runs in a process that it shares with the page, and never reads the settings.

## The login of the page

YouTrack keeps its login in the local storage of the page: `__youtrack__` names its service, and Ring UI keeps the access token of that service under `<service id>-token`, with the time when it expires, an hour after YouTrack got it. A guest has one too. The content script reads it for every `PageRequest`, and requests the YouTrack of the page with it. So a page shows the facts that its user may read, on every YouTrack, with no settings. It is never stored, and never sent to the service worker.

YouTrack gets a new one only when it requests something itself and the old one is about to expire, so a page that was left alone can hold one that has expired.

- Where YouTrack rejects the login, where it has expired, or where it cannot be read, the content script sends the `PageRequest` to the service worker, which answers it with the permanent token. Chrome says which page sent it, and the service worker answers a page only with the token saved for its own YouTrack. Every parameter is checked before it becomes part of an address, on both sides.
- Without a token for that YouTrack, the request fails, and the facts that the page showed stay until the next one.
- [The page check](page_check.md) fails when YouTrack is requested without the login of the page.

## A page that fails

A request that fails for good is a _page failure_, of one of three kinds: YouTrack rejected the login and there is no token, YouTrack rejected the login and the token, or YouTrack answered with an error or with what cannot be read. The content script tells the service worker when the failure of its page changes, which keeps it in `browser.storage.session` for the tab and shows `!` on the icon of that tab. The popup explains the failure of the tab that it is opened in.

- A rejected login or token is a failure of the page until any request succeeds. Any other failure lasts until the same kind of request succeeds, so that a kind that keeps failing does not come and go.
- A login that expired without a token is no failure, as YouTrack renews it. Neither is an issue that YouTrack does not find or does not let the user read (404 and 403), nor a YouTrack that cannot be reached.
- Chrome clears the badge of a tab when it loads another page, and the content script reports no failure when it starts. The popup explains only a failure of the YouTrack that its tab shows.
- The badge of a tab hides the badge of every tab, which says that the token is rejected. A tab gets no title of its own, since Chrome cannot give it the title of every tab back.

## The token

- The settings are in `browser.storage.local`, which Chrome keeps from content scripts once the service worker has set its access level. It does so whenever it starts. They are not in `browser.storage.sync`, which would copy the token to the Google account of the user.
- Every saved YouTrack is one address with its token, and the list is stored under one key, in one change. With an address stored before its token, the token would be sent to the wrong YouTrack. Earlier versions stored one address and one token, and the service worker moves them into the list when it starts.
- What is typed in the popup and not saved yet is in `browser.storage.session`, which content scripts cannot read. The token form starts from the saved token, so that saving it unchanged keeps it.
- Everything that the content script stores, such as the feature switches, is in `browser.storage.sync`.

The token is in plain text in the profile of the browser, which Chrome encrypts for no extension.

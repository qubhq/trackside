# The permanent token

A page of YouTrack is requested with its own login, and with the permanent token only where that login does not work. The token is a secret with every right of its user in YouTrack, so only the popup and the service worker read it. The content script runs in a process that it shares with the page, and never reads the settings.

## The login of the page

YouTrack keeps its login in the local storage of the page: `__youtrack__` names its service, and Ring UI keeps the access token of that service under `<service id>-token`, with the time when it expires, an hour after YouTrack got it. A guest has one too. The content script reads it for every `PageRequest`, and requests the YouTrack of the page with it. So a page shows the facts that its user may read, on every YouTrack, with no settings. It is never stored, and never sent to the service worker.

YouTrack gets a new one only when it requests something itself and the old one is about to expire, so a page that was left alone can hold one that has expired.

- Where YouTrack rejects the login, where it has expired, or where it cannot be read, the content script sends the `PageRequest` to the service worker, which answers it with the permanent token. Chrome says which page sent it, and the service worker answers only a page of the YouTrack in the settings. Every parameter is checked before it becomes part of an address, on both sides.
- Without a token for that YouTrack, the request fails, and the facts that the page showed stay until the next one.
- [The page check](page_check.md) fails when YouTrack is requested without the login of the page.

## The token

- The settings are in `browser.storage.local`, which Chrome keeps from content scripts once the service worker has set its access level. It does so whenever it starts. They are not in `browser.storage.sync`, which would copy the token to the Google account of the user.
- The address is stored with the token, in one change. With one of them stored before the other, the token would be sent to the wrong YouTrack.
- A draft of the settings is in `browser.storage.session`, which content scripts cannot read.
- Everything that the content script stores, such as the feature switches, is in `browser.storage.sync`.

The token is in plain text in the profile of the browser, which Chrome encrypts for no extension.

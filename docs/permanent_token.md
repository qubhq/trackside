# The permanent token

The token is a secret with every right of its user in YouTrack, so only the popup and the service worker read it. The content script runs in a process that it shares with the page, and neither reads the settings nor requests anything from YouTrack.

- The settings are in `browser.storage.local`, which Chrome keeps from content scripts once the service worker has set its access level. It does so whenever it starts. They are not in `browser.storage.sync`, which would copy the token to the Google account of the user.
- The address is stored with the token, in one change. With one of them stored before the other, the token would be sent to the wrong YouTrack.
- A draft of the settings is in `browser.storage.session`, which content scripts cannot read.
- The content script sends a `PageRequest`, which the service worker answers for a page of the YouTrack in the settings only. Chrome says which page sent it. Every parameter is checked before it becomes part of an address.
- Everything that the content script stores, such as the feature switches, is in `browser.storage.sync`.

The token is in plain text in the profile of the browser, which Chrome encrypts for no extension.

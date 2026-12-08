# Privacy policy

Updated on 8 December 2026.

Trackside for YouTrack is a Chrome extension by QubHQ that shows facts about issues on the pages of your YouTrack. This policy says what it handles, where it sends it, and where it keeps it.

## Nothing is sent to us

QubHQ has no server for Trackside, and Trackside has no analytics, no tracking and no ads. It sends nothing to QubHQ, and it sells or gives nothing to anyone.

## What it handles

- **Your login on the pages of YouTrack.** On a page of YouTrack, Trackside reads the login that YouTrack keeps in the page, and sends it to that YouTrack only, over HTTPS, to request issues.
- **The addresses of your YouTracks and their permanent tokens.** You enter them in the popup, for the address bar. Trackside sends each token to its own address only, over HTTPS, to request issues, also for a page of that YouTrack that your login does not work on, and to check that YouTrack accepts it.
- **The issues and boards that you open in YouTrack.** Trackside reads their ids, and the headings of their descriptions, from the page, and requests their fields, links, subtasks and changes from your YouTrack. It shows them on the page, and keeps them only in the memory of the tab.
- **The names and pictures of people.** Your name in the popup and the assignees of issues come from your YouTrack. Their pictures are loaded from the address that YouTrack has for them, as YouTrack itself loads them.
- **What you type after `yt` in the address bar.** Trackside sends it to your YouTrack, to find the issues that it suggests.

It changes nothing in YouTrack.

## Where it keeps it

- Trackside keeps your login nowhere. It reads it from the page for each request.
- The addresses and the tokens are in the local storage of Chrome on your computer. They are not synced, and the pages of YouTrack cannot read them. Chrome keeps them in plain text in your profile, as it does for every extension, so delete the token in YouTrack when you lose the computer.
- While you change the settings, the popup keeps what you entered in the session storage of Chrome, until you save it or close Chrome.
- When the facts of a page of YouTrack cannot be requested, Trackside keeps the address of that YouTrack and why, for that tab, in the session storage of Chrome, until the page works again or you close Chrome.
- Which features are on and which boards are collapsed is in the synced storage of Chrome, which follows your Google account while Chrome sync is on. It holds no issue and no token.
- Removing a YouTrack in the popup deletes its token, and removing Trackside from Chrome deletes every address and token.

[The permanent token](docs/permanent_token.md) says how the token is kept from the pages of YouTrack.

## Permissions

| Permission                   | What it is for                                  |
| ---------------------------- | ----------------------------------------------- |
| `storage`                    | The settings, the switches and collapsed boards |
| `https://*.youtrack.cloud/*` | To show on these pages, and to request issues   |

## Limited Use

The use of the data that Trackside handles complies with the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the Limited Use requirements. Trackside uses it only to show facts about issues on the pages of your YouTrack.

## Changes and questions

A change to this policy is a change to this file, and [its history](https://github.com/qubhq/trackside/commits/main/PRIVACY.md) shows every one. Ask a question in [the issues](https://github.com/qubhq/trackside/issues) of the repository.

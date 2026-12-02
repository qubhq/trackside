# Release

## Making production build

Run the following:

```bash
pnpm build
```

This creates a production bundle in `.output/chrome-mv3`. To create the zip that is published to the store, run:

```bash
pnpm package
```

## A new version

[cocogitto](https://docs.cocogitto.io), which mise installs as `cog`, reads the types of the commits since the last tag. On main, `cog bump --auto` raises the version, the major for a breaking change, the minor for a `feat` and the patch for a `fix`. It sets the version in `package.json`, adds those commits to `CHANGELOG.md`, commits it as `chore(version)`, and tags the commit with the version after a `v`. Push the commit and the tag, and then submit it.

cocogitto finds where to add a version to `CHANGELOG.md` by the line `- - -`, which the formatter would change, so the formatter leaves the file alone.

## Submit to the Chrome Web Store

Upload the first version to the store by hand, and enter in the developer dashboard what [the listing](../store/listing.md) says. The store takes a version only when it is higher than the last. After the first, the `Submit to Web Store` workflow submits new versions through [`wxt submit`](https://wxt.dev/guide/essentials/publishing.html), once these secrets are set in the repository:

- `CHROME_EXTENSION_ID`
- `CHROME_PUBLISHER_ID`
- `CHROME_SERVICE_ACCOUNT_CLIENT_EMAIL`
- `CHROME_SERVICE_ACCOUNT_PRIVATE_KEY`

## The YouTrack of the review

The store reviews every version in a YouTrack Cloud of ours, `trackside-review.youtrack.cloud`, with the user `reviewer`, whose login, permanent token and the steps are in the test instructions of [the listing](../store/listing.md), so that the reviewers set up nothing themselves. The token of `reviewer` has the scope YouTrack, as that user reads and changes only Web shop, and it is entered only in the developer dashboard. It holds a project of invented issues, Web shop, which `store/review_instance.ts` fills through the REST API, so that every fact and feature has something to show:

```bash
read -s "YOUTRACK_TOKEN?Token: " && export YOUTRACK_TOKEN
REVIEWER_LOGIN=reviewer node store/review_instance.ts https://trackside-review.youtrack.cloud
```

The token is a permanent token of an administrator, with the scope YouTrack. The script fills only a project without issues, and creates it when there is none. Issues can be assigned only to the team of their project, so it puts the user of `REVIEWER_LOGIN`, who has to exist already, in the team of Web shop. The rest is set in YouTrack, as its API has no documented way to do it. The Kanban board Web shop shows every issue of the project to its issue readers, with its columns by State, no limits of work in progress, a swimlane for each issue of the type Epic, and the uncategorized cards at the bottom. The user `guest` is not banned, and the group All Users has the role Reader in Web shop, which only reads its issues and its project, so that the board opens without a login, and the other projects stay closed.

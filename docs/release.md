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

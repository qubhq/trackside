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

## Submit to the Chrome Web Store

Upload the first version to the store by hand, and enter in the developer dashboard what [the listing](../store/listing.md) says. A new version needs a higher `version` in `package.json`. After the first, the `Submit to Web Store` workflow submits new versions through [`wxt submit`](https://wxt.dev/guide/essentials/publishing.html), once these secrets are set in the repository:

- `CHROME_EXTENSION_ID`
- `CHROME_PUBLISHER_ID`
- `CHROME_SERVICE_ACCOUNT_CLIENT_EMAIL`
- `CHROME_SERVICE_ACCOUNT_PRIVATE_KEY`

# Contributing

## Getting started

[mise](https://mise.jdx.dev) installs the tools pinned in `mise.toml` and `mise.lock`. pnpm comes from corepack at the `packageManager` version in `package.json`.

With mise installed and [activated](https://mise.jdx.dev/getting-started.html) in your shell, install the tools:

```bash
mise install
```

Without mise, `bin/mise` downloads it and the tools into `.mise`, and runs commands with them, for example `bin/mise exec -- pnpm dev`.

Then install the packages and run the development server:

```bash
pnpm install
pnpm dev
```

Load `.output/chrome-mv3-dev` as an unpacked extension in your browser. The popup and the content script update as you change them.

## Checks

The tests are in `tests` and run in the Google Chrome that is installed on your machine.

```bash
pnpm test
pnpm check
```

`pnpm check` checks the formatting, the lint rules and the types. To fix the formatting and what the lint rules can fix, run:

```bash
pnpm fix
```

A change to what the extension shows or does on a page of YouTrack also needs the [page check](docs/page_check.md).

## Documentation

- [docs](docs/README.md) says how the extension works and why. A change that makes a document wrong corrects it in the same commit.
- [README.md](README.md) presents the extension to the people who use it. It says what they see and how they get it, and never how it works.
- The documents define the words of the project, such as feature, fact and place. Use the same word in the code, the popup and the documents.
- The pictures in `docs/images` show invented issues and people, in light and in dark. When what they show changes, take both again.

## Commits

A commit holds one change, and passes the checks by itself. Its subject says what the change does, after its type and its scope, such as `feat(popup): show a sample of every badge`. The types are those of [Conventional Commits](https://www.conventionalcommits.org), from which [cocogitto bumps the version](docs/release.md#a-new-version).

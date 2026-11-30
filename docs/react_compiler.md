# React Compiler

The [React Compiler](https://react.dev/learn/react-compiler) memoizes the components and the hooks, so they need no `useMemo` and no `useCallback`. `react_compiler.ts` adds it to the build, the development server and the tests. Vitest does not read the Vite plugins of `wxt.config.ts`, so `vitest.config.ts` adds it too.

- `HostedIssue` still needs `memo`. The compiler caches the list of hosted issues as a whole, so without `memo` one new row renders `HostedIssue` for every row.
- The compiler skips code that it does not support, without an error. `pnpm check` reports such code.

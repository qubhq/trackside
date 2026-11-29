---
title: Deny a Whole Component Above Its Hooks
impact: HIGH
impactDescription: denied output mounts no queries, mutations, or subscriptions
tags: composition, performance, architecture
---

## Deny a Whole Component Above Its Hooks

A component should not be the thing that decides it shouldn't exist. Whenever a
condition means "render none of this", that decision belongs above the hooks:
in the parent, or in a thin wrapper that holds no expensive hooks of its own.

React runs every hook before it reaches your `if`. An early return at the bottom
of a hook list has already mounted the query, the mutation observer, the
subscription and the effect for output that will never appear. In a list that is
one of each per row.

This is not only about permissions. Every one of these denies a whole component
and belongs above it:

- permissions, roles, and entitlements
- feature flags and rollout gates
- entity state that makes the component meaningless — the row is already the
  default, the order is cancelled, the workspace is the wrong type
- absent data with no fallback rendering
- environment: dev-only panels, platform-specific surfaces

**Incorrect (hooks all run, then the component returns null):**

```tsx
export function AffiliateCodeActions({ row }: { row: AffiliateCodeRow }) {
  const { t } = useTranslation(['affiliate'])
  const canManageDefault = useCan({ permission: 'affiliate:manageDefault' })
  const invalidateAffiliateCodes = useInvalidateAffiliateCodes()
  const setDefaultAffiliateCode = useSetDefaultAffiliateCodeMutation({
    onSuccess: async () => { await invalidateAffiliateCodes() },
  })

  // Everything above already ran, for every row, to render nothing.
  if (!canManageDefault || row.isDefault) {
    return null
  }

  return <SetDefaultAction disabled={setDefaultAffiliateCode.isPending} />
}
```

**Correct (the conditions sit above the component that pays for them):**

```tsx
const ManageDefaultPermissions = ['affiliate:manageDefault'] as const

export function AffiliateCodeActions({ row }: { row: AffiliateCodeRow }) {
  if (row.isDefault) {
    return null
  }

  return (
    <CanAccess permissions={ManageDefaultPermissions}>
      <SetDefaultAffiliateCodeAction row={row} />
    </CanAccess>
  )
}

function SetDefaultAffiliateCodeAction({ row }: { row: AffiliateCodeRow }) {
  const { t } = useTranslation(['affiliate'])
  const invalidateAffiliateCodes = useInvalidateAffiliateCodes()
  const setDefaultAffiliateCode = useSetDefaultAffiliateCodeMutation({
    onSuccess: async () => { await invalidateAffiliateCodes() },
  })

  return <SetDefaultAction disabled={setDefaultAffiliateCode.isPending} />
}
```

`<SetDefaultAffiliateCodeAction />` in the children position is only an element
descriptor. React never calls the function unless the condition above renders
it, so none of its hooks exist for a denied row.

**Two shapes of "above", both fine:**

1. **The parent decides**, when it already holds the data the condition reads —
   `{row.isDefault ? null : <SetDefaultAction row={row} />}`.
2. **A thin wrapper decides**, when the condition needs its own lookup or when
   callers should not have to know the rule. The exported component holds only
   the condition; the body lives in a separate function beneath it.

A wrapper may call the cheap hook its own condition needs — a permission read, a
flag lookup. That is the price of owning the rule. What it must not hold is
anything the denied user would pay for: queries, mutations, subscriptions,
effects, or expensive derivation.

**Do not** replace the boundary with a `useIsAllowed`-style hook feeding an
early return. That is the incorrect version with extra indirection. A component
boundary is the only thing that stops React from calling the hooks underneath it.

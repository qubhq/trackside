---
title: A Component Earns Its Own File
impact: HIGH
impactDescription: one-caller wrappers stop multiplying files, exports and stories
tags: composition, architecture, files
---

## A Component Earns Its Own File

A component, or a hook, gets its own file only for a meaningful reason. A
wrapper made for one place, with no reuse, stays in the file of the component
that uses it, as a local function that is not exported.

Verbose JSX is a reason to pull a local component out of a long render. It is
not a reason for a new file. A separate file is an API: it gets an export, an
import, usually a story, and a reader has to open it to learn that it only
forwards props to `RadioGroup` or `Popover`.

**What earns a file:**

- more than one caller: the day editor opened from both the calendar and the
  equation
- a shared primitive or design-system piece, in `components/ui`
- a unit of its own with real state or behaviour, worth a story and tests
  without its caller

**What does not:**

- a thin wrapper around a primitive with the caller's copy and options baked in
- an info button, a section, a choice or a hook written for exactly one caller
- a piece split out only because the parent's JSX grew long

**Incorrect (a one-caller wrapper as its own file, with a story):**

```tsx
// UnspentBudgetChoice.tsx
export function UnspentBudgetChoice({ rollover, onChange }: UnspentBudgetChoiceProps) {
  const { t } = useTranslation(['ads'])

  return (
    <RadioGroup value={rollover ? MOVES_ON : RETURNS} onValueChange={onChange}>
      <RadioGroupItem value={MOVES_ON}>{t('ads:unspentBudgetMovesOn')}</RadioGroupItem>
      <RadioGroupItem value={RETURNS}>{t('ads:unspentBudgetReturns')}</RadioGroupItem>
    </RadioGroup>
  )
}

// CampaignBudgetForm.tsx, its only caller
import { UnspentBudgetChoice } from './UnspentBudgetChoice'
```

**Correct (a local component beside its only caller):**

```tsx
// CampaignBudgetForm.tsx
export function CampaignBudgetForm(props: CampaignBudgetFormProps) {
  return (
    <form>
      <CampaignBudgetUnspentSection rollover={rollover} onChange={changeRollover} />
    </form>
  )
}

function CampaignBudgetUnspentSection({ rollover, onChange }: CampaignBudgetUnspentSectionProps) {
  const { t } = useTranslation(['ads'])

  return (
    <RadioGroup value={rollover ? MOVES_ON : RETURNS} onValueChange={onChange}>
      <RadioGroupItem value={MOVES_ON}>{t('ads:unspentBudgetMovesOn')}</RadioGroupItem>
      <RadioGroupItem value={RETURNS}>{t('ads:unspentBudgetReturns')}</RadioGroupItem>
    </RadioGroup>
  )
}
```

The local component is covered by the caller's stories and tests. When a second
caller appears, that is the moment to move it into its own file and export it.

**The tell during review:** a new file whose only export is imported once, and
whose body is mostly another component with props passed through.

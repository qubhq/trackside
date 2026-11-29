# React Composition Patterns

**Version 1.0.0**  
Engineering  
January 2026

> **Note:**  
> This document is mainly for agents and LLMs to follow when maintaining,  
> generating, or refactoring React codebases using composition. Humans  
> may also find it useful, but guidance here is optimized for automation  
> and consistency by AI-assisted workflows.

---

## Abstract

Composition patterns for building flexible, maintainable React components. Avoid boolean prop proliferation by using compound components, lifting state, and composing internals. These patterns make codebases easier for both humans and AI agents to work with as they scale.

---

## Table of Contents

1. [Component Architecture](#1-component-architecture) — **HIGH**
   - 1.1 [Avoid Boolean Prop Proliferation](#11-avoid-boolean-prop-proliferation)
   - 1.2 [Use Compound Components](#12-use-compound-components)
   - 1.3 [Deny a Whole Component Above Its Hooks](#13-deny-a-whole-component-above-its-hooks)
   - 1.4 [A Component Earns Its Own File](#14-a-component-earns-its-own-file)
2. [State Management](#2-state-management) — **MEDIUM**
   - 2.1 [Decouple State Management from UI](#21-decouple-state-management-from-ui)
   - 2.2 [Define Generic Context Interfaces for Dependency Injection](#22-define-generic-context-interfaces-for-dependency-injection)
   - 2.3 [Lift State into Provider Components](#23-lift-state-into-provider-components)
   - 2.4 [Keep Showing Data While the Next Query Loads](#24-keep-showing-data-while-the-next-query-loads)
   - 2.5 [Report Per Item, Inside the Item](#25-report-per-item-inside-the-item)
   - 2.6 [Derive a View's State Once, in One Model](#26-derive-a-views-state-once-in-one-model)
   - 2.7 [Data Carries the Snapshot It Was Loaded For](#27-data-carries-the-snapshot-it-was-loaded-for)
3. [Implementation Patterns](#3-implementation-patterns) — **MEDIUM**
   - 3.1 [Create Explicit Component Variants](#31-create-explicit-component-variants)
   - 3.2 [Prefer Composing Children Over Render Props](#32-prefer-composing-children-over-render-props)
4. [React 19 APIs](#4-react-19-apis) — **MEDIUM**
   - 4.1 [React 19 API Changes](#41-react-19-api-changes)

---

## 1. Component Architecture

**Impact: HIGH**

Fundamental patterns for structuring components to avoid prop
proliferation and enable flexible composition.

### 1.1 Avoid Boolean Prop Proliferation

**Impact: CRITICAL (prevents unmaintainable component variants)**

Don't add boolean props like `isThread`, `isEditing`, `isDMThread` to customize

component behavior. Each boolean doubles possible states and creates

unmaintainable conditional logic. Use composition instead.

**Incorrect: boolean props create exponential complexity**

```tsx
function Composer({
  onSubmit,
  isThread,
  channelId,
  isDMThread,
  dmId,
  isEditing,
  isForwarding,
}: Props) {
  return (
    <form>
      <Header />
      <Input />
      {isDMThread ? (
        <AlsoSendToDMField id={dmId} />
      ) : isThread ? (
        <AlsoSendToChannelField id={channelId} />
      ) : null}
      {isEditing ? (
        <EditActions />
      ) : isForwarding ? (
        <ForwardActions />
      ) : (
        <DefaultActions />
      )}
      <Footer onSubmit={onSubmit} />
    </form>
  )
}
```

**Correct: composition eliminates conditionals**

```tsx
// Channel composer
function ChannelComposer() {
  return (
    <Composer.Frame>
      <Composer.Header />
      <Composer.Input />
      <Composer.Footer>
        <Composer.Attachments />
        <Composer.Formatting />
        <Composer.Emojis />
        <Composer.Submit />
      </Composer.Footer>
    </Composer.Frame>
  )
}

// Thread composer - adds "also send to channel" field
function ThreadComposer({ channelId }: { channelId: string }) {
  return (
    <Composer.Frame>
      <Composer.Header />
      <Composer.Input />
      <AlsoSendToChannelField id={channelId} />
      <Composer.Footer>
        <Composer.Formatting />
        <Composer.Emojis />
        <Composer.Submit />
      </Composer.Footer>
    </Composer.Frame>
  )
}

// Edit composer - different footer actions
function EditComposer() {
  return (
    <Composer.Frame>
      <Composer.Input />
      <Composer.Footer>
        <Composer.Formatting />
        <Composer.Emojis />
        <Composer.CancelEdit />
        <Composer.SaveEdit />
      </Composer.Footer>
    </Composer.Frame>
  )
}
```

Each variant is explicit about what it renders. We can share internals without

sharing a single monolithic parent.

### 1.2 Use Compound Components

**Impact: HIGH (enables flexible composition without prop drilling)**

Structure complex components as compound components with a shared context. Each

subcomponent accesses shared state via context, not props. Consumers compose the

pieces they need.

**Incorrect: monolithic component with render props**

```tsx
function Composer({
  renderHeader,
  renderFooter,
  renderActions,
  showAttachments,
  showFormatting,
  showEmojis,
}: Props) {
  return (
    <form>
      {renderHeader?.()}
      <Input />
      {showAttachments && <Attachments />}
      {renderFooter ? (
        renderFooter()
      ) : (
        <Footer>
          {showFormatting && <Formatting />}
          {showEmojis && <Emojis />}
          {renderActions?.()}
        </Footer>
      )}
    </form>
  )
}
```

**Correct: compound components with shared context**

```tsx
const ComposerContext = createContext<ComposerContextValue | null>(null)

function ComposerProvider({ children, state, actions, meta }: ProviderProps) {
  return (
    <ComposerContext value={{ state, actions, meta }}>
      {children}
    </ComposerContext>
  )
}

function ComposerFrame({ children }: { children: React.ReactNode }) {
  return <form>{children}</form>
}

function ComposerInput() {
  const {
    state,
    actions: { update },
    meta: { inputRef },
  } = use(ComposerContext)
  return (
    <TextInput
      ref={inputRef}
      value={state.input}
      onChangeText={(text) => update((s) => ({ ...s, input: text }))}
    />
  )
}

function ComposerSubmit() {
  const {
    actions: { submit },
  } = use(ComposerContext)
  return <Button onPress={submit}>Send</Button>
}

// Export as compound component
const Composer = {
  Provider: ComposerProvider,
  Frame: ComposerFrame,
  Input: ComposerInput,
  Submit: ComposerSubmit,
  Header: ComposerHeader,
  Footer: ComposerFooter,
  Attachments: ComposerAttachments,
  Formatting: ComposerFormatting,
  Emojis: ComposerEmojis,
}
```

**Usage:**

```tsx
<Composer.Provider state={state} actions={actions} meta={meta}>
  <Composer.Frame>
    <Composer.Header />
    <Composer.Input />
    <Composer.Footer>
      <Composer.Formatting />
      <Composer.Submit />
    </Composer.Footer>
  </Composer.Frame>
</Composer.Provider>
```

Consumers explicitly compose exactly what they need. No hidden conditionals. And the state, actions and meta are dependency-injected by a parent provider, allowing multiple usages of the same component structure.

---

### 1.3 Deny a Whole Component Above Its Hooks

**Impact: HIGH (denied output mounts no queries, mutations, or subscriptions)**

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

### 1.4 A Component Earns Its Own File

**Impact: HIGH (one-caller wrappers stop multiplying files, exports and stories)**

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

---

## 2. State Management

**Impact: MEDIUM**

Patterns for lifting state and managing shared context across
composed components.

### 2.1 Decouple State Management from UI

**Impact: MEDIUM (enables swapping state implementations without changing UI)**

The provider component should be the only place that knows how state is managed.

UI components consume the context interface—they don't know if state comes from

useState, Zustand, or a server sync.

**Incorrect: UI coupled to state implementation**

```tsx
function ChannelComposer({ channelId }: { channelId: string }) {
  // UI component knows about global state implementation
  const state = useGlobalChannelState(channelId)
  const { submit, updateInput } = useChannelSync(channelId)

  return (
    <Composer.Frame>
      <Composer.Input
        value={state.input}
        onChange={(text) => sync.updateInput(text)}
      />
      <Composer.Submit onPress={() => sync.submit()} />
    </Composer.Frame>
  )
}
```

**Correct: state management isolated in provider**

```tsx
// Provider handles all state management details
function ChannelProvider({
  channelId,
  children,
}: {
  channelId: string
  children: React.ReactNode
}) {
  const { state, update, submit } = useGlobalChannel(channelId)
  const inputRef = useRef(null)

  return (
    <Composer.Provider
      state={state}
      actions={{ update, submit }}
      meta={{ inputRef }}
    >
      {children}
    </Composer.Provider>
  )
}

// UI component only knows about the context interface
function ChannelComposer() {
  return (
    <Composer.Frame>
      <Composer.Header />
      <Composer.Input />
      <Composer.Footer>
        <Composer.Submit />
      </Composer.Footer>
    </Composer.Frame>
  )
}

// Usage
function Channel({ channelId }: { channelId: string }) {
  return (
    <ChannelProvider channelId={channelId}>
      <ChannelComposer />
    </ChannelProvider>
  )
}
```

**Different providers, same UI:**

```tsx
// Local state for ephemeral forms
function ForwardMessageProvider({ children }) {
  const [state, setState] = useState(initialState)
  const forwardMessage = useForwardMessage()

  return (
    <Composer.Provider
      state={state}
      actions={{ update: setState, submit: forwardMessage }}
    >
      {children}
    </Composer.Provider>
  )
}

// Global synced state for channels
function ChannelProvider({ channelId, children }) {
  const { state, update, submit } = useGlobalChannel(channelId)

  return (
    <Composer.Provider state={state} actions={{ update, submit }}>
      {children}
    </Composer.Provider>
  )
}
```

The same `Composer.Input` component works with both providers because it only

depends on the context interface, not the implementation.

### 2.2 Define Generic Context Interfaces for Dependency Injection

**Impact: HIGH (enables dependency-injectable state across use-cases)**

Define a **generic interface** for your component context with three parts:

`state`, `actions`, and `meta`. This interface is a contract that any provider

can implement—enabling the same UI components to work with completely different

state implementations.

**Core principle:** Lift state, compose internals, make state

dependency-injectable.

**Incorrect: UI coupled to specific state implementation**

```tsx
function ComposerInput() {
  // Tightly coupled to a specific hook
  const { input, setInput } = useChannelComposerState()
  return <TextInput value={input} onChangeText={setInput} />
}
```

**Correct: generic interface enables dependency injection**

```tsx
// Define a GENERIC interface that any provider can implement
interface ComposerState {
  input: string
  attachments: Attachment[]
  isSubmitting: boolean
}

interface ComposerActions {
  update: (updater: (state: ComposerState) => ComposerState) => void
  submit: () => void
}

interface ComposerMeta {
  inputRef: React.RefObject<TextInput>
}

interface ComposerContextValue {
  state: ComposerState
  actions: ComposerActions
  meta: ComposerMeta
}

const ComposerContext = createContext<ComposerContextValue | null>(null)
```

**UI components consume the interface, not the implementation:**

```tsx
function ComposerInput() {
  const {
    state,
    actions: { update },
    meta,
  } = use(ComposerContext)

  // This component works with ANY provider that implements the interface
  return (
    <TextInput
      ref={meta.inputRef}
      value={state.input}
      onChangeText={(text) => update((s) => ({ ...s, input: text }))}
    />
  )
}
```

**Different providers implement the same interface:**

```tsx
// Provider A: Local state for ephemeral forms
function ForwardMessageProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState(initialState)
  const inputRef = useRef(null)
  const submit = useForwardMessage()

  return (
    <ComposerContext
      value={{
        state,
        actions: { update: setState, submit },
        meta: { inputRef },
      }}
    >
      {children}
    </ComposerContext>
  )
}

// Provider B: Global synced state for channels
function ChannelProvider({ channelId, children }: Props) {
  const { state, update, submit } = useGlobalChannel(channelId)
  const inputRef = useRef(null)

  return (
    <ComposerContext
      value={{
        state,
        actions: { update, submit },
        meta: { inputRef },
      }}
    >
      {children}
    </ComposerContext>
  )
}
```

**The same composed UI works with both:**

```tsx
// Works with ForwardMessageProvider (local state)
<ForwardMessageProvider>
  <Composer.Frame>
    <Composer.Input />
    <Composer.Submit />
  </Composer.Frame>
</ForwardMessageProvider>

// Works with ChannelProvider (global synced state)
<ChannelProvider channelId="abc">
  <Composer.Frame>
    <Composer.Input />
    <Composer.Submit />
  </Composer.Frame>
</ChannelProvider>
```

**Custom UI outside the component can access state and actions:**

```tsx
function ForwardMessageDialog() {
  return (
    <ForwardMessageProvider>
      <Dialog>
        {/* The composer UI */}
        <Composer.Frame>
          <Composer.Input placeholder="Add a message, if you'd like." />
          <Composer.Footer>
            <Composer.Formatting />
            <Composer.Emojis />
          </Composer.Footer>
        </Composer.Frame>

        {/* Custom UI OUTSIDE the composer, but INSIDE the provider */}
        <MessagePreview />

        {/* Actions at the bottom of the dialog */}
        <DialogActions>
          <CancelButton />
          <ForwardButton />
        </DialogActions>
      </Dialog>
    </ForwardMessageProvider>
  )
}

// This button lives OUTSIDE Composer.Frame but can still submit based on its context!
function ForwardButton() {
  const {
    actions: { submit },
  } = use(ComposerContext)
  return <Button onPress={submit}>Forward</Button>
}

// This preview lives OUTSIDE Composer.Frame but can read composer's state!
function MessagePreview() {
  const { state } = use(ComposerContext)
  return <Preview message={state.input} attachments={state.attachments} />
}
```

The provider boundary is what matters—not the visual nesting. Components that

need shared state don't have to be inside the `Composer.Frame`. They just need

to be within the provider.

The `ForwardButton` and `MessagePreview` are not visually inside the composer

box, but they can still access its state and actions. This is the power of

lifting state into providers.

The UI is reusable bits you compose together. The state is dependency-injected

by the provider. Swap the provider, keep the UI.

### 2.3 Lift State into Provider Components

**Impact: HIGH (enables state sharing outside component boundaries)**

Move state management into dedicated provider components. This allows sibling

components outside the main UI to access and modify state without prop drilling

or awkward refs.

**Incorrect: state trapped inside component**

```tsx
function ForwardMessageComposer() {
  const [state, setState] = useState(initialState)
  const forwardMessage = useForwardMessage()

  return (
    <Composer.Frame>
      <Composer.Input />
      <Composer.Footer />
    </Composer.Frame>
  )
}

// Problem: How does this button access composer state?
function ForwardMessageDialog() {
  return (
    <Dialog>
      <ForwardMessageComposer />
      <MessagePreview /> {/* Needs composer state */}
      <DialogActions>
        <CancelButton />
        <ForwardButton /> {/* Needs to call submit */}
      </DialogActions>
    </Dialog>
  )
}
```

**Incorrect: useEffect to sync state up**

```tsx
function ForwardMessageDialog() {
  const [input, setInput] = useState('')
  return (
    <Dialog>
      <ForwardMessageComposer onInputChange={setInput} />
      <MessagePreview input={input} />
    </Dialog>
  )
}

function ForwardMessageComposer({ onInputChange }) {
  const [state, setState] = useState(initialState)
  useEffect(() => {
    onInputChange(state.input) // Sync on every change 😬
  }, [state.input])
}
```

**Incorrect: reading state from ref on submit**

```tsx
function ForwardMessageDialog() {
  const stateRef = useRef(null)
  return (
    <Dialog>
      <ForwardMessageComposer stateRef={stateRef} />
      <ForwardButton onPress={() => submit(stateRef.current)} />
    </Dialog>
  )
}
```

**Correct: state lifted to provider**

```tsx
function ForwardMessageProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState(initialState)
  const forwardMessage = useForwardMessage()
  const inputRef = useRef(null)

  return (
    <Composer.Provider
      state={state}
      actions={{ update: setState, submit: forwardMessage }}
      meta={{ inputRef }}
    >
      {children}
    </Composer.Provider>
  )
}

function ForwardMessageDialog() {
  return (
    <ForwardMessageProvider>
      <Dialog>
        <ForwardMessageComposer />
        <MessagePreview /> {/* Custom components can access state and actions */}
        <DialogActions>
          <CancelButton />
          <ForwardButton /> {/* Custom components can access state and actions */}
        </DialogActions>
      </Dialog>
    </ForwardMessageProvider>
  )
}

function ForwardButton() {
  const { actions } = use(Composer.Context)
  return <Button onPress={actions.submit}>Forward</Button>
}
```

The ForwardButton lives outside the Composer.Frame but still has access to the

submit action because it's within the provider. Even though it's a one-off

component, it can still access the composer's state and actions from outside the

UI itself.

**Key insight:** Components that need shared state don't have to be visually

nested inside each other—they just need to be within the same provider.

---

### 2.4 Keep Showing Data While the Next Query Loads

**Impact: HIGH (refining a view never blanks it or shifts layout twice in 200ms)**

A full-region loader answers one question: *what do I show when there is nothing
to show?* That question comes up once, on first paint. Every fetch after that
happens while an answer is already on screen, and the user asked to refine it,
not to have it taken away.

When a search term, filter, sort, page or tab change swaps the whole region for a
spinner or a skeleton, three things go wrong at once:

- **Context is destroyed.** The rows someone was reading disappear because they
  typed one more character, and they cannot compare the new result to the old one.
- **Layout shifts twice in ~200ms** — content, loader, content — each at a
  different height. Controls move under the cursor and the scroll position is lost.
- **It communicates less, not more.** A blank region does not say "your new search
  is running". It looks identical to a cold load, a logout, or a crash.

Keeping the previous result on screen and marking it as refreshing costs one small
indicator and tells the user strictly more than an empty box does.

#### The bug is a single `loading` boolean

Data fetching has two distinct states and they deserve different UI:

- **Nothing to show yet** — no data for this view at all. The region has no
  content, so a loader or skeleton is the content. This is first paint.
- **Something to show, newer data coming** — a request is in flight while a
  previous result is still valid enough to read. This is every refinement.

One boolean covering both is what produces the flash. In TanStack Query these are
`isPending` and `isFetching`; other libraries name them differently and some give
you only `loading`, in which case derive the distinction yourself from whether you
are holding a previous result. Whatever the names, the region-level loader is
driven by *emptiness*, never by *activity*.

Retention also has to be switched on. A cache keyed by query variables treats a
new search term as a new key with nothing in it, so "nothing to show yet" becomes
true again on every refinement unless the previous result is carried over
(`placeholderData: keepPreviousData`, `keepPreviousData`, `useDeferredValue`, or a
ref holding the last success — the mechanism matters less than the intent).

**Incorrect: every refinement re-enters the first-paint branch**

```tsx
export function AssetsView({ searchTerm }: Readonly<AssetsViewProps>) {
  const { data, isPending } = useInfiniteGetAssetsQuery({
    query: { name: searchTerm ?? undefined },
  })
  const assets = data?.pages.flatMap((page) => page.assets) ?? []

  // searchTerm is part of the query key, so isPending is true again on every
  // change: grid -> full-height loader -> grid, for a 200ms request.
  return (
    <LoaderWrapper loading={isPending}>
      {assets.length === 0 ? <NoResults /> : <AssetGrid assets={assets} />}
    </LoaderWrapper>
  )
}
```

**Correct: the loader is for emptiness, the indicator is for activity**

```tsx
export function AssetsView({ searchTerm }: Readonly<AssetsViewProps>) {
  const { data, isPending, isFetching } = useInfiniteGetAssetsQuery(
    { query: { name: searchTerm ?? undefined } },
    { placeholderData: keepPreviousData },
  )
  const assets = data?.pages.flatMap((page) => page.assets) ?? []

  return (
    <LoaderWrapper loading={isPending}>
      <div aria-busy={isFetching} className={cn('transition-opacity', isFetching && 'opacity-60')}>
        {assets.length === 0 ? <NoResults /> : <AssetGrid assets={assets} />}
      </div>
    </LoaderWrapper>
  )
}
```

#### Where the indicator goes

Put it on the control that caused the fetch, in space that control already
occupies. A search input has a trailing icon slot: swap the magnifier for a
spinner and nothing reflows. A filter chip, a sort header and a tab can each carry
their own busy state the same way. Failing that, a region can carry a thin
progress bar in a header row whose height is already reserved.

The test is mechanical: **the indicator appearing must not move a single pixel of
content.** Anything that inserts a new block into flow — a spinner row above the
grid, a text line that says "Loading…", a skeleton appended to the list — has
reintroduced the shift you were avoiding.

When the control and the data live in different components, lift the query to
whoever owns both rather than threading a boolean down (see `state-lift-state`):

```tsx
<AssetsSearchInput value={searchTerm} onChange={setSearchTerm} busy={isFetching} />
```

```tsx
<Input
  value={value}
  onChange={onChange}
  endIcon={busy ? <LoaderIcon className="animate-spin" /> : <SearchIcon />}
/>
```

#### Terminal states are derived from settled data, not from in-flight data

"No results found", "0 items", an error illustration and a disabled action are all
claims about an answer. Rendering them from a result that is still loading makes
them flash a lie between keystrokes — the same defect as the blank flash, wearing
different clothes. Keep showing the previous answer until the new one arrives, and
let the empty state appear only when the fetch that produced it has settled.

For the same reason, do not disable the control while the fetch runs. The user
must be able to keep typing, and a request they have already superseded is not a
reason to lock the keyboard.

Debouncing input is worth doing, but it is a different concern: it reduces how
many requests you fire, not what the screen does when one is in flight. A debounced
view with no retention still flashes, just less often.

#### When a full loader is still right

Retention is about staleness, not identity. Keep the old data whenever it is a
previous answer to the *same* question. Replace it when it answers a different
one — switching account, workspace, tenant or entity means the rows on screen now
belong to someone else, and showing them is misleading rather than merely stale.
Same when the shape changes so completely that the old content is not a
recognisable version of the new (a list becoming a chart).

If retention would keep more than the user can make sense of, that is a signal
about the fetch, not a reason to blank the view: an infinite list holding ten pages
will stay tall through the refetch and then snap back to one page. Retaining only
the first page, or reserving the region's height, both beat an empty screen.

#### When the loader does show, it is delayed and it stays

Emptiness earns a loader, and the loader still has to be paced. Shown the instant
a request starts, it flashes for every load that finishes in 100ms; hidden the
instant the request ends, it flickers when the load finishes just after it
appeared. Drive its visibility through `useSpinDelay`, for the first page and for
every next page of an infinite list, and make it a skeleton shaped like the
content:

```tsx
const { data, isPending, isLoading, isFetchingNextPage } = useInfiniteQuery(options)
const showFirstPageSkeleton = useSpinDelay(isLoading, spinDelayOptions)
const showNextPageSkeleton = useSpinDelay(isFetchingNextPage, { ssr: false })
```

The `ssr` option decides what happens before the app has hydrated, and the two
apps differ:

- **Display renders on the server.** A loader that is part of the server-rendered
  page keeps the default (`ssr: true`): a load already in flight shows its loader
  at once, in the server HTML and in the first client render alike, so hydration
  matches and the region is never blank for the length of the delay. A load that
  can only start in the browser, such as a next page, a search or a drawer opened
  by a tap, passes `{ ssr: false }`.
- **The Dashboard renders only in the browser.** Nothing is server-rendered, so
  every call passes `{ ssr: false }`; with the default, a loader that mounts
  already loading skips the delay.

The branch that renders the skeleton reads the delayed value before it reads the
data, so the minimum duration holds even when the data has already arrived. While
the delay runs the region shows what it showed before, and a surface with nothing
else to show, such as a popover, stays closed.

#### The tell during review

- `loading={isPending}` on a region whose query key contains something the user
  edits — a search box, a filter, a sort, a page cursor
- an empty state, error state or count rendered while a request is in flight
- a spinner that *replaces* content instead of annotating it
- an input disabled or remounted for the duration of its own query
- a "loading" element added to the flow above or inside the list
- a loader or skeleton rendered straight from `isPending` or `isFetchingNextPage`,
  with no `useSpinDelay` between them

---

### 2.5 Report Per Item, Inside the Item

**Impact: HIGH (one bad item stops costing the user every other item)**

When someone hands a component many things at once — files dropped on an uploader, rows ticked in a
table, records chosen for import — the list is the report. Each item carries its own state and its
own reason for failing, and the summary is counted from those, never asserted on its own.

The failure this prevents is ordinary and expensive. Twelve videos are selected, one is over the
duration limit, and the component rejects all twelve with *"Invalid file"*. Eleven good uploads did
not happen, nothing on screen says which file was the problem, and the only recovery is to select
everything again and guess. The same shape appears in a bulk delete that reports "some items failed",
and in an import that says "3 of 10 imported" without naming the seven.

#### Partition, do not gate

`every` and `some` over a user's selection are the tell. They turn a per-item fact into a verdict on
the whole batch, and they discard which item produced it in the same expression.

**Incorrect: one bad file rejects the drop**

```tsx
async function onFilesPicked(files: File[]) {
  if (!files.every((file) => file.type.startsWith('video/'))) {
    toast.error(t('media:onlyVideoFiles'))
    return
  }

  const durations = await Promise.all(files.map(readDuration))
  if (durations.some((duration) => duration > MAX_DURATION_SECONDS)) {
    toast.error(t('media:videoTooLong', { seconds: MAX_DURATION_SECONDS }))
    return
  }

  await uploadAll(files)
}
```

**Correct: split, start the good ones, keep the rejects on screen**

```tsx
async function onFilesPicked(files: File[]) {
  const checked = await Promise.all(files.map(async (file) => ({ file, reason: await rejectionReason(file) })))
  const accepted = checked.filter((item) => item.reason == null).map((item) => item.file)
  const rejected = checked.filter((item) => item.reason != null)

  addRejected(rejected)
  await uploadAll(accepted)
}
```

The rejected entries join the same list the uploads live in, so one place renders both and the user
sees eleven files climbing while the twelfth explains itself.

#### The item's state is a status *and* a reason

A three-value status with no reason is the most common half-fix: the UI can say *failed* and nothing
more, and the `catch` that knew why has already discarded it.

```tsx
// Incorrect — the reason is thrown away at the only point it was known
catch (_error) {
  setStatus(file, 'failed')
}

// Correct — the reason travels with the item
catch (error) {
  setStatus(file, { status: 'failed', reason: toUploadFailureReason(error) })
}
```

Reasons are a closed set, not free text, so the component renders one message per reason and one
fallback for the reason it does not know. Keep the same set for checks made locally and failures
reported by the server: the user should not get two different explanations depending on where the
same fact was noticed. And write each message so it says what to do — *"This video is longer than 10
seconds. Trim it and upload it again"* rather than *"Invalid file"*.

#### Failures stay actionable

- **Keep the selection.** Clearing it before the work means a partial failure leaves the user
  reconstructing by eye which items still need attention. Failed items stay selected; retry then
  acts on exactly them.
- **Retry the failed subset**, never the original input — the items that succeeded would be redone.
- **Offer retry only where the reason allows it.** A timeout is worth another attempt; a file that
  is too long will fail identically forever, and a button promising otherwise wastes the user's time
  instead of pointing at the fix.
- **Let successes land.** They complete, appear and are usable while the failures sit unresolved.

#### The summary is counted, not claimed

A promise-shaped toast has two slots, success and error, while the outcome has three: all, some,
none. It will therefore report one of the two extremes for the middle case, and it always picks the
misleading one — usually declaring total failure over work that mostly succeeded.

```tsx
// Incorrect — two slots for three outcomes, and neither names an item
toast.promise(Promise.all(ids.map(remove)), {
  loading: t('media:deleting'),
  success: t('media:deleteSuccess'),
  error: t('media:deleteFailure'),
})

// Correct — outcomes drive both the list and the summary
const outcomes = await removeAll(ids)
const failed = outcomes.filter((outcome) => outcome.status === 'failed')
setOutcomes(outcomes)
```

Worth knowing while you are there: `Promise.all` over calls that a `map` has already fired does not
stop the others, it only stops watching them. The deletes keep going and mostly succeed while the
toast announces failure, so the screen ends up contradicting the data.

A count in a toast is a pointer at best. The place a person can act is the list, and that is where
the per-item reason belongs.

#### The tell during review

- `every`, `some` or a `find`-then-return used as a gate over items the user supplied
- one toast whose text contains "some", or a bare count, for an operation over many items
- a per-item status union with no room for a reason, or a `catch` that drops the error
- the selection cleared before the operation rather than after it
- a failed item disappearing from the list instead of staying in it
- a retry control that resubmits everything, or that appears on a deterministic failure

### 2.6 Derive a View's State Once, in One Model

**Impact: HIGH (the parts of one control can never disagree about what is selected)**

A control shows the same fact in several places: the trigger's label, the checked item in its menu,
the mode it opens in, the summary beside it. When each part reads that fact from wherever is closest,
the parts disagree the first time those places differ, and nothing in a single component's tests
can notice.

The places usually differ in one of three ways:

- **Requested against confirmed.** The address says what the user asked for, and the server's answer
  says what is true. They differ while the answer loads, when the server normalises the request (an
  "automatic" choice resolved to a range, a date clamped), and in every fixture that answers the same
  whatever it is asked.
- **Current against shown.** The newest input against the input whose result is still on screen
  (see `state-data-carries-its-snapshot`).
- **Ephemeral against persisted.** An open menu, a draft value or a focused item, against the stored
  selection.

The fix is not to read more carefully. It is to make a second reading impossible: derive the view's
state once, in one model, and hand that model to every part. The hook that owns the state builds the
model and stops returning the raw sources. A component that cannot reach the address cannot check
the address.

**Incorrect: the label and the menu read different sources**

```tsx
function PeriodMenu() {
  const { choice, period, isChoosing, chosenDates } = usePeriod()
  // label: the server's answer, or the request while it loads
  const shown = isChoosing ? choiceAndDatesOf(choice, chosenDates) : { choice: period.shownChoice, dates: period.dates }

  return (
    <DropdownMenu>
      <Trigger>{labelOf(shown.choice)}</Trigger>
      {/* checked item: the address, always */}
      <RadioGroup value={choice}>{/* ... */}</RadioGroup>
    </DropdownMenu>
  )
}
```

The label says "Custom", the menu checks "Last 7 days", and both are right about the source they
read.

**Correct: one selection, built where the state is owned**

```ts
class PeriodSelection {
  constructor(readonly period: Period, private readonly requested: PeriodInput | null) {}

  get choice() {
    return this.requested?.choice ?? this.period.choice
  }

  get shownChoice() {
    return this.requested?.choice ?? this.period.shownChoice
  }

  get isCustom() {
    return this.shownChoice === PeriodChoice.Custom
  }
}

function usePeriod() {
  // ...address, query...
  const selection = useMemo(
    () => (period == null ? null : new PeriodSelection(period, isPlaceholderData ? input : null)),
    [period, isPlaceholderData, input],
  )

  return { selection, choosePreset, chooseDates } // no raw choice, no raw dates, no loading flag
}
```

```tsx
function PeriodMenu({ selection }: { selection: PeriodSelection }) {
  return (
    <DropdownMenu>
      <Trigger>{labelOf(selection.shownChoice)}</Trigger>
      <RadioGroup value={selection.choice}>{/* ... */}</RadioGroup>
    </DropdownMenu>
  )
}
```

The rule that chooses between the request and the answer ("the request while its answer loads, the
answer once it lands") now lives in one place, and every part of the control follows it.

#### Derived facts are getters on the owner, not expressions in components

The same goes for facts derived from data. `firstDayWithUsers ?? range.dateFrom`, written in five
components, is five rules, and one of them is eventually written with a different fallback. Put each
derived fact on the object that owns the data (`comparison.isFirstDay`,
`comparison.includesToday`) and let components read it.

#### Related UI state is one machine

Two overlays behind one trigger, a menu and the calendar it leads to, are one state with
transitions: closed, menu, calendar, and back. Hold them in one hook that owns the transitions
(open the calendar after the menu closes, go back to the menu, toggle from the trigger) rather than
two booleans that separate handlers flip. Whether the trigger opens the menu or the calendar is then
a question the model answers from the same selection the label reads.

#### The tell during review

- A hook returns both a request and an answer, or a value and the flag that says which version it is.
- A component combines two sources with `??` or a ternary to decide what to show.
- The same expression over the same data appears in more than one component.
- A story only passes because its fixture's answer happens to match what the story requested.

### 2.7 Data Carries the Snapshot It Was Loaded For

**Impact: HIGH (numbers on screen are never described by facts about a different request)**

Keeping the previous result on screen while the next one loads (`state-preserve-content-while-refetching`)
puts two versions of the state on screen at once: the input whose result is shown, and the newest
input, still being fetched. Every fact used to draw a result has to come from the version that
produced it. The ranges a number was counted over, whether today is included, whether there is
anything to compare yet, the first day a line starts at: these are facts about that result, not
about the newest input.

When a component reads its data from the kept result and those facts from the newest input, the
screen briefly lies. It shows thirty days of numbers labelled with a one-day period, a "+ today" end
on a line that never included today, or a "nothing to compare yet" message over numbers that compare.
Each read is correct, so no test of either catches it. The window is short, but it opens on every
change, and it is where people look.

The structural fix has two halves:

1. **A data hook takes one input object and returns the data with the input it belongs to.** The
   input is the one value object that describes the request (a comparison, a query), not several
   parameters that describe the same thing. While the next result loads, the hook returns the kept
   data together with the input it was loaded for.
2. **Every fact about the data is read from the returned input,** through getters on it, never from
   the period, the address or a prop that describes the newest request.

**Incorrect: kept numbers, current facts**

```tsx
function Changes({ period, comparison }: Props) {
  const { data, comparison: shown } = usePerformance(campaignId, period, comparison)

  return (
    <>
      {period.wait == null ? <LargeChanges data={data} comparison={shown} /> : <WaitMessage wait={period.wait} />}
      <UsersLine
        days={data.recent.days}
        firstDay={period.firstDayWithUsers ?? period.recent.dateFrom}
        today={period.includesToday ? data.today : null}
        comparison={shown}
      />
    </>
  )
}
```

The numbers and the line come from `shown`. The wait message, the line's start and its today come
from `period`, which already describes the next request.

**Correct: one snapshot, asked for everything**

```ts
class PerformanceComparison {
  constructor(readonly recentRange: DateRange, readonly earlierRange: DateRange, readonly periodFacts?: PeriodFacts) {}

  get includesToday() {
    return this.periodFacts?.includesToday ?? false
  }

  get wait() {
    return this.periodFacts?.wait ?? null
  }

  dailyValuesSinceFirstUsers(rows: Day[], read: (day: Day) => number) {
    /* ... */
  }
}

function usePerformance(campaignId: string, comparison: PerformanceComparison) {
  const { data, isPlaceholderData } = useQuery(variablesOf(campaignId, comparison), { placeholderData: keepPreviousData })

  return { data, comparison: useComparisonOfShownData(comparison, isPlaceholderData) }
}
```

```tsx
function Changes({ comparison }: Props) {
  const { data, comparison: shown } = usePerformance(campaignId, comparison)
  const { wait } = shown

  return (
    <>
      {wait == null ? <LargeChanges data={data} comparison={shown} /> : <WaitMessage wait={wait} />}
      <UsersLine days={data.recent.days} today={data.today} comparison={shown} />
    </>
  )
}
```

`UsersLine` asks `comparison` where its line starts and whether today is included. No caller passes
those facts in, so none can pass them from the wrong version.

#### Rows carry their snapshot too

A list built from a kept result (location rows, table rows) renders with the snapshot of that
result: pass the returned input to the rows, or read it from the model the rows were built with.
Never hand the rows the newest period alongside data counted for the previous one.

#### The tell during review

- A component takes both a `period` (or `filters`, or `query`) and the result loaded for it, and reads
  facts from the first while drawing the second.
- A hook's parameters include two descriptions of one request (`period` and `comparison`, `filters`
  and `variables`).
- A guard such as `includesToday ? today : null` repeated at every call site of a component, instead
  of the component asking its snapshot.
- Stories only cover settled states. Add one that changes the input while the old result is still on
  screen.

---

## 3. Implementation Patterns

**Impact: MEDIUM**

Specific techniques for implementing compound components and
context providers.

### 3.1 Create Explicit Component Variants

**Impact: MEDIUM (self-documenting code, no hidden conditionals)**

Instead of one component with many boolean props, create explicit variant

components. Each variant composes the pieces it needs. The code documents

itself.

**Incorrect: one component, many modes**

```tsx
// What does this component actually render?
<Composer
  isThread
  isEditing={false}
  channelId='abc'
  showAttachments
  showFormatting={false}
/>
```

**Correct: explicit variants**

```tsx
// Immediately clear what this renders
<ThreadComposer channelId="abc" />

// Or
<EditMessageComposer messageId="xyz" />

// Or
<ForwardMessageComposer messageId="123" />
```

Each implementation is unique, explicit and self-contained. Yet they can each

use shared parts.

**Implementation:**

```tsx
function ThreadComposer({ channelId }: { channelId: string }) {
  return (
    <ThreadProvider channelId={channelId}>
      <Composer.Frame>
        <Composer.Input />
        <AlsoSendToChannelField channelId={channelId} />
        <Composer.Footer>
          <Composer.Formatting />
          <Composer.Emojis />
          <Composer.Submit />
        </Composer.Footer>
      </Composer.Frame>
    </ThreadProvider>
  )
}

function EditMessageComposer({ messageId }: { messageId: string }) {
  return (
    <EditMessageProvider messageId={messageId}>
      <Composer.Frame>
        <Composer.Input />
        <Composer.Footer>
          <Composer.Formatting />
          <Composer.Emojis />
          <Composer.CancelEdit />
          <Composer.SaveEdit />
        </Composer.Footer>
      </Composer.Frame>
    </EditMessageProvider>
  )
}

function ForwardMessageComposer({ messageId }: { messageId: string }) {
  return (
    <ForwardMessageProvider messageId={messageId}>
      <Composer.Frame>
        <Composer.Input placeholder="Add a message, if you'd like." />
        <Composer.Footer>
          <Composer.Formatting />
          <Composer.Emojis />
          <Composer.Mentions />
        </Composer.Footer>
      </Composer.Frame>
    </ForwardMessageProvider>
  )
}
```

Each variant is explicit about:

- What provider/state it uses

- What UI elements it includes

- What actions are available

No boolean prop combinations to reason about. No impossible states.

### 3.2 Prefer Composing Children Over Render Props

**Impact: MEDIUM (cleaner composition, better readability)**

Use `children` for composition instead of `renderX` props. Children are more

readable, compose naturally, and don't require understanding callback

signatures.

**Incorrect: render props**

```tsx
function Composer({
  renderHeader,
  renderFooter,
  renderActions,
}: {
  renderHeader?: () => React.ReactNode
  renderFooter?: () => React.ReactNode
  renderActions?: () => React.ReactNode
}) {
  return (
    <form>
      {renderHeader?.()}
      <Input />
      {renderFooter ? renderFooter() : <DefaultFooter />}
      {renderActions?.()}
    </form>
  )
}

// Usage is awkward and inflexible
return (
  <Composer
    renderHeader={() => <CustomHeader />}
    renderFooter={() => (
      <>
        <Formatting />
        <Emojis />
      </>
    )}
    renderActions={() => <SubmitButton />}
  />
)
```

**Correct: compound components with children**

```tsx
function ComposerFrame({ children }: { children: React.ReactNode }) {
  return <form>{children}</form>
}

function ComposerFooter({ children }: { children: React.ReactNode }) {
  return <footer className='flex'>{children}</footer>
}

// Usage is flexible
return (
  <Composer.Frame>
    <CustomHeader />
    <Composer.Input />
    <Composer.Footer>
      <Composer.Formatting />
      <Composer.Emojis />
      <SubmitButton />
    </Composer.Footer>
  </Composer.Frame>
)
```

**When render props are appropriate:**

```tsx
// Render props work well when you need to pass data back
<List
  data={items}
  renderItem={({ item, index }) => <Item item={item} index={index} />}
/>
```

Use render props when the parent needs to provide data or state to the child.

Use children when composing static structure.

---

## 4. React 19 APIs

**Impact: MEDIUM**

React 19+ only. Don't use `forwardRef`; use `use()` instead of `useContext()`.

### 4.1 React 19 API Changes

**Impact: MEDIUM (cleaner component definitions and context usage)**

> **⚠️ React 19+ only.** Skip this if you're on React 18 or earlier.

In React 19, `ref` is now a regular prop (no `forwardRef` wrapper needed), and `use()` replaces `useContext()`.

**Incorrect: forwardRef in React 19**

```tsx
const ComposerInput = forwardRef<TextInput, Props>((props, ref) => {
  return <TextInput ref={ref} {...props} />
})
```

**Correct: ref as a regular prop**

```tsx
function ComposerInput({ ref, ...props }: Props & { ref?: React.Ref<TextInput> }) {
  return <TextInput ref={ref} {...props} />
}
```

**Incorrect: useContext in React 19**

```tsx
const value = useContext(MyContext)
```

**Correct: use instead of useContext**

```tsx
const value = use(MyContext)
```

`use()` can also be called conditionally, unlike `useContext()`.

---

## References

1. [https://react.dev](https://react.dev)
2. [https://react.dev/learn/passing-data-deeply-with-context](https://react.dev/learn/passing-data-deeply-with-context)
3. [https://react.dev/reference/react/use](https://react.dev/reference/react/use)

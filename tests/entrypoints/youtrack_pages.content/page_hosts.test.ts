import shortcuts from "@jetbrains/ring-ui-built/components/shortcuts/core"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import { PageHosts } from "~/entrypoints/youtrack_pages.content/page_hosts"

let pageHosts: PageHosts
let unsubscribe: () => void

beforeEach(() => {
  pageHosts = hostsInPlace("swimlane")
})

afterEach(() => {
  unsubscribe()
  document.body.replaceChildren()
})

test("has one host last in every anchor of a swimlane", async () => {
  document.body.append(anchorWithText(" PROJ-1 "), anchorWithText("PROJ-2"))

  await subscribe()

  expect(subjects()).toEqual(["PROJ-1", "PROJ-2"])
  expect(hostElements()).toEqual(
    [...document.querySelectorAll(".anchor")].map((anchor) => anchor.lastChild)
  )
})

test("has one host last in every anchor of the page of an issue", async () => {
  pageHosts = hostsInPlace("issue")
  document.body.append(anchorWithText("PROJ-1"), anchorWithText("PROJ-2"))

  await subscribe()

  expect(hostElements()).toEqual(
    [...document.querySelectorAll(".anchor")].map((anchor) => anchor.lastChild)
  )
})

test("has one host after every anchor that is the title of the uncategorized cards", async () => {
  pageHosts = hostsInPlace("uncategorized_title")
  document.body.append(anchorWithText("PROJ-1"), anchorWithText("PROJ-2"))

  await subscribe()

  expect(hostElements()).toEqual(
    [...document.querySelectorAll(".anchor")].map(
      (anchor) => anchor.nextSibling
    )
  )
})

test("has one host before every anchor on an uncategorized card", async () => {
  pageHosts = hostsInPlace("uncategorized_card")
  document.body.append(anchorWithText("PROJ-1"), anchorWithText("PROJ-2"))

  await subscribe()

  expect(hostElements()).toEqual(
    [...document.querySelectorAll(".anchor")].map(
      (anchor) => anchor.previousSibling
    )
  )
})

test("keeps the host beside an anchor when the page adds an element between them", async () => {
  pageHosts = hostsInPlace("uncategorized_card")
  const anchor = anchorWithText("PROJ-1")
  document.body.append(anchor)
  const onHostsChange = await subscribe()
  const hosts = pageHosts.snapshot()

  anchor.before(document.createElement("p"))
  await vi.waitFor(() => expect(onHostsChange).toHaveBeenCalled())

  expect(pageHosts.snapshot()).toBe(hosts)
})

test("moves the host beside an anchor with it", async () => {
  pageHosts = hostsInPlace("uncategorized_card")
  const anchor = anchorWithText("PROJ-1")
  const card = document.createElement("div")
  document.body.append(anchor, card)
  await subscribe()

  card.append(anchor)

  await expect
    .poll(() => hostElements().map(({ nextSibling }) => nextSibling))
    .toEqual([anchor])
  expect(hostElements()[0]?.parentElement).toBe(card)
})

test("has hosts only in the anchors in view, and follows the view", async () => {
  pageHosts = hostsInPlace("card", { onlyInView: true })
  const firstAnchor = anchorWithText("PROJ-1")
  const distance = document.createElement("div")
  distance.style.height = "400vh"
  const secondAnchor = anchorWithText("PROJ-2")
  document.body.append(firstAnchor, distance, secondAnchor)

  await subscribe()

  await expect.poll(subjects).toEqual(["PROJ-1"])
  secondAnchor.scrollIntoView()
  await expect.poll(subjects).toEqual(["PROJ-2"])
  firstAnchor.scrollIntoView()
  await expect.poll(subjects).toEqual(["PROJ-1"])
})

test("has no host in an anchor that is not shown, until it is", async () => {
  pageHosts = hostsInPlace("card", { onlyInView: true })
  const hiddenAnchor = anchorWithText("PROJ-2")
  hiddenAnchor.hidden = true
  document.body.append(anchorWithText("PROJ-1"), hiddenAnchor)

  await subscribe()

  await expect.poll(subjects).toEqual(["PROJ-1"])
  hiddenAnchor.hidden = false
  await expect.poll(subjects).toEqual(["PROJ-1", "PROJ-2"])
})

test("has hosts in the anchors in view again when subscribed a second time", async () => {
  pageHosts = hostsInPlace("card", { onlyInView: true })
  document.body.append(anchorWithText("PROJ-1"))
  await subscribe()
  await expect.poll(subjects).toEqual(["PROJ-1"])
  unsubscribe()
  expect(hostElements()).toEqual([])

  await subscribe()

  await expect.poll(subjects).toEqual(["PROJ-1"])
})

test("leaves the text of an anchor as it was", async () => {
  const anchor = anchorWithText("PROJ-1")
  document.body.append(anchor)

  await subscribe()
  pageHosts.snapshot()[0]?.shadowRoot.append("Major")

  expect(anchor.textContent).toBe("PROJ-1")
})

test("keeps the keys pressed in a host from the page, and lets Ring UI hear them", async () => {
  document.body.append(anchorWithText("PROJ-1"))
  await subscribe()
  const button = document.createElement("button")
  pageHosts.snapshot()[0]?.shadowRoot.append(button)
  const onPageKey = vi.fn()
  document.addEventListener("keydown", onPageKey)
  const onRingUIKey = vi.fn()
  shortcuts.bindMap({ esc: onRingUIKey })

  button.focus()
  await userEvent.keyboard("{Escape}")

  expect(onRingUIKey).toHaveBeenCalledOnce()
  expect(onPageKey).not.toHaveBeenCalled()
  shortcuts.unbindScope(shortcuts.ROOT_SCOPE.scopeId)
  document.removeEventListener("keydown", onPageKey)
})

test("keeps the same hosts when the rest of the page changes", async () => {
  document.body.append(anchorWithText("PROJ-1"))
  const onHostsChange = await subscribe()
  const hosts = pageHosts.snapshot()

  document.body.append(document.createElement("p"))
  await vi.waitFor(() => expect(onHostsChange).toHaveBeenCalled())

  expect(pageHosts.snapshot()).toBe(hosts)
})

test("adds a host to an anchor that appears later", async () => {
  await subscribe()

  document.body.append(anchorWithText("PROJ-1"))

  await expect.poll(subjects).toEqual(["PROJ-1"])
})

test("adds a host once an anchor has a subject", async () => {
  const anchor = anchorWithText("")
  document.body.append(anchor)
  await subscribe()
  expect(subjects()).toEqual([])

  anchor.textContent = "PROJ-1"

  await expect.poll(subjects).toEqual(["PROJ-1"])
})

test("has a new host when the page writes another subject into an anchor", async () => {
  const anchor = anchorWithText("PROJ-1")
  document.body.append(anchor)
  await subscribe()
  const firstHostId = pageHosts.snapshot()[0]?.id

  anchor.textContent = "PROJ-2"

  await expect.poll(subjects).toEqual(["PROJ-2"])
  expect(pageHosts.snapshot()[0]?.id).not.toBe(firstHostId)
})

test("has a new host when the page rewrites the text of an anchor in place", async () => {
  const anchor = anchorWithText("PROJ-1")
  document.body.append(anchor)
  await subscribe()

  anchor.firstChild!.nodeValue = "PROJ-2"

  await expect.poll(subjects).toEqual(["PROJ-2"])
  expect(hostElements()).toHaveLength(1)
})

test("has no host once the text of an anchor is cleared in place", async () => {
  const anchor = anchorWithText("PROJ-1")
  document.body.append(anchor)
  await subscribe()

  anchor.firstChild!.nodeValue = ""

  await expect.poll(hostElements).toEqual([])
})

test("has a host again when the page writes the same subject into an anchor", async () => {
  const anchor = anchorWithText("PROJ-1")
  document.body.append(anchor)
  await subscribe()

  anchor.textContent = "PROJ-1"
  expect(hostElements()).toEqual([])

  await expect.poll(hostElements).toHaveLength(1)
  expect(subjects()).toEqual(["PROJ-1"])
})

test("has no host for an anchor that the page removed", async () => {
  const anchor = anchorWithText("PROJ-1")
  document.body.append(anchor, anchorWithText("PROJ-2"))
  await subscribe()

  anchor.remove()

  await expect.poll(subjects).toEqual(["PROJ-2"])
})

test("removes the host of an element that stops being an anchor", async () => {
  const anchor = anchorWithText("PROJ-1")
  document.body.append(anchor)
  await subscribe()

  anchor.className = ""
  document.body.append(document.createElement("p"))

  await expect.poll(hostElements).toEqual([])
})

test("removes every host when unsubscribed", async () => {
  document.body.append(anchorWithText("PROJ-1"), anchorWithText("PROJ-2"))
  await subscribe()

  unsubscribe()

  expect(hostElements()).toEqual([])
  expect(pageHosts.snapshot()).toEqual([])
})

test("adds no host after being unsubscribed", async () => {
  await subscribe()
  unsubscribe()
  const pageChange = vi.fn()
  const observer = new MutationObserver(pageChange)
  observer.observe(document.body, { childList: true })

  document.body.append(anchorWithText("PROJ-1"))
  await vi.waitFor(() => expect(pageChange).toHaveBeenCalled())
  observer.disconnect()

  expect(hostElements()).toEqual([])
})

test("has hosts again when subscribed a second time", async () => {
  document.body.append(anchorWithText("PROJ-1"))
  await subscribe()
  unsubscribe()

  await subscribe()

  expect(subjects()).toEqual(["PROJ-1"])
  expect(hostElements()).toHaveLength(1)
})

type Place = ConstructorParameters<typeof PageHosts>[0]["place"]

function hostsInPlace(place: Place, { onlyInView = false } = {}) {
  return new PageHosts({
    elementName: "page-host",
    place,
    anchorSelector: ".anchor",
    subjectOfAnchor: (anchor) => anchor.textContent,
    onlyInView
  })
}

async function subscribe() {
  const onHostsChange = vi.fn()
  unsubscribe = pageHosts.subscribe(onHostsChange)

  if (hostElements().length > 0) {
    await vi.waitFor(() => expect(onHostsChange).toHaveBeenCalled())
    onHostsChange.mockClear()
  }

  return onHostsChange
}

function anchorWithText(text: string) {
  const anchor = document.createElement("a")
  anchor.className = "anchor"
  anchor.textContent = text
  return anchor
}

function subjects() {
  return pageHosts.snapshot().map(({ subject }) => subject)
}

function hostElements() {
  return [...document.querySelectorAll("page-host")]
}

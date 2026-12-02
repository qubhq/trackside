import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { page } from "vitest/browser"
import { browser } from "wxt/browser"

import { Credit } from "~/entrypoints/popup/credit"

const MANIFEST = {
  manifest_version: 3,
  name: "First name",
  version: "1.2.3"
} as const

let root: Root

beforeEach(() => {
  vi.spyOn(browser.runtime, "getManifest").mockReturnValue(MANIFEST)
  const container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  root.render(<Credit />)
})

afterEach(() => {
  root.unmount()
  document.body.replaceChildren()
})

test("shows the version of the extension", async () => {
  await expect
    .element(page.getByRole("paragraph"))
    .toHaveTextContent("Version 1.2.3 · Made by QubHQ · Report a problem")
})

test("links to the site of QubHQ", async () => {
  await expect
    .element(page.getByRole("link", { name: "QubHQ" }))
    .toHaveAttribute("href", "https://qubhq.com/")
})

test("opens the bug report with the version filled in", async () => {
  const link = page.getByRole("link", { name: "Report a problem" })

  await expect.element(link).toBeVisible()
  const url = new URL(link.element().getAttribute("href") ?? "")
  expect(url.origin + url.pathname).toBe(
    "https://github.com/qubhq/trackside/issues/new"
  )
  expect(Object.fromEntries(url.searchParams)).toEqual({
    template: "bug_report.yml",
    "trackside-version": "1.2.3"
  })
})

test("opens its links in a new tab", async () => {
  await expect.element(page.getByRole("link").first()).toBeVisible()
  for (const link of page.getByRole("link").elements()) {
    expect(link).toHaveAttribute("target", "_blank")
  }
})

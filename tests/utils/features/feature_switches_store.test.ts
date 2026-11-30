import { expect, test, vi } from "vitest"
import { browser } from "wxt/browser"

import { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"

test("reads the features that were never saved as they are by default", async () => {
  expect(await FeatureSwitchesStore.read()).toEqual(new FeatureSwitches())
})

test.each([
  ["swimlane_state", true],
  ["swimlane_state", false],
  ["collapse_empty_swimlanes", true],
  ["collapse_empty_swimlanes", false]
] as const)("reads the switch of %s that was saved as %s", async (id, isOn) => {
  await FeatureSwitchesStore.save(id, !isOn)

  await FeatureSwitchesStore.save(id, isOn)

  const featureSwitches = await FeatureSwitchesStore.read()
  expect(featureSwitches.isOn(id)).toBe(isOn)
})

test("leaves the other switches as they are stored", async () => {
  await FeatureSwitchesStore.save("swimlane_state", false)

  await FeatureSwitchesStore.save("linked_issue_state", false)

  expect(await FeatureSwitchesStore.read()).toEqual(
    new FeatureSwitches({ swimlane_state: false, linked_issue_state: false })
  )
})

test("stores a switch under the id of its feature", async () => {
  await FeatureSwitchesStore.save("swimlane_state", false)

  expect(await browser.storage.sync.get()).toEqual({
    feature_swimlane_state: false
  })
})

test.each([null, "false", 0, {}])(
  "reads a feature as it is by default whose switch is stored as %j",
  async (stored) => {
    await browser.storage.sync.set({
      feature_swimlane_state: stored,
      feature_collapse_empty_swimlanes: stored
    })

    expect(await FeatureSwitchesStore.read()).toEqual(new FeatureSwitches())
  }
)

test("ignores the stored switch of a feature that is not registered", async () => {
  await browser.storage.sync.set({ feature_removed: false })

  expect(await FeatureSwitchesStore.read()).toEqual(new FeatureSwitches())
})

test("emits the stored switches, then the switches after a change", async () => {
  await FeatureSwitchesStore.save("swimlane_state", false)
  const onFeatureSwitches = vi.fn()

  FeatureSwitchesStore.watch(onFeatureSwitches)
  await vi.waitFor(() =>
    expect(onFeatureSwitches).toHaveBeenLastCalledWith(
      new FeatureSwitches({ swimlane_state: false })
    )
  )
  await FeatureSwitchesStore.save("swimlane_priority", false)

  await vi.waitFor(() =>
    expect(onFeatureSwitches).toHaveBeenLastCalledWith(
      new FeatureSwitches({ swimlane_state: false, swimlane_priority: false })
    )
  )
})

test("reports switches that cannot be read and emits the switches after a change", async () => {
  const readError = new Error("The storage cannot be read.")
  vi.spyOn(browser.storage.sync, "get").mockRejectedValueOnce(readError)
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  const onFeatureSwitches = vi.fn()

  FeatureSwitchesStore.watch(onFeatureSwitches)
  await vi.waitFor(() =>
    expect(reportError).toHaveBeenCalledExactlyOnceWith(readError)
  )
  await FeatureSwitchesStore.save("swimlane_state", false)

  await vi.waitFor(() =>
    expect(onFeatureSwitches).toHaveBeenCalledExactlyOnceWith(
      new FeatureSwitches({ swimlane_state: false })
    )
  )
})

test("emits nothing when something else than a switch is stored", async () => {
  const onFeatureSwitches = vi.fn()
  FeatureSwitchesStore.watch(onFeatureSwitches)
  await vi.waitFor(() => expect(onFeatureSwitches).toHaveBeenCalledOnce())

  await browser.storage.sync.set({ not_a_switch: true })
  await FeatureSwitchesStore.save("swimlane_state", false)

  await vi.waitFor(() =>
    expect(onFeatureSwitches).toHaveBeenLastCalledWith(
      new FeatureSwitches({ swimlane_state: false })
    )
  )
  expect(onFeatureSwitches).toHaveBeenCalledTimes(2)
})

test("emits nothing after the watch ends", async () => {
  const onFeatureSwitches = vi.fn()
  const endWatch = FeatureSwitchesStore.watch(onFeatureSwitches)
  await vi.waitFor(() => expect(onFeatureSwitches).toHaveBeenCalledOnce())

  endWatch()
  await FeatureSwitchesStore.save("swimlane_state", false)

  expect(onFeatureSwitches).toHaveBeenCalledOnce()
})

test("ends the watch of a content script that lost the extension APIs", async () => {
  const onFeatureSwitches = vi.fn()
  const endWatch = FeatureSwitchesStore.watch(onFeatureSwitches)
  await vi.waitFor(() => expect(onFeatureSwitches).toHaveBeenCalledOnce())
  vi.spyOn(browser, "storage", "get").mockReturnValue(undefined!)

  expect(endWatch).not.toThrow()
})

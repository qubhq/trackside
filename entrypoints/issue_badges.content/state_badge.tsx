const STATE_CLASSES = new Map([
  ["Open", "ch-open"],
  ["In Progress", "ch-in_progress"],
  ["Code Review", "ch-blocked"],
  ["To Verify", "ch-to_verify"],
  ["Ready to Release", "ch-ready_to_release"],
  ["Rejected", "ch-rejected"]
])

export function StateBadge({ state }: { state: string }) {
  return (
    <span className={`ch-badge ${STATE_CLASSES.get(state) ?? "ch-default"}`}>
      {state}
    </span>
  )
}

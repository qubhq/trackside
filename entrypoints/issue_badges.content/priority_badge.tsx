const PRIORITY_CLASSES = new Map([
  ["Show Stopper", "ch-show-stopper"],
  ["Critical", "ch-critical"],
  ["Major", "ch-major"],
  ["Normal", "ch-normal"],
  ["Minor", "ch-minor"]
])

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span
      className={`ch-badge ${PRIORITY_CLASSES.get(priority) ?? "ch-default"}`}>
      {priority}
    </span>
  )
}

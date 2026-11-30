import type { ReactNode } from "react"

import "./error_message.css"

export function ErrorMessage({ children }: { children: ReactNode }) {
  return <span className="error-message">{children}</span>
}

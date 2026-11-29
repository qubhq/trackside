import badgeStyle from "data-text:~/youtrack/badges.css"
import type { PlasmoGetStyle } from "plasmo"

export const getStyle: PlasmoGetStyle = () => {
  const style = document.createElement("style")
  style.textContent = badgeStyle
  return style
}

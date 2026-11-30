import { BoardAddress } from "../board_address"
import { Swimlane } from "./swimlane"
import toolbarButtonCSS from "./toolbar_button.css?inline"

const TOOLBAR_BUTTONS = ".yt-agile-board__toolbar__actions"

export class BoardPage {
  readonly buttonRoot = document.createElement("div")
  private readonly buttonHost = document.createElement("swimlane-collapsing")
  private boardId: string | null = null

  constructor() {
    const styleSheet = new CSSStyleSheet()
    styleSheet.replaceSync(toolbarButtonCSS)
    const shadowRoot = this.buttonHost.attachShadow({ mode: "open" })
    shadowRoot.adoptedStyleSheets = [styleSheet]
    shadowRoot.append(this.buttonRoot)
  }

  readonly snapshot = () => this.boardId

  readonly subscribe = (onBoardChange: () => void) => {
    const pageObserver = new MutationObserver(() => {
      this.followBoard()
      onBoardChange()
    })
    pageObserver.observe(document.documentElement, {
      attributeFilter: ["class"],
      childList: true,
      subtree: true
    })
    this.followBoard()

    return () => {
      pageObserver.disconnect()
      this.buttonHost.remove()
      this.boardId = null
    }
  }

  private followBoard() {
    const board = BoardAddress.board(location.href)
    this.boardId = board ? `${location.host}/${board.boardId}` : null

    const toolbar = document.querySelector(TOOLBAR_BUTTONS)
    const isBoardShown =
      this.boardId !== null && Swimlane.onPage.some(({ isShown }) => isShown)
    if (!toolbar || !isBoardShown) this.buttonHost.remove()
    else if (this.buttonHost.parentElement !== toolbar) {
      toolbar.prepend(this.buttonHost)
    }
  }
}

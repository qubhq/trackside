export class PageStyleSheet {
  private readonly styleSheet = new CSSStyleSheet()

  constructor(css: string) {
    this.styleSheet.replaceSync(css)
  }

  apply() {
    document.adoptedStyleSheets.push(this.styleSheet)

    return () => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
        (styleSheet) => styleSheet !== this.styleSheet
      )
    }
  }
}

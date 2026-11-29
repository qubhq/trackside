export class InvalidBaseURLError extends Error {
  override readonly name = "InvalidBaseURLError"

  constructor(text: string) {
    super(`The base URL "${text}" is not an address that starts with https://`)
  }
}

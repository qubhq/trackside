export class UserResponseError extends Error {
  override readonly name = "UserResponseError"

  constructor(cause: unknown) {
    super("The response for the current user could not be read", { cause })
  }
}

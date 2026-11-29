export class UserRequestError extends Error {
  override readonly name = "UserRequestError"

  constructor(status: number) {
    super(`Request for the current user failed with status ${status}`)
  }
}

const SERVICE_ID = "first-service"
const LIFETIME_S = 3600
const MS_PER_SECOND = 1000

export class FakePageLogin {
  static signIn(accessToken: string, { expiresIn = LIFETIME_S } = {}) {
    this.storeToken(
      JSON.stringify({
        accessToken,
        expires: Math.floor(Date.now() / MS_PER_SECOND) + expiresIn,
        lifeTime: LIFETIME_S,
        scopes: [SERVICE_ID, "0-0-0-0-0"]
      })
    )
  }

  static signOut() {
    this.storeService()
    localStorage.removeItem(`${SERVICE_ID}-token`)
  }

  static storeToken(storedToken: string) {
    this.storeService()
    localStorage.setItem(`${SERVICE_ID}-token`, storedToken)
  }

  private static storeService() {
    localStorage.setItem(
      "__youtrack__",
      JSON.stringify({ url: "/hub", serviceId: SERVICE_ID })
    )
  }
}

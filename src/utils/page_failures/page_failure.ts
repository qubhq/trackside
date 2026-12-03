import * as z from "zod/mini"

export const pageFailureSchema = z.enum([
  "login_rejected",
  "token_rejected",
  "request_failed"
])

export type PageFailure = z.infer<typeof pageFailureSchema>

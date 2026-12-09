export interface TokenReply {
  access_token?: string
  error?: string
}
export interface TokenClientLike {
  requestAccessToken(): void
}
export interface GoogleLike {
  accounts: {
    oauth2: {
      initTokenClient(config: { client_id: string; scope: string; callback: (reply: TokenReply) => void }): TokenClientLike
    }
  }
}

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file'

export function googleTokenGetter(google: GoogleLike, clientId: string, scope: string, now: () => number): () => Promise<string> {
  let client: TokenClientLike | null = null
  let token = ''
  let gotAt = 0
  let waiting: { resolve: (t: string) => void; reject: (e: Error) => void } | null = null

  function onReply(reply: TokenReply): void {
    const w = waiting
    waiting = null
    if (w === null) return
    if (reply.access_token) {
      token = reply.access_token
      gotAt = now()
      w.resolve(token)
    } else {
      w.reject(new Error('Google sign-in failed: ' + (reply.error ?? 'cancelled')))
    }
  }

  return () => {
    if (clientId === '') return Promise.reject(new Error('Google sign-in is not set up yet.'))
    if (token !== '' && now() - gotAt < 3_000_000) return Promise.resolve(token)
    if (client === null) client = google.accounts.oauth2.initTokenClient({ client_id: clientId, scope, callback: onReply })
    const c = client
    return new Promise<string>((resolve, reject) => {
      waiting = { resolve, reject }
      c.requestAccessToken()
    })
  }
}

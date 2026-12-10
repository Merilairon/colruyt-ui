# Auth0 Configuration

Authentication is handled by `@auth0/auth0-spa-js` in a Single Page Application flow. The app stores tokens in `localStorage` and asks Auth0 for a fresh access token on every authenticated API call.

## Required Auth0 application settings

Create or update an Auth0 application with these values:

| Setting                              | Value                                                                                                            |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Application type                     | **Single Page Application**                                                                                      |
| Token Endpoint Authentication Method | **None**                                                                                                         |
| Allowed Callback URLs                | `https://colruyt.merilairon.com/auth/callback` (add `http://localhost:5173/auth/callback` for local development) |
| Allowed Logout URLs                  | `https://colruyt.merilairon.com` and `http://localhost:5173`                                                     |
| Allowed Web Origins                  | `https://colruyt.merilairon.com` and `http://localhost:5173`                                                     |

## Refresh tokens

To keep users logged in across browser sessions and to survive third-party cookie blocking, the app uses refresh-token rotation. Enable it in the Auth0 dashboard:

1. Open **Applications > [your SPA] > Settings**.
2. Scroll to **Refresh Token Rotation** and turn it **ON**.
3. Set **Rotation Granular Type** to **Rotating**.
4. (Recommended) Turn **Refresh Token Reuse Detection** **ON**.

## How the app uses refresh tokens

- `src/lib/auth/auth.ts` creates the Auth0 client with `useRefreshTokens: true` and `useRefreshTokensFallback: true`.
- `getAccessToken()` calls `getTokenSilently()`, which returns a cached access token when it is still valid.
- **Proactive renewal**: every time `getAccessToken()` resolves a token, it decodes the token's `exp` claim and schedules a silent `getTokenSilently({ cacheMode: 'off' })` call for ~60 seconds before that expiry. This keeps the cached access token fresh in the background so ordinary requests don't need to fall back to the reactive path below. The schedule is kicked off as soon as a session is confirmed (app load, post-login redirect) and is cancelled on `logout()`. An opaque (non-JWT) access token simply isn't scheduled — the reactive 401 path still covers it.
- **Return-to-the-site renewal**: a scheduled `setTimeout` alone isn't reliable — browsers throttle or suspend timers in a backgrounded tab, and an OS sleep pauses JS entirely. `initAuth()` also registers a `visibilitychange` and a `window focus` listener, so the moment the user actually comes back (switches back to the tab, wakes their machine, alt-tabs back) the app re-checks the token for a still-logged-in session. This also covers a fully closed-and-reopened browser: since tokens are cached in `localStorage`, `isAuthenticated()` resolves `true` from the cached session on the next visit, `getAccessToken()` is called eagerly, and Auth0's SDK transparently uses the refresh token to replace an expired cached access token — no explicit `cacheMode: 'off'` needed for that, since the SDK already detects an expired cache entry on its own.
- **Reactive fallback**: when the backend rejects a request with **401** anyway (e.g. the proactive renewal hasn't run yet, or failed), `src/lib/api/client.ts`'s `authorizedFetch()` retries once with `getAccessToken({ cacheMode: 'off' })`. This forces Auth0 to use the refresh token instead of returning a stale cached access token. Every authenticated API module (currently `src/lib/api/me.ts`) is built on this shared `authorizedFetch()` helper so new authenticated endpoints get the same rotation-and-retry behavior for free.
- **Unrecoverable session expiry**: if a silent renewal fails outright — the refresh token itself has expired, been revoked, or reuse detection tripped — for a session the app believed was active, `getAccessToken()` marks the session logged out and immediately sends the user back through `loginWithRedirect()`, with the current path passed as `appState.returnTo` so they land back where they were after logging in again. This applies regardless of which path triggered the failed renewal (proactive timer, return-to-the-site check, or the reactive 401 fallback). A visitor who was never authenticated is left alone — this only fires for a session that looked active.

## Troubleshooting

- **401 errors after the app has been idle** usually mean refresh tokens are not enabled in Auth0, or the `Allowed Web Origins` value is missing. Check both settings first.
- **“consent_required” or “login_required” errors** in the browser console are expected when a refresh token has genuinely expired or been revoked — the app already redirects the user to log in again automatically in this case (see “Unrecoverable session expiry” above); no manual handling is needed.

# Auth0 Configuration

Authentication is handled by `@auth0/auth0-spa-js` in a Single Page Application flow. The app stores tokens in `localStorage` and asks Auth0 for a fresh access token on every authenticated API call.

## Required Auth0 application settings

Create or update an Auth0 application with these values:

| Setting | Value |
| --- | --- |
| Application type | **Single Page Application** |
| Token Endpoint Authentication Method | **None** |
| Allowed Callback URLs | `https://colruyt.merilairon.com/auth/callback` (add `http://localhost:5173/auth/callback` for local development) |
| Allowed Logout URLs | `https://colruyt.merilairon.com` and `http://localhost:5173` |
| Allowed Web Origins | `https://colruyt.merilairon.com` and `http://localhost:5173` |

## Refresh tokens

To keep users logged in across browser sessions and to survive third-party cookie blocking, the app uses refresh-token rotation. Enable it in the Auth0 dashboard:

1. Open **Applications > [your SPA] > Settings**.
2. Scroll to **Refresh Token Rotation** and turn it **ON**.
3. Set **Rotation Granular Type** to **Rotating**.
4. (Recommended) Turn **Refresh Token Reuse Detection** **ON**.

## How the app uses refresh tokens

- `src/lib/auth/auth.ts` creates the Auth0 client with `useRefreshTokens: true` and `useRefreshTokensFallback: true`.
- `getAccessToken()` calls `getTokenSilently()`, which returns a cached access token when it is still valid.
- When the backend rejects a request with **401**, `src/lib/api/me.ts` retries once with `getAccessToken({ cacheMode: 'off' })`. This forces Auth0 to use the refresh token instead of returning a stale cached access token.

## Troubleshooting

- **401 errors after the app has been idle** usually mean refresh tokens are not enabled in Auth0, or the `Allowed Web Origins` value is missing. Check both settings first.
- **“consent_required” or “login_required” errors** in the browser console mean the refresh token is missing or expired and the user must log in again.

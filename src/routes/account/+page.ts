// The account page depends entirely on client-side Auth0 session state, which isn't
// available during SSR (see src/lib/auth/auth.ts - the client is only created in the browser).
export const ssr = false;

// Auth0's redirect callback only makes sense client-side (it reads window.location
// and completes the login flow using the Auth0 SPA SDK's local/session storage state).
export const ssr = false;

// Only VITE_ variables are exposed to the browser. Never put secrets here.
export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '',
  authMock: import.meta.env.DEV && import.meta.env.VITE_AUTH_MOCK === 'true',
  authHeroUrl: import.meta.env.VITE_AUTH_HERO_URL || '/auth/hero.svg',
}

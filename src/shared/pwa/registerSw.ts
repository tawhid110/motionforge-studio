/**
 * Registers the lightweight offline Service Worker strictly in production builds.
 * Uses relative './sw.js' so it scopes automatically on both root deployments and
 * GitHub Pages subpaths (e.g., https://<user>.github.io/<repo>/).
 */
export function registerProductionServiceWorker(): void {
  if (!import.meta.env.PROD) return;
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
      // Fail silently on restricted/opaque environments without blocking studio launch
    });
  });
}

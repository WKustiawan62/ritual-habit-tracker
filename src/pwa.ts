import { registerSW } from 'virtual:pwa-register';

let updateServiceWorker: ((reload?: boolean) => void) | undefined;

export function registerAppServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  updateServiceWorker = registerSW({
    immediate: true,
    onNeedRefresh() {
      window.dispatchEvent(new Event('ritual:update-available'));
    },
    onOfflineReady() {
      window.dispatchEvent(new Event('ritual:offline-ready'));
    },
  });
}

export function refreshPwa(): void {
  updateServiceWorker?.(true);
}

export function requestPersistentStorage(): void {
  if (!navigator.storage?.persist) return;
  void navigator.storage.persist().catch(() => undefined);
}

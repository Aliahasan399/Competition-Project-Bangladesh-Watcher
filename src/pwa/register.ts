import { registerSW } from 'virtual:pwa-register';

type Listener = () => void;
const needRefreshListeners = new Set<Listener>();
const offlineReadyListeners = new Set<Listener>();

let updateServiceWorker: ((reloadPage?: boolean) => Promise<void>) | null = null;

export function onNeedRefresh(listener: Listener): () => void {
  needRefreshListeners.add(listener);
  return () => needRefreshListeners.delete(listener);
}

export function onOfflineReady(listener: Listener): () => void {
  offlineReadyListeners.add(listener);
  return () => offlineReadyListeners.delete(listener);
}

export async function applyUpdate(): Promise<void> {
  if (updateServiceWorker) {
    await updateServiceWorker(true);
  } else if (typeof window !== 'undefined') {
    window.location.reload();
  }
}

export function registerAppServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!import.meta.env.PROD) return;
  updateServiceWorker = registerSW({
    immediate: true,
    onNeedRefresh() {
      for (const listener of needRefreshListeners) listener();
    },
    onOfflineReady() {
      for (const listener of offlineReadyListeners) listener();
    },
  });
}

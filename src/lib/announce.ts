type Listener = (message: string) => void;

const listeners = new Set<Listener>();

/** Politeness-only announcements for screen readers and the visible live region. */
export function announce(message: string): void {
  for (const listener of listeners) listener(message);
}

export function subscribeAnnouncements(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

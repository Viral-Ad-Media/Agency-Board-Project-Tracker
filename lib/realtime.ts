type WorkspaceListener = () => void;

type GlobalRealtimeCache = typeof globalThis & {
  __agencyBoardWorkspaceListeners?: Map<string, Set<WorkspaceListener>>;
};

const globalCache = globalThis as GlobalRealtimeCache;

function getListenerMap(): Map<string, Set<WorkspaceListener>> {
  if (!globalCache.__agencyBoardWorkspaceListeners) {
    globalCache.__agencyBoardWorkspaceListeners = new Map();
  }
  return globalCache.__agencyBoardWorkspaceListeners;
}

export function subscribeWorkspaceEvents(
  workspaceId: string,
  listener: WorkspaceListener,
): () => void {
  const map = getListenerMap();
  let listeners = map.get(workspaceId);
  if (!listeners) {
    listeners = new Set();
    map.set(workspaceId, listeners);
  }
  listeners.add(listener);

  return () => {
    const current = map.get(workspaceId);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      map.delete(workspaceId);
    }
  };
}

export function publishWorkspaceEvent(workspaceId: string): void {
  const listeners = getListenerMap().get(workspaceId);
  if (!listeners || listeners.size === 0) return;

  for (const listener of listeners) {
    try {
      listener();
    } catch (error) {
      console.warn("Workspace SSE listener error:", error);
    }
  }
}

const listeners = new Map();

/**
 * Tiny synchronous event bus. Subscribers are copied before dispatch so a
 * handler can safely unsubscribe while an event is being emitted.
 */
export const bus = {
  on(event, handler) {
    if (typeof handler !== "function") {
      throw new TypeError("bus.on: handler must be a function");
    }
    let handlers = listeners.get(event);
    if (!handlers) {
      handlers = new Set();
      listeners.set(event, handlers);
    }
    handlers.add(handler);
    return () => bus.off(event, handler);
  },

  off(event, handler) {
    const handlers = listeners.get(event);
    if (!handlers) return;
    handlers.delete(handler);
    if (handlers.size === 0) listeners.delete(event);
  },

  emit(event, payload) {
    const handlers = listeners.get(event);
    if (!handlers) return;
    for (const handler of [...handlers]) handler(payload);
  },

  clear() {
    listeners.clear();
  },
};

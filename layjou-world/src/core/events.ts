/** Minimal typed event bus. Handlers run synchronously in subscription order. */
export type Handler<T> = (payload: T) => void;

export class EventBus<Events extends Record<string, unknown>> {
  private readonly handlers = new Map<keyof Events, Set<Handler<never>>>();

  on<K extends keyof Events>(type: K, handler: Handler<Events[K]>): () => void {
    let set = this.handlers.get(type);
    if (!set) this.handlers.set(type, (set = new Set()));
    set.add(handler as Handler<never>);
    return () => this.off(type, handler);
  }

  once<K extends keyof Events>(type: K, handler: Handler<Events[K]>): () => void {
    const off = this.on(type, (payload) => {
      off();
      handler(payload);
    });
    return off;
  }

  off<K extends keyof Events>(type: K, handler: Handler<Events[K]>): void {
    this.handlers.get(type)?.delete(handler as Handler<never>);
  }

  emit<K extends keyof Events>(type: K, payload: Events[K]): void {
    const set = this.handlers.get(type);
    if (!set) return;
    for (const h of [...set]) (h as Handler<Events[K]>)(payload);
  }

  clear(): void {
    this.handlers.clear();
  }
}

/** Engine-wide events. Gameplay systems add their own entries here as they are written. */
export interface GameEvents extends Record<string, unknown> {
  'load:progress': { zone: string; loaded: number; total: number; bytesLoaded: number; bytesTotal: number };
  'load:error': { id: string; error: string };
  'zone:ready': { zone: string };
  'zone:released': { zone: string };
  'time:period': { period: 'day' | 'night'; day: number };
  'weather:changed': { state: string };
  'item:collected': { item: string; count: number; source: string };
  'item:crafted': { recipe: string; item: string };
  'npc:talk': { npc: string };
  'npc:gift': { npc: string; item: string; reaction: string };
  'quest:started': { quest: string };
  'quest:completed': { quest: string };
  'home:enter': Record<string, never>;
  'home:changed': Record<string, never>;
  'puzzle:solved': { puzzle: string };
}

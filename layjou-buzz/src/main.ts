import { BuzzGame } from './buzz/game';

declare global {
  interface Window {
    __buzz?: {
      ready: boolean;
      error?: string;
      placeholders: string[];
      missingClips: string[];
      events: string[];
      planet?: () => string | null;
      stats?: () => Record<string, number>;
      travel?: (planet: string) => Promise<{ released: number; failed: string[] }>;
      /** `anim` is the logical animation, `clip` the clip of the rig that plays for it. */
      player?: () => { mode: string; x: number; y: number; z: number; anim: string; clip: string | null; fuel: number };
      teleport?: (x: number, z: number) => void;
      /** Puts the player `height` m higher, in the air (a fall to watch). */
      lift?: (height: number) => void;
      gravity?: () => { gravity: number; jumpSpeed: number };
      place?: () => string;
      board?: () => Promise<void>;
      leave?: () => Promise<void>;
      focus?: () => string | null;
      hull?: () => { x: number; z: number; model: string } | null;
      console?: () => { x: number; z: number } | null;
      grant?: (event: string) => Promise<void>;
      trip?: (planet: string) => Promise<unknown>;
      starmap?: () => { planet: string; status: string }[];
      save?: () => unknown;
      memory?: () => number | null;
      clock?: () => { hour: number; day: number; daylight: number; period: string | null; weather: string };
      setHour?: (hour: number) => void;
      setWeather?: (state: string) => void;
      creatures?: () => { species: string; visible: boolean; x: number; z: number }[];
      aliens?: () => string[];
      music?: () => string[];
      /** D38: cues played (most recent last) and the sound ids asked of the audio system. */
      feedback?: () => string[];
      sounds?: () => string[];
      /** What really plays for a sound id (Galaxy's pack replaces the pipeline's sounds). */
      resolveSound?: (id: string) => string;
      /** Target level of a declared loop (0 = silent), null when it was never declared. */
      loopLevel?: (id: string) => number | null;
      particles?: () => number;
      bag?: () => Record<string, number>;
      albumState?: () => Record<string, { count: number }>;
      social?: () => { levels: Record<string, number>; quests: unknown; wardrobe: string[]; events: string[] };
      give?: (item: string, count: number) => boolean;
      alien?: (id: string) => { x: number; z: number } | null;
      decor?: () => { active: boolean; catalog: string[]; items: Array<{ uid: number; furniture: string; variant: number; x: number; z: number; rot: number }>; selected: number | null };
      decorTap?: (x: number, z: number) => Promise<boolean>;
      decorTool?: (tool: 'rotate' | 'color' | 'store' | 'done') => Promise<void>;
      decorPick?: (furniture: string) => void;
      look?: () => { skin: string; outfit: unknown; worn: number; available: Record<string, boolean> };
      wear?: (skin: string) => Promise<void>;
      ground?: () => string | null;
      park?: () => { rides: Array<{ id: string; x: number; z: number; restored: boolean }>; restored: string[]; scores: Record<string, { best: number; plays: number }>; cosmetics: string[]; panorama: boolean };
      minigame?: () => { minigame: string; tier: number; progress: number; mistakes: number; done: boolean } | null;
      puzzle?: () => { id: string; kind: string; solved: boolean; state: number[]; progress: { done: number; total: number }; carrying: boolean; carried: { x: number; y: number; z: number } | null; result: boolean | null; targets: Array<{ id: string; x: number; z: number }> } | null;
      pickups?: () => { key: string; item: string; x: number; z: number; available: boolean }[];
      target?: () => string | null;
      face?: (x: number, z: number) => void;
      craft?: (result: string) => boolean;
      beams?: () => number;
      party?: () => number;
      quality?: () => string;
      voice?: () => { npc: string; text: string; pitch: number; rate: number } | null;
      guide?: () => { goal: string | null; marker: boolean; arrow: boolean; hand: boolean };
      dressing?: () => { rim: number; bodies: number; shadows: number; edgeY: number } | null;
      zones?: () => { loaded: string[]; pending: number; built: number; released: number; slowest: number; instances: number; models: string[]; colliders: number; period: number; cover: number; adopted: number } | null;
    };
  }
}

const hooks: NonNullable<Window['__buzz']> = { ready: false, placeholders: [], missingClips: [], events: [] };
window.__buzz = hooks;

async function boot(): Promise<void> {
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const ui = document.getElementById('ui') as HTMLElement;
  const game = await BuzzGame.start(canvas, ui, hooks);
  game.onPlayerEvent((e) => {
    hooks.events.push(`player:${e.type}`);
    if (hooks.events.length > 400) hooks.events.splice(0, 200);
  });
  hooks.planet = () => game.streamer.planet;
  hooks.stats = () => ({ ...game.stats(), triangles: game.scene.getActiveIndices() / 3, cacheEntries: game.loader.size, assetsIndexed: game.index.size, tickMs: game.tickMs });
  hooks.travel = (id) => game.enterPlanet(id);
  hooks.player = () => {
    const s = game.player.state;
    return { mode: s.mode, x: s.pos.x, y: s.pos.y, z: s.pos.z, anim: game.player.key, clip: game.player.rig.playing, fuel: s.fuel };
  };
  hooks.teleport = (x, z) => {
    const s = game.player.state;
    s.pos.x = x;
    s.pos.z = z;
    s.pos.y = game.env.terrainHeight(x, z);
  };
  hooks.lift = (height) => {
    const s = game.player.state;
    s.pos.y += height;
    s.vel.y = 0;
    s.mode = 'air';
  };
  hooks.gravity = () => ({ gravity: game.settings.movement.gravity, jumpSpeed: game.settings.movement.jumpSpeed });
  hooks.place = () => game.place;
  hooks.board = () => game.boardShip();
  hooks.leave = () => game.leaveShip();
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('debugScene')) (window as unknown as { __scene: unknown }).__scene = game.scene;
  hooks.beams = () => game.puzzle?.litBeams ?? 0;
  hooks.party = () => game.party.count;
  hooks.quality = () => game.quality;
  hooks.voice = () => game.speech.last;
  hooks.guide = () => ({ goal: game.guide.goal?.id ?? null, marker: game.guide.markerShown, arrow: game.guide.arrowShown, hand: game.guide.handShown });
  hooks.dressing = () => (game.dressing ? { rim: game.dressing.rim, bodies: game.dressing.bodies, shadows: game.dressing.shadowCount, edgeY: game.dressing.edgeY } : null);
  hooks.zones = () => {
    const z = game.zones;
    return z ? { loaded: z.loadedIds, pending: z.pending, built: z.built, released: z.released, slowest: z.slowest, instances: z.instances, models: z.decorModels, colliders: z.colliders().length, cover: z.coverCount, adopted: z.adopted, period: game.engineSettings.world.period } : null;
  };
  hooks.focus = () => game.focus;
  hooks.hull = () => (game.hull ? { x: game.hull.spot.x, z: game.hull.spot.z, model: String((game.hull.root.metadata as { restored: boolean }).restored ? 'restored' : 'dormant') } : null);
  hooks.console = () => (game.cabin && game.place === 'ship' ? { ...game.cabin.console } : null);
  hooks.grant = (event) => game.recordEvent(event);
  hooks.trip = (planet) => game.travelTo(planet);
  hooks.starmap = () => [...document.querySelectorAll<HTMLElement>('.lb-starmap:not([hidden]) .planet')].map((b) => ({ planet: b.dataset.planet ?? '', status: b.dataset.status ?? '' }));
  hooks.save = () => game.save;
  hooks.clock = () => ({ hour: game.clock.hour, day: game.clock.day, daylight: game.clock.daylight, period: game.period, weather: game.weather.state });
  hooks.setHour = (hour) => {
    game.clock.hour = hour;
  };
  hooks.setWeather = (state) => game.setWeather(state);
  hooks.creatures = () => (game.planet?.creatures ?? []).map((n) => ({ species: String((n.metadata as { species: string }).species), visible: n.isEnabled(), x: n.position.x, z: n.position.z }));
  hooks.aliens = () => [...(game.planet?.aliens.keys() ?? [])];
  hooks.music = () => game.soundscape.active;
  hooks.feedback = () => [...game.feedback.log];
  hooks.sounds = () => [...game.audio.played];
  hooks.resolveSound = (id) => game.audio.resolve(id);
  hooks.loopLevel = (id) => game.audio.loopLevel(id);
  hooks.particles = () => game.weatherFxRate;
  hooks.bag = () => {
    const out: Record<string, number> = {};
    for (const slot of game.collection.inventory.state.slots) if (slot) out[slot.item] = (out[slot.item] ?? 0) + slot.count;
    return out;
  };
  hooks.albumState = () => game.collection.album.state;
  hooks.social = () => ({
    levels: Object.fromEntries(game.buzz.aliens.map((a) => [a.id, game.friends.friendship.level(a.id)])),
    quests: structuredClone(game.friends.quests.state),
    wardrobe: [...game.friends.wardrobe],
    events: [...game.save.events],
  });
  hooks.give = (item, count) => game.collection.inventory.add(item, count);
  hooks.decor = () => ({
    active: game.decor?.active ?? false,
    catalog: game.decor?.catalog ?? [],
    items: structuredClone(game.decor?.layout.state.items ?? []),
    selected: game.decor?.selected ?? null,
  });
  hooks.decorTap = async (x, z) => (game.decor ? game.decor.tap(x, z) : false);
  hooks.decorTool = async (tool) => game.decor?.tool(tool);
  hooks.decorPick = (id) => game.decor?.pickFurniture(id);
  hooks.look = () => ({
    skin: game.wardrobe.skin,
    outfit: game.wardrobe.accessories.current,
    worn: game.scene.meshes.filter((m) => m.name.includes('-worn-')).length,
    available: Object.fromEntries([...game.buzz.clothes, ...game.buzz.cosmetics, ...game.world.clothes].map((c) => [c.id, game.wardrobe.available(c.id)])),
  });
  hooks.wear = (skin) => game.wardrobe.wear(skin);
  hooks.ground = () => game.ground?.material.name ?? null;
  hooks.park = () => ({
    rides: (game.park?.rides ?? []).map((r) => ({ id: r.id, x: r.position[0], z: r.position[2], restored: game.playora.rides.includes(r.id) })),
    restored: [...game.playora.rides],
    scores: structuredClone(game.playora.scores),
    cosmetics: [...game.playora.cosmetics],
    panorama: game.panoramaActive,
  });
  hooks.minigame = () => {
    const c = game.minigames.current;
    return c ? { minigame: c.minigame, tier: c.tier, progress: c.game.progress, mistakes: c.game.mistakes, done: c.game.done } : null;
  };
  hooks.puzzle = () => {
    const w = game.puzzle;
    if (!w) return null;
    const r = w.run;
    return {
      id: r.puzzle.id,
      kind: r.kind,
      solved: r.solved,
      state: [...r.state],
      progress: r.progress,
      carrying: r.carrying,
      carried: w.carriedAt,
      result: w.resultShown,
      targets: w.targets().map((x) => ({ id: x.id, x: x.x, z: x.z })),
    };
  };
  hooks.alien = (id) => {
    const p = game.planet?.aliens.get(id)?.root.position;
    return p ? { x: p.x, z: p.z } : null;
  };
  hooks.pickups = () => game.pickupList();
  hooks.target = () => game.targetId;
  hooks.face = (x, z) => {
    const s = game.player.state;
    s.yaw = Math.atan2(x - s.pos.x, z - s.pos.z);
  };
  hooks.craft = (result) => {
    const r = game.collection.recipes.find((x) => x.result === result);
    return r ? game.collection.craft(r) : false;
  };
  // Chromium only (performance.memory): JS heap in MB, for the trip measurements.
  hooks.memory = () => {
    const m = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    return m ? m.usedJSHeapSize / 1048576 : null;
  };
  hooks.ready = true;
}

boot().catch((error: unknown) => {
  hooks.error = error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error);
  const status = document.querySelector('#launch-screen [role=status]');
  if (status) status.textContent = 'Oups, le chargement a échoué.';
  console.error(error);
  // A way to try again (the error itself stays in the console and in window.__buzz.error).
  const host = status?.parentElement;
  if (host && !host.querySelector('.boot-retry')) {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'boot-retry';
    retry.textContent = navigator.language.startsWith('fr') ? 'Réessayer' : 'Try again';
    retry.style.cssText = 'margin-top:10px;padding:10px 22px;border:0;border-radius:14px;background:#fff;color:#123c61;font:700 16px system-ui,sans-serif';
    retry.addEventListener('click', () => location.reload());
    host.append(retry);
  }
});

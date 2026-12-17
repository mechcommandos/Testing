import { FEEL_MOMENTS } from '../core/sound/feel';
import { NOTICE_KINDS } from '../core/notices';
import { isFloraId } from '../game/world/floraIds';
import type { Manifest } from './schemas';
import type { GameData } from './index';

export interface ReferenceIssue {
  severity: 'error' | 'warning';
  file: string;
  message: string;
}

const ASSET_PREFIXES = ['model.', 'icon.', 'audio.', 'texture.', 'ui.'];

/** Collects every string that looks like an asset id, with its JSON path. */
function collectAssetRefs(value: unknown, path: string, out: Array<[string, string]>): void {
  if (typeof value === 'string') {
    if (ASSET_PREFIXES.some((p) => value.startsWith(p))) out.push([path, value]);
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => collectAssetRefs(v, `${path}[${i}]`, out));
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) collectAssetRefs(v, `${path}.${k}`, out);
  }
}

/**
 * Cross-file validation: every asset id must exist in the manifest and every gameplay id
 * (item, npc, quest, dialogue, event) must resolve. Run in tests and at boot in dev builds.
 */
export function checkReferences(data: GameData, manifest: Manifest): ReferenceIssue[] {
  const issues: ReferenceIssue[] = [];
  const err = (file: string, message: string) => issues.push({ severity: 'error', file, message });
  const warn = (file: string, message: string) => issues.push({ severity: 'warning', file, message });
  const assets = new Map(manifest.assets.map((a) => [a.id, a]));
  // A sound id (audio.dig.ogg) is the name of a recipe of the sound engine (sound.json), not a file;
  // the .aac twin of an id is read as its .ogg name.
  const snd = data.sound;
  const sounds = new Set([...Object.keys(snd.remap), ...Object.keys(snd.scores), ...Object.keys(snd.beds)]);

  const refs: Array<[string, string]> = [];
  const { palette: _palette, ...withAssets } = data;
  collectAssetRefs(withAssets, 'data', refs);
  for (const [path, id] of refs) {
    if (id.startsWith('audio.') ? !sounds.has(id.replace(/\.aac$/, '.ogg')) : !assets.has(id)) err(path, `unknown ${id.startsWith('audio.') ? 'sound' : 'asset'} id ${id}`);
  }

  for (const a of manifest.assets)
    for (const dep of a.dependencies) if (!assets.has(dep)) err('manifest.json', `${a.id} depends on unknown ${dep}`);
  for (const [zone, ids] of Object.entries(manifest.zones))
    for (const id of ids) if (!assets.has(id)) err('manifest.json', `zone ${zone} lists unknown ${id}`);

  // sound.json (1.7): every named cue and vibration resolves.
  for (const [id, cue] of Object.entries(snd.remap)) if (!snd.cues[cue]) err('sound.json', `remap ${id}: unknown cue ${cue}`);
  for (const [zone, cue] of Object.entries({ ...snd.steps.zones, structure: snd.steps.structure, wet: snd.steps.wet })) if (!snd.cues[cue]) err('sound.json', `steps ${zone}: unknown cue ${cue}`);
  for (const [name, cue] of Object.entries(snd.cues)) if (cue.haptic && !data.controls.haptics.cues[cue.haptic]) err('sound.json', `cue ${name}: unknown haptic ${cue.haptic}`);
  for (const moment of FEEL_MOMENTS) if (!snd.feel[moment]) err('sound.json', `feel: missing moment ${moment}`);
  for (const [moment, f] of Object.entries(snd.feel)) {
    if (!(FEEL_MOMENTS as readonly string[]).includes(moment)) err('sound.json', `feel: unknown moment ${moment}`);
    if (f.cue && !snd.cues[f.cue]) err('sound.json', `feel ${moment}: unknown cue ${f.cue}`);
    if (f.haptic && !data.controls.haptics.cues[f.haptic]) err('sound.json', `feel ${moment}: unknown haptic ${f.haptic}`);
  }
  for (const [id, score] of Object.entries(snd.scores)) {
    if (!snd.music.cells[String(score.meter)] || !snd.music.endings[String(score.meter)]) err('sound.json', `score ${id}: no rhythm cells for meter ${score.meter}`);
  }

  // notices.json (1.8): every kind of message the code names is described, and its sound exists.
  for (const kind of NOTICE_KINDS) if (!data.notices.kinds[kind]) err('notices.json', `missing kind ${kind}`);
  for (const [kind, rule] of Object.entries(data.notices.kinds)) {
    if (!(NOTICE_KINDS as readonly string[]).includes(kind)) err('notices.json', `unknown kind ${kind}`);
    if (rule.feel && !snd.feel[rule.feel]) err('notices.json', `kind ${kind}: unknown moment ${rule.feel}`);
  }

  const items = new Set(data.items.map((i) => i.id));
  const npcs = new Set(data.npcs.map((n) => n.id));
  const quests = new Set(data.quests.map((q) => q.id));
  const events = new Set(data.events.map((e) => e.id));
  const dlgFr = new Set(data.dialogues.fr.map((d) => d.id));
  const dlgEn = new Set(data.dialogues.en.map((d) => d.id));

  for (const r of data.recipes) {
    for (const i of r.inputs) if (!items.has(i.item)) err('recipes.json', `${r.id}: unknown input ${i.item}`);
    if (!items.has(r.result)) err('recipes.json', `${r.id}: unknown result ${r.result}`);
  }
  for (const q of data.quests) {
    if (!npcs.has(q.giver)) err('quests.json', `${q.id}: unknown giver ${q.giver}`);
    if (q.item && !items.has(q.item)) err('quests.json', `${q.id}: unknown item ${q.item}`);
    if (!items.has(q.reward)) err('quests.json', `${q.id}: unknown reward ${q.reward}`);
    if (q.target && !npcs.has(q.target)) err('story.json', `${q.id}: unknown target ${q.target}`);
    if (q.after && !quests.has(q.after)) err('story.json', `${q.id}: unknown previous quest ${q.after}`);
    if (q.after && data.quests.find((p) => p.id === q.after)?.giver !== q.giver) err('story.json', `${q.id}: the previous quest ${q.after} has another giver`);
  }
  // Story content: chatter speakers, habitats and rides refer to real ids.
  for (const npc of Object.keys(data.story.chatter)) if (!npcs.has(npc)) err('story.json', `chatter: unknown npc ${npc}`);
  const fishIds = new Set(data.fish.map((f) => f.id));
  const bugIds = new Set(data.bugs.map((b) => b.id));
  for (const id of Object.keys(data.story.habitats.fish)) if (!fishIds.has(id)) err('story.json', `habitats: unknown fish ${id}`);
  for (const id of Object.keys(data.story.habitats.bugs)) if (!bugIds.has(id)) err('story.json', `habitats: unknown butterfly ${id}`);
  for (const [npc, gifts] of Object.entries(data.story.friendGifts)) {
    if (!npcs.has(npc)) err('story.json', `friendGifts: unknown npc ${npc}`);
    for (const g of gifts) if (!items.has(g)) err('story.json', `friendGifts.${npc}: unknown item ${g}`);
  }
  for (const [season, f] of Object.entries(data.story.festivals)) if (!items.has(f.item)) err('story.json', `festivals.${season}: unknown item ${f.item}`);
  for (const p of data.story.surprise.items) if (!items.has(p.item)) err('story.json', `surprise: unknown item ${p.item}`);
  for (const c of data.story.surprise.colors) if (!data.palette[c]) err('story.json', `surprise: palette color ${c} does not exist`);
  const rideIds = new Set(data.parkRestoration.map((r) => r.id));
  for (const [id, def] of Object.entries(data.story.rides)) {
    if (!rideIds.has(id)) err('story.json', `rides: unknown ride ${id}`);
    for (const p of def.prizes ?? []) if (!items.has(p.item)) err('story.json', `rides.${id}: unknown prize ${p.item}`);
  }
  for (const n of data.npcs) {
    for (const g of n.favoriteGifts) if (!items.has(g)) err('npcs.json', `${n.id}: unknown gift ${g}`);
    if (!dlgFr.has(n.dialogue) || !dlgEn.has(n.dialogue)) err('npcs.json', `${n.id}: dialogue ${n.dialogue} missing in fr or en`);
  }
  for (const e of data.events) {
    if (!quests.has(e.quest)) err('events.json', `${e.id}: unknown quest ${e.quest}`);
    if (!dlgFr.has(e.dialogue)) err('events.json', `${e.id}: unknown dialogue ${e.dialogue}`);
  }
  // Store catalogue (accessory packs only): every unlocked id exists.
  const known: Record<string, Set<string>> = {
    furniture: new Set(data.furniture.map((f) => f.id)),
    clothes: new Set(data.clothes.map((c) => c.id)),
    skins: new Set(data.skins.map((s) => s.id)),
  };
  for (const p of data.store.products)
    for (const [kind, set] of Object.entries(known))
      for (const id of (p.unlocks as Record<string, string[] | undefined>)[kind] ?? []) if (!set.has(id)) err('store.json', `${p.id}: unknown ${kind} ${id}`);
  for (const id of dlgFr) if (!dlgEn.has(id)) err('dialogues/en.json', `missing translation ${id}`);
  for (const id of dlgEn) if (!dlgFr.has(id)) err('dialogues/fr.json', `missing translation ${id}`);
  for (const lang of ['fr', 'en'] as const)
    for (const d of data.dialogues[lang]) if (!npcs.has(d.speaker)) err(`dialogues/${lang}.json`, `${d.id}: unknown speaker ${d.speaker}`);

  for (const zone of Object.values(data.zones)) {
    const file = `zones/${zone.id}.json`;
    for (const t of zone.triggers) if (!events.has(t.event)) err(file, `unknown event ${t.event}`);
    for (const n of zone.npcs) if (!npcs.has(n.npc)) err(file, `unknown npc ${n.npc}`);
    const preload = new Set(manifest.zones[zone.id] ?? []);
    for (const p of [...zone.props, ...zone.npcs, ...zone.pointsOfInterest])
      if (!preload.has(p.model)) warn(file, `${p.model} is not in the manifest preload list of ${zone.id}`);
    for (const ch of zone.splatChannels)
      if (!data.engine.terrain.channels[ch]) err('engine.json', `no look for splat channel ${ch}`);
  }

  const chars = new Map(data.characters.map((c) => [c.id, c]));
  for (const n of data.npcs) {
    const c = chars.get(n.id);
    if (!c) warn('npcs.json', `${n.id} absent from design/characters.json`);
    else if (c.name !== n.name || c.biome !== n.biome) warn('npcs.json', `${n.id} differs from design/characters.json`);
  }
  const { channels, shoreline } = data.engine.terrain;
  const colors = [shoreline.wet, shoreline.foam, ...Object.values(channels).flatMap((c) => [c.base, c.shade, c.accent])];
  for (const color of colors) if (!data.palette[color]) err('engine.json', `palette color ${color} does not exist`);
  for (const [zoneId, ids] of Object.entries(data.engine.climbable)) {
    const pois = new Set(data.zones[zoneId as keyof GameData['zones']].pointsOfInterest.map((p) => p.id));
    for (const id of ids) if (!pois.has(id)) err('engine.json', `climbable ${id} is not a point of interest of ${zoneId}`);
  }
  if (!assets.has(data.engine.player.model)) err('engine.json', `unknown player model ${data.engine.player.model}`);
  if (!data.skins.some((s) => s.id === data.engine.player.defaultSkin)) err('engine.json', `default skin ${data.engine.player.defaultSkin} is not in player-skins.json`);

  // gameplay.json (step 4)
  const g = data.gameplay;
  for (const crop of Object.keys(g.gardens.crops)) if (!data.items.some((it) => it.id === crop)) err('gameplay.json', `garden crop ${crop} is not an item`);
  const kind = new Map(data.items.map((i) => [i.id, i.kind]));
  const recipes = new Set(data.recipes.map((r) => r.id));
  for (const s of g.startInventory) if (!items.has(s.item)) err('gameplay.json', `start item ${s.item} does not exist`);
  for (const [tool, t] of Object.entries(g.tools)) {
    if (kind.get(tool) !== 'tool') err('gameplay.json', `${tool} is not a tool item`);
    if (t.loot && !g.loot[t.loot]) err('gameplay.json', `${tool}: unknown loot table ${t.loot}`);
  }
  for (const [table, entries] of Object.entries(g.loot))
    for (const e of entries) if (!items.has(e.item)) err('gameplay.json', `loot ${table}: unknown item ${e.item}`);
  for (const [station, st] of Object.entries(g.stations)) {
    if (kind.get(station) !== 'tool') err('gameplay.json', `station ${station} is not a tool item`);
    for (const r of st.recipes) if (!recipes.has(r)) err('gameplay.json', `station ${station}: unknown recipe ${r}`);
  }
  for (const [zoneId, list] of Object.entries(g.stationPlacements)) {
    const pois = new Set(data.zones[zoneId as keyof GameData['zones']].pointsOfInterest.map((p) => p.id));
    for (const p of list) {
      if (!g.stations[p.station]) err('gameplay.json', `${zoneId}: unknown station ${p.station}`);
      if (!pois.has(p.poi)) err('gameplay.json', `${zoneId}: ${p.poi} is not a point of interest`);
    }
  }
  if (!data.cabins.some((c) => c.id === g.home.cabin)) err('gameplay.json', `home cabin ${g.home.cabin} does not exist`);
  // Step 8b: seasonal weather odds only name real weather states.
  for (const [season, look] of Object.entries(g.seasons.looks))
    for (const w of Object.keys(look.weather)) if (!data.engine.weather.states[w]) err('gameplay.json', `season ${season}: unknown weather ${w}`);
  if (g.npcRoutine.wakeHour >= g.npcRoutine.sleepHour) err('gameplay.json', 'npcRoutine: wakeHour must come before sleepHour');
  if (g.visitors.fromHour >= g.visitors.toHour) err('gameplay.json', 'visitors: fromHour must come before toHour');
  if (!assets.has(g.travel.sign)) err('gameplay.json', `unknown travel sign model ${g.travel.sign}`);
  for (const z of g.travel.order) {
    const hasSign = data.zones[z].props.some((p) => p.model === g.travel.sign);
    if (!hasSign && !g.travel.signs[z]) err('gameplay.json', `travel: zone ${z} has no trail sign and no signs.${z} position`);
  }
  for (const [zoneId, rules] of Object.entries(data.engine.vegetation.zones))
    for (const r of rules ?? []) for (const m of r.models) if (m.startsWith('proc.') && !isFloraId(m)) err('engine.json', `vegetation ${zoneId}: unknown procedural plant ${m}`);
  // Archipelago: every zone on the grid, links between side-by-side islands, palette colors.
  const w = data.engine.world;
  const cells = w.cells as Record<string, readonly [number, number] | undefined>;
  for (const z of Object.keys(data.zones)) if (!cells[z]) err('engine.json', `world: zone ${z} has no grid cell`);
  for (const [a, b] of w.links) {
    const ca = cells[a];
    const cb = cells[b];
    if (!ca || !cb) err('engine.json', `world link ${a}-${b}: unknown zone`);
    else if (Math.abs(ca[0] - cb[0]) + Math.abs(ca[1] - cb[1]) !== 1) err('engine.json', `world link ${a}-${b}: islands are not side by side`);
  }
  const bc = w.bridge.colors;
  const r = data.engine.terrain.realism;
  const tints = [...bc.planks, bc.posts, bc.rope, ...bc.flags, r.cliff, r.cliffShade, r.warm, r.cool, r.snow, r.deep, r.haze, r.underwaterHaze, g.underwater.colors.shallow, g.underwater.colors.bright];
  for (const zr of Object.values(r.zones)) tints.push(...[zr?.cliff, zr?.cliffShade, zr?.warm, zr?.cool].filter((c): c is string => !!c));
  for (const c of tints) if (!data.palette[c]) err('engine.json', `palette color ${c} does not exist`);
  const rides = new Set(data.parkRestoration.map((r) => r.id));
  for (const [ride, r] of Object.entries(g.park.rides)) {
    if (!rides.has(ride)) err('gameplay.json', `park ride ${ride} is not in park-restoration.json`);
    for (const n of r.needs) if (!items.has(n.item)) err('gameplay.json', `park ride ${ride}: unknown item ${n.item}`);
  }
  for (const ride of rides) if (!g.park.rides[ride]) err('gameplay.json', `park ride ${ride} has no repair cost`);
  if (!items.has(g.park.reward.item)) err('gameplay.json', `park reward ${g.park.reward.item} does not exist`);
  for (const f of Object.keys(g.fishing.weights)) if (!fishIds.has(f)) err('gameplay.json', `fishing weight for unknown fish ${f}`);
  for (const f of data.fish) if (kind.get(f.id) !== 'fish') err('fish.json', `${f.id} has no fish item`);
  for (const b of data.bugs) if (kind.get(b.id) !== 'butterfly') err('bugs.json', `${b.id} has no butterfly item`);
  for (const st of g.cooking.stations) if (kind.get(st) !== 'tool') err('gameplay.json', `cooking station ${st} is not a tool item`);
  return issues;
}

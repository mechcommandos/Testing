import type { AudioSystem } from '../core/audio';
import type { ManifestIndex } from '../core/manifest';
import { getLang, t } from '../core/i18n';
import type { GameData } from '../data/index';
import type { Npc } from '../data/schemas';
import type { InputManager } from '../game/input/input';
import type { Inventory } from '../game/items/inventory';
import type { CharacterRig } from '../game/player/rig';
import type { Screen } from '../game/social/conversation';
import { Friendship } from '../game/social/friendship';
import { DialogueBox } from '../ui/dialogueUi';
import type { ItemsHud } from '../ui/itemsUi';
import type { BuzzData } from './data';
import { worldItems } from './items';
import type { BuzzSave } from './save';
import { gesturePuzzle } from './puzzles';
import { BuzzQuestLog, alienLine, eventsOnQuests, plantEvent, stepKey } from './social';

/**
 * The aliens: conversations (pipeline lines by friendship tier, D4), presents, and the quests in
 * three gestures. World's Friendship and DialogueBox do the bookkeeping and the UI.
 */
export class Friends {
  readonly friendship: Friendship;
  readonly quests: BuzzQuestLog;
  readonly talks: Record<string, number>;
  readonly wardrobe: string[];
  private readonly box: DialogueBox;
  private current: { npc: string; rig: CharacterRig | null } | null = null;
  onChange: () => void = () => undefined;
  /** Story events to record (planet unlocks, ship repair). */
  onEvent: (event: string) => void = () => undefined;
  /** Something to celebrate: a new heart, a quest done, a present loved (D25). */
  onParty: (kind: 'small' | 'big', badge: string) => void = () => undefined;
  /** A line to read aloud, and the end of the talk (D26). */
  onSpeak: (npc: string, text: string) => void = () => undefined;
  onQuiet: () => void = () => undefined;
  day = 1;

  constructor(
    host: HTMLElement,
    world: GameData,
    private readonly buzz: BuzzData,
    private readonly index: ManifestIndex,
    input: InputManager,
    private readonly audio: AudioSystem,
    private readonly inventory: Inventory,
    private readonly hud: ItemsHud,
    save: BuzzSave,
  ) {
    // D17: an alien without `favoriteGifts` loves its quest item (as all the others in the data do).
    const favorites = Object.fromEntries(
      buzz.aliens.map((a) => {
        const own = 'favoriteGifts' in a && a.favoriteGifts ? a.favoriteGifts : [];
        const questItem = buzz.quests.find((q) => q.id === a.quest)?.item;
        return [a.id, own.length ? own : questItem ? [questItem] : []];
      }),
    );
    this.friendship = new Friendship(world.gameplay.social, worldItems(buzz), favorites, save.friendship ? structuredClone(save.friendship) : undefined);
    this.quests = new BuzzQuestLog(buzz, save.quests);
    this.talks = { ...(save.talks ?? {}) };
    this.wardrobe = [...(save.wardrobe ?? [])];
    this.box = new DialogueBox(host, world.ui, index, input, worldItems(buzz));
    this.box.onChoice = (id) => this.choose(id);
    this.box.onGift = (item) => this.gift(item);
    this.box.onSpeak = (npc, text) => this.onSpeak(npc, text);
    this.box.onClose = () => {
      this.onQuiet();
      this.current?.rig?.play('idle');
      this.current = null;
    };
  }

  /** Whether a planet puzzle is solved (D21); set by the game. */
  solved: (puzzle: string) => boolean = () => true;

  /** Ends the conversation (Android back button). */
  close(): void {
    this.box.close();
  }

  get isOpen(): boolean {
    return this.box.isOpen;
  }

  /** The alien being talked to (the camera frames both faces). */
  get speaking(): { npc: string; rig: CharacterRig | null } | null {
    return this.box.isOpen ? this.current : null;
  }

  snapshot(): Pick<BuzzSave, 'friendship' | 'quests' | 'talks' | 'wardrobe'> {
    return { friendship: structuredClone(this.friendship.state), quests: structuredClone(this.quests.state), talks: { ...this.talks }, wardrobe: [...this.wardrobe] };
  }

  private npc(id: string): Npc {
    const a = this.buzz.aliens.find((x) => x.id === id);
    if (!a) throw new Error(`Unknown alien ${id}`);
    return { id: a.id, name: a.name, icon: a.icon } as Npc;
  }

  private voice(npc: string): void {
    const sound = this.buzz.aliens.find((a) => a.id === npc)?.sound;
    if (sound && this.index.has(sound)) this.audio.play(sound);
  }

  /** Starts a conversation: daily friendship points, the alien's quest starts on first meeting. */
  talk(npc: string, rig: CharacterRig | null): void {
    this.current = { npc, rig };
    const up = this.friendship.talk(npc, this.day);
    const quest = this.quests.questOf(npc);
    if (quest) this.quests.start(quest);
    this.talks[npc] = (this.talks[npc] ?? 0) + 1;
    if (rig && !rig.play('happy')) rig.play('idle');
    this.voice(npc);
    if (up > 0) {
      this.hud.toast(t('friend.up', { name: this.npc(npc).name }));
      this.onParty('big', '♥');
    }
    this.onChange();
    this.show();
  }

  /** The current screen: the alien's line, then the quest state and the choices. */
  screen(npc: string): Screen {
    const level = this.friendship.level(npc);
    const line = alienLine(this.buzz, getLang() === 'en' ? 'en' : 'fr', npc, level, (this.talks[npc] ?? 1) - 1);
    const screen: Screen = { lines: line ? [{ key: null, text: line.text }] : [], choices: [] };
    const quest = this.quests.questOf(npc);
    if (quest) {
      const q = this.quests.get(quest);
      const status = this.quests.status(quest, (item, count) => this.inventory.has(item, count));
      const item = `item.${q.item}`;
      if (status === 'active' || status === 'ready') screen.want = { item: q.item, count: q.quantity, have: Math.min(q.quantity, this.inventory.count(q.item)) };
      if (status === 'active') screen.lines.push({ key: 'talk.questProgress', params: { count: q.quantity - this.inventory.count(q.item), item } });
      else if (status === 'ready') {
        screen.lines.push({ key: 'talk.questReady', params: { count: q.quantity, item } });
        screen.choices.push({ id: 'give', key: 'choice.give', params: { count: q.quantity, item }, quest });
      } else if (status === 'gestures') {
        const n = this.quests.nextGesture(quest) ?? 0;
        const puzzle = gesturePuzzle(q, n);
        // D21: the gesture of a planet puzzle waits until it is solved in the world.
        if (puzzle && !this.solved(puzzle)) screen.lines.push({ key: `puzzle.${puzzle}.hint` });
        else {
          screen.lines.push({ key: 'talk.buzz.together', params: { n: n + 1 } });
          screen.choices.push({ id: 'gesture', key: stepKey(q.steps[n]!), quest });
        }
      } else if (status === 'done') screen.lines.push({ key: 'talk.questDone' });
    }
    screen.choices.push({ id: 'gift', key: 'choice.gift' }, { id: 'bye', key: 'choice.bye' });
    return screen;
  }

  private show(): void {
    if (!this.current) return;
    const npc = this.current.npc;
    this.box.show(this.npc(npc), this.friendship.level(npc), this.screen(npc));
  }

  private choose(id: string): void {
    const cur = this.current;
    if (!cur) return;
    const quest = this.quests.questOf(cur.npc);
    if (id === 'bye') return this.box.close();
    if (id === 'gift') {
      const owned = new Map<string, number>();
      for (const s of this.inventory.state.slots) if (s) owned.set(s.item, (owned.get(s.item) ?? 0) + s.count);
      this.box.pickGift(this.npc(cur.npc), this.friendship.level(cur.npc), [...owned].map(([item, count]) => ({ item, count })), () => this.show());
      return;
    }
    if (id === 'give' && quest) {
      const q = this.quests.get(quest);
      if (!this.inventory.has(q.item, q.quantity)) return this.show();
      this.inventory.remove(q.item, q.quantity);
      this.quests.handIn(quest);
      this.hud.toast(t('quest.handedIn', { item: t(`item.${q.item}`) }), q.item);
      this.onParty('small', '★');
    } else if (id === 'gesture' && quest) {
      const puzzle = gesturePuzzle(this.quests.get(quest), this.quests.nextGesture(quest) ?? 0);
      if (puzzle && !this.solved(puzzle)) return this.show();
      if (cur.rig && !cur.rig.play('dance')) cur.rig.play('happy');
      this.voice(cur.npc);
      if (this.quests.gesture(quest)) this.finish(quest, cur.npc);
    }
    this.onChange();
    this.show();
  }

  /** Third gesture done: reward (item, or a wearable for the wardrobe), friendship, story events. */
  private finish(quest: string, npc: string): void {
    const q = this.quests.get(quest);
    const isItem = this.buzz.items.some((i) => i.id === q.reward);
    if (isItem) this.inventory.add(q.reward, 1);
    else if (!this.wardrobe.includes(q.reward)) this.wardrobe.push(q.reward);
    const up = this.friendship.questDone(npc);
    this.hud.toast(t('quest.done', { quest: t(`quest.${quest}`) }), isItem ? q.reward : undefined);
    this.onParty('big', '★');
    if (up > 0) this.hud.toast(t('friend.up', { name: this.npc(npc).name }));
    for (const e of eventsOnQuests(this.buzz, this.quests.state.done)) this.onEvent(e);
  }

  private gift(item: string): void {
    const cur = this.current;
    if (!cur) return;
    const r = this.friendship.gift(cur.npc, item, this.day);
    if (r.reaction !== 'already') this.inventory.remove(item, 1);
    if (r.reaction === 'favorite') cur.rig?.play('dance');
    if (r.levelUp > 0) {
      this.hud.toast(t('friend.up', { name: this.npc(cur.npc).name }));
      this.onParty('big', '♥');
    } else if (r.reaction !== 'already') this.onParty('small', '♥');
    this.onChange();
    this.box.say(this.npc(cur.npc), this.friendship.level(cur.npc), { key: `talk.gift.${r.reaction}`, params: { item: `item.${item}` } }, () => this.show());
  }

  /** A star-seed in the bag that can be planted in the cabin pot now (its quests are done). */
  plantable(events: readonly string[]): { item: string; event: string } | null {
    for (const s of this.inventory.state.slots) {
      if (!s) continue;
      const event = plantEvent(this.buzz, s.item, this.quests.state.done);
      if (event && !events.includes(event)) return { item: s.item, event };
    }
    return null;
  }

  plant(events: readonly string[]): string | null {
    const p = this.plantable(events);
    if (!p) return null;
    this.inventory.remove(p.item, 1);
    this.hud.toast(t('plant.done', { item: t(`item.${p.item}`) }), p.item);
    this.onEvent(p.event);
    this.onChange();
    return p.event;
  }
}

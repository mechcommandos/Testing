import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import type { AudioSystem } from '../core/audio';
import type { AssetLoader } from '../core/loader';
import type { ManifestIndex } from '../core/manifest';
import type { Interface, Garment, PlayerSkin } from '../data/schemas';
import type { InputManager } from '../game/input/input';
import { Accessories, ACCESSORY_SLOTS, NO_ACCESSORIES, type Outfit } from '../game/player/accessories';
import type { CharacterRig } from '../game/player/rig';
import { WardrobePanel } from '../ui/wardrobeUi';
import type { BuzzData } from './data';

/**
 * Pure: the space wear of clothes.json in World's garment shape. Icons follow the pipeline's
 * `icon_<pack>_<model>` naming and are kept only when the manifest has them (else the item icon).
 */
export function spaceGarments(data: BuzzData, has: (id: string) => boolean, fallbackIcon: string): Garment[] {
  return data.clothes.map((c) => {
    const icon = ['prairie', 'space'].map((p) => `icon_${p}_${c.model}`).find(has) ?? fallbackIcon;
    return { id: c.id, socket: c.socket, offset: c.offset, dyeAttribute: 'COLOR_0', model: c.model, icon, sound: 'audio_space_collect' } as Garment;
  });
}

/** Garments a quest gives (its reward is the garment's model): locked until the quest is done (D18). */
export function questGarments(data: BuzzData): Map<string, string> {
  const out = new Map<string, string>();
  for (const q of data.quests) {
    const g = data.clothes.find((c) => c.model === q.reward);
    if (g) out.set(g.id, q.reward);
  }
  return out;
}

/** The player's look: one of the 6 skins (wardrobe.json) and dyed space wear (clothes.json). */
export class SpaceWardrobe {
  readonly panel: WardrobePanel;
  readonly accessories: Accessories;
  readonly skins: PlayerSkin[];
  private readonly rewards: Map<string, string>;
  skin: string;
  outfit: Outfit;
  /** Wearables won by quests (models), from the save. */
  unlocked: () => readonly string[] = () => [];
  /** Swaps the player model; the game owns the rig. */
  onSkin: (skin: string, model: string) => Promise<CharacterRig | null> = async () => null;
  onChange: () => void = () => undefined;

  constructor(
    host: HTMLElement,
    ui: Interface,
    private readonly manifest: ManifestIndex,
    input: InputManager,
    data: BuzzData,
    loader: AssetLoader,
    material: ShaderMaterial,
    dyes: readonly string[],
    private readonly audio: AudioSystem,
    saved: { skin?: string; outfit?: Outfit },
  ) {
    this.skins = data.wardrobe.filter((s) => manifest.has(s.model) && manifest.has(s.icon)).map((s) => ({ ...s }));
    const garments = spaceGarments(data, (id) => manifest.has(id), data.quests[0]?.icon ?? '');
    this.rewards = questGarments(data);
    this.accessories = new Accessories(new Map(garments.map((g) => [g.id, g])), (m) => loader.model(m), material);
    this.panel = new WardrobePanel(host, ui, manifest, input, this.skins, garments.filter((g) => manifest.has(g.model)), dyes);
    this.skin = saved.skin && this.skins.some((s) => s.id === saved.skin) ? saved.skin : data.pilot.defaultSkin;
    this.outfit = this.allowed(saved.outfit ?? NO_ACCESSORIES);
    this.panel.current = this.skin;
    this.panel.outfit = this.outfit;
    this.panel.available = (id) => this.available(id);
    this.panel.onAccessories = (next) => {
      this.outfit = this.allowed(next);
      this.panel.outfit = this.outfit;
      this.sound();
      void this.accessories.apply(this.outfit).then(() => this.onChange());
    };
    this.panel.onLocked = () => undefined;
    this.panel.onWear = (id) => {
      this.sound();
      void this.wear(id);
    };
  }

  available(garment: string): boolean {
    const reward = this.rewards.get(garment);
    return !reward || this.unlocked().includes(reward);
  }

  private allowed(o: Outfit): Outfit {
    return Object.fromEntries(ACCESSORY_SLOTS.map((slot) => [slot, o[slot] && this.available(o[slot].id) ? o[slot] : null])) as Outfit;
  }

  private sound(): void {
    if (this.manifest.has('audio_space_collect')) this.audio.play('audio_space_collect', 0.6);
  }

  modelOf(skin: string): string | null {
    return this.skins.find((s) => s.id === skin)?.model ?? null;
  }

  private wearing: Promise<void> = Promise.resolve();

  /** Changes the skin: the game swaps the rig, the accessories move to the new one. */
  wear(skin: string): Promise<void> {
    this.wearing = this.wearing
      .then(async () => {
        const model = this.modelOf(skin);
        if (skin === this.skin || !model) return;
        const rig = await this.onSkin(skin, model);
        if (!rig) return;
        await this.accessories.attach(rig);
        this.skin = skin;
        this.panel.current = skin;
        this.onChange();
      })
      .catch((e: unknown) => console.warn('wardrobe', e));
    return this.wearing;
  }

  /** First rig: wears the saved accessories. */
  async dress(rig: CharacterRig): Promise<void> {
    await this.accessories.attach(rig);
    await this.accessories.apply(this.outfit);
  }

  open(): void {
    this.panel.outfit = this.outfit;
    this.panel.open();
  }
}

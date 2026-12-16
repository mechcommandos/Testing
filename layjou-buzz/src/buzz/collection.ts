import type { ManifestIndex } from '../core/manifest';
import type { AudioSystem } from '../core/audio';
import { t } from '../core/i18n';
import type { GameData } from '../data/index';
import type { Recipe } from '../data/schemas';
import type { InputManager } from '../game/input/input';
import { Inventory } from '../game/items/inventory';
import { craft } from '../game/items/crafting';
import { Respawns } from '../game/items/respawn';
import { CraftPanel, InventoryPanel, ItemsHud } from '../ui/itemsUi';
import { SpeciesAlbum } from './album';
import { SpeciesAlbumPanel } from './albumUi';
import type { BuzzData } from './data';
import { planetPickups, worldItems, worldRecipes, type PickupSpot } from './items';
import type { BuzzSave } from './save';

/**
 * Everything the player gathers: the bag (World inventory), pickups with respawn, the workshop
 * (World crafting on the Buzz recipes) and the album of observed species. UI comes from World.
 */
export class Collection {
  readonly inventory: Inventory;
  readonly respawns: Respawns;
  readonly album: SpeciesAlbum;
  readonly hud: ItemsHud;
  readonly recipes: Recipe[];
  private readonly bag: InventoryPanel;
  private readonly workshop: CraftPanel;
  private readonly albumPanel: SpeciesAlbumPanel;
  /** Called after every change worth saving. */
  onChange: () => void = () => undefined;
  /** Indexes every pack manifest so icons from other planets resolve (icons only, nothing loaded). */
  indexPacks: () => Promise<void> = async () => undefined;

  constructor(
    host: HTMLElement,
    world: GameData,
    private readonly buzz: BuzzData,
    private readonly index: ManifestIndex,
    input: InputManager,
    private readonly audio: AudioSystem,
    save: BuzzSave,
    /** buzz-engine.json pickups.respawnHours (D16). */
    private readonly respawnHours: number,
  ) {
    const items = worldItems(buzz);
    this.inventory = new Inventory(world.gameplay.inventory, items, save.inventory ? structuredClone(save.inventory) : undefined);
    this.respawns = new Respawns({ ...(save.taken ?? {}) });
    this.album = new SpeciesAlbum(save.album ?? {});
    this.recipes = worldRecipes(buzz);
    this.hud = new ItemsHud(host, items, index);
    this.bag = new InventoryPanel(host, world.ui, index, input, items, this.inventory);
    this.workshop = new CraftPanel(host, world.ui, index, input, items, this.inventory);
    this.albumPanel = new SpeciesAlbumPanel(host, world.ui, index, input, buzz, this.album);
    this.workshop.onCraft = (r) => this.craft(r);
    this.hud.onBag = () => void this.openBag();
    this.hud.onAlbum = () => void this.openAlbum();
    this.hud.setTools([], null, true);
  }

  /** The bag is full, or a recipe misses something. */
  onRefused: () => void = () => undefined;
  onCrafted: () => void = () => undefined;

  /** Closes the bag, the workshop or the album (Android back button). */
  closeAll(): void {
    this.bag.close();
    this.workshop.close();
    this.albumPanel.close();
  }

  get anyOpen(): boolean {
    return this.bag.isOpen || this.workshop.isOpen || this.albumPanel.isOpen;
  }

  /** Save fields of the collection. */
  snapshot(): Pick<BuzzSave, 'inventory' | 'taken' | 'album'> {
    return { inventory: structuredClone(this.inventory.state), taken: { ...this.respawns.taken }, album: structuredClone(this.album.state) };
  }

  pickups(planet: string): PickupSpot[] {
    return planetPickups(this.buzz, planet);
  }

  available(spot: PickupSpot, nowHours: number): boolean {
    return this.respawns.available(spot.key, nowHours, this.respawnHours);
  }

  /** Picks an item up; false when the bag is full (the prop stays). */
  pickUp(spot: PickupSpot, nowHours: number): boolean {
    if (!this.inventory.add(spot.item, 1)) {
      this.hud.toast(t('craft.full'));
      this.onRefused();
      return false;
    }
    this.respawns.take(spot.key, nowHours);
    this.hud.toast(t('toast.got', { count: 1, item: t(`item.${spot.item}`) }), spot.item);
    this.play(this.buzz.items.find((i) => i.id === spot.item)?.sound);
    this.onChange();
    return true;
  }

  /** Keys whose respawn delay has elapsed (they come back on the planet). */
  due(nowHours: number): string[] {
    return this.respawns.due(nowHours, () => this.respawnHours);
  }

  /** Observing a creature fills its album page (no capture: the animal stays where it is). */
  observe(species: string, day: number): boolean {
    const creature = this.buzz.creatures.find((c) => c.id === species);
    const isNew = this.album.observe(species, day);
    const name = creature?.name ?? species;
    this.hud.toast(isNew ? t('album.newSpecies', { name }) : t('album.seenAgain', { name }));
    this.onChange();
    return isNew;
  }

  craft(recipe: Recipe): boolean {
    const result = craft(recipe, this.inventory);
    if (!result.ok) {
      this.hud.toast(t(result.reason === 'full' ? 'craft.full' : 'craft.missing'));
      this.onRefused();
      return false;
    }
    this.hud.toast(t('craft.done', { item: t(`item.${recipe.result}`) }), recipe.result);
    this.play(recipe.sound);
    this.onCrafted();
    this.onChange();
    return true;
  }

  async openBag(): Promise<void> {
    if (this.anyOpen) return;
    await this.indexPacks();
    this.bag.open();
  }

  async openWorkshop(): Promise<void> {
    if (this.anyOpen) return;
    await this.indexPacks();
    this.workshop.open(this.recipes);
  }

  async openAlbum(): Promise<void> {
    if (this.anyOpen) return;
    await this.indexPacks();
    this.albumPanel.open();
  }

  private play(id: string | undefined): void {
    if (id && this.index.has(id)) this.audio.play(id);
  }
}

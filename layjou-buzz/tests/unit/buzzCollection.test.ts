import { describe, expect, it } from 'vitest';
import { loadBuzzData } from '../../src/buzz/data';
import { pickupModels, planetPickups, worldItems, worldRecipes } from '../../src/buzz/items';
import { SpeciesAlbum } from '../../src/buzz/album';
import { BuzzSaveV1, newBuzzSave } from '../../src/buzz/save';
import { Inventory } from '../../src/game/items/inventory';
import { craft } from '../../src/game/items/crafting';
import { Respawns } from '../../src/game/items/respawn';
import { loadGameData } from '../../src/data/index';
import fr from '../../src/i18n/ui.fr.json';
import en from '../../src/i18n/ui.en.json';

const data = loadBuzzData();
const world = loadGameData();

describe('Buzz items and pickups', () => {
  it('shared models (the star-seeds) are never pickups', () => {
    const models = pickupModels(data);
    expect(models.has('prop_space_bud')).toBe(false);
    expect(models.get('prop_space_dewpool')).toBe('item_space_dew');
  });

  it('Pastelia has dew and cushion pickups at its props', () => {
    const spots = planetPickups(data, 'planet_pastelia');
    expect(new Set(spots.map((s) => s.item))).toEqual(new Set(['item_space_dew', 'item_space_cushion']));
    for (const s of spots) expect(s.key).toMatch(/^planet_pastelia#\d+$/);
  });

  it('every recipe input can be picked up somewhere, so all 8 recipes are doable', () => {
    const anywhere = new Set(data.universe.planets.flatMap((p) => planetPickups(data, p.id).map((s) => s.item)));
    const recipes = worldRecipes(data);
    expect(recipes).toHaveLength(8);
    for (const r of recipes) for (const i of r.inputs) expect(anywhere.has(i.item), `${r.id} needs ${i.item}`).toBe(true);
  });

  it('crafts with World crafting on Buzz recipes (2 dew -> 1 cushion)', () => {
    const inv = new Inventory(world.gameplay.inventory, worldItems(data));
    const cushion = worldRecipes(data).find((r) => r.result === 'item_space_cushion')!;
    expect(craft(cushion, inv).ok).toBe(false);
    inv.add('item_space_dew', 2);
    expect(craft(cushion, inv).ok).toBe(true);
    expect(inv.count('item_space_dew')).toBe(0);
    expect(inv.count('item_space_cushion')).toBe(1);
  });

  it('a picked-up prop comes back after the respawn delay', () => {
    const r = new Respawns();
    const h = 6;
    r.take('planet_pastelia#3', 10);
    expect(r.available('planet_pastelia#3', 10 + h - 1, h)).toBe(false);
    expect(r.due(10 + h, () => h)).toEqual(['planet_pastelia#3']);
  });

  it('every item and recipe result has a French and an English name', () => {
    for (const i of data.items) {
      expect((fr as Record<string, string>)[`item.${i.id}`], i.id).toBeTruthy();
      expect((en as Record<string, string>)[`item.${i.id}`], i.id).toBeTruthy();
    }
  });
});

describe('species album', () => {
  it('counts the 40 species and their planets', () => {
    const album = new SpeciesAlbum();
    expect(album.progress(data)).toEqual({ found: 0, total: 40 });
    expect(album.observe('species_rondinou', 1)).toBe(true);
    expect(album.observe('species_rondinou', 2)).toBe(false);
    expect(album.state.species_rondinou).toEqual({ count: 2, firstDay: 1 });
    expect(album.progress(data, 'planet_pastelia').found).toBe(1);
    const perPlanet = data.universe.planets.map((p) => album.progress(data, p.id).total);
    expect(perPlanet.reduce((a, b) => a + b, 0)).toBe(40);
  });

  it('the save keeps the bag, the taken props and the album', () => {
    const s = { ...newBuzzSave('planet_pastelia'), inventory: { slots: [{ item: 'item_space_dew', count: 2 }, null], equipped: null }, taken: { 'planet_pastelia#3': 12 }, album: { species_rondinou: { count: 1, firstDay: 1 } } };
    expect(BuzzSaveV1.parse(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
});

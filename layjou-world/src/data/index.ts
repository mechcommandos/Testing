import { z } from 'zod';
import * as S from './schemas';
import { parseData } from './parse';

export { parseData };
import itemsJson from './items.json';
import recipesJson from './recipes.json';
import fishJson from './fish.json';
import bugsJson from './bugs.json';
import clothesJson from './clothes.json';
import furnitureJson from './furniture.json';
import cabinsJson from './cabins.json';
import playerSkinsJson from './player-skins.json';
import npcsJson from './npcs.json';
import questsJson from './quests.json';
import eventsJson from './events.json';
import parkJson from './park-restoration.json';
import musicJson from './music.json';
import soundscapeJson from './soundscape.json';
import soundJson from './sound.json';
import noticesJson from './notices.json';
import interfaceJson from './interface.json';
import engineJson from './engine.json';
import controlsJson from './controls.json';
import gameplayJson from './gameplay.json';
import dialoguesFr from './dialogues/fr.json';
import dialoguesEn from './dialogues/en.json';
import beachJson from './zones/beach.json';
import forestJson from './zones/forest.json';
import mountainJson from './zones/mountain.json';
import parkZoneJson from './zones/park.json';
import festivalZoneJson from './zones/festival.json';
import storeJson from './store.json';
import storyJson from './story.json';
import type { QuestDef } from '../game/social/quests';
import charactersJson from '../../design/characters.json';
import paletteJson from '../../tools/assets/palette.json';

export const Palette = z.record(z.string(), z.string().regex(/^#[0-9a-f]{6}$/i));

export function loadGameData() {
  const items = parseData('items.json', S.Items, itemsJson);
  const story = parseData('story.json', S.Story, storyJson);
  const itemById = new Map(items.map((i) => [i.id, i]));
  // Story recipes borrow the look and sound of the dish they make.
  const storyRecipes: S.Recipe[] = story.recipes.map((r) => {
    const dish = itemById.get(r.result);
    return { ...r, model: dish?.model ?? items[0]!.model, icon: dish?.icon ?? items[0]!.icon, sound: 'audio.recipe-ready.ogg' };
  });
  const pipelineQuests = parseData('quests.json', S.Quests, questsJson);
  const quests: QuestDef[] = [...pipelineQuests.map((q) => ({ id: q.id, giver: q.giver, kind: 'deliver' as const, item: q.item, quantity: q.quantity, reward: q.reward })), ...story.quests];
  return {
    items,
    story,
    recipes: [...parseData('recipes.json', S.Recipes, recipesJson), ...storyRecipes],
    fish: parseData('fish.json', S.FishList, fishJson),
    bugs: parseData('bugs.json', S.Bugs, bugsJson),
    clothes: parseData('clothes.json', S.Clothes, clothesJson),
    furniture: parseData('furniture.json', S.FurnitureList, furnitureJson),
    cabins: parseData('cabins.json', S.Cabins, cabinsJson),
    skins: parseData('player-skins.json', S.PlayerSkins, playerSkinsJson),
    npcs: parseData('npcs.json', S.Npcs, npcsJson),
    quests,
    events: parseData('events.json', S.GameEvents, eventsJson),
    parkRestoration: parseData('park-restoration.json', S.ParkRestoration, parkJson),
    music: parseData('music.json', S.Music, musicJson),
    soundscape: parseData('soundscape.json', S.Soundscape, soundscapeJson),
    sound: parseData('sound.json', S.Sound, soundJson),
    notices: parseData('notices.json', S.Notices, noticesJson),
    ui: parseData('interface.json', S.Interface, interfaceJson),
    engine: parseData('engine.json', S.EngineSettings, engineJson),
    controls: parseData('controls.json', S.Controls, controlsJson),
    gameplay: parseData('gameplay.json', S.Gameplay, gameplayJson),
    dialogues: {
      fr: parseData('dialogues/fr.json', S.Dialogues, dialoguesFr),
      en: parseData('dialogues/en.json', S.Dialogues, dialoguesEn),
    },
    zones: {
      beach: parseData('zones/beach.json', S.Zone, beachJson),
      forest: parseData('zones/forest.json', S.Zone, forestJson),
      mountain: parseData('zones/mountain.json', S.Zone, mountainJson),
      park: parseData('zones/park.json', S.Zone, parkZoneJson),
      festival: parseData('zones/festival.json', S.Zone, festivalZoneJson),
    } satisfies Record<S.BiomeId, S.Zone>,
    store: parseData('store.json', S.StoreCatalog, storeJson),
    characters: parseData('design/characters.json', S.Characters, charactersJson),
    palette: parseData('tools/assets/palette.json', Palette, paletteJson),
  };
}

export type GameData = ReturnType<typeof loadGameData>;

import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../src/data/index';
import { checkReferences } from '../../src/data/references';
import { Manifest, Zone, ZoneProp } from '../../src/data/schemas';
import { propPose, propYaw } from '../../src/game/world/zone';
import { RUIN_CARS, WHEEL, bulbGlow, carPivot, carSeat, lowestCar } from '../../src/game/world/ferrisWheel';
import { ropePose } from '../../src/game/world/tether';
import { islandPhoto } from '../../src/ui/worldUi';

const data = loadGameData();
const manifest = Manifest.parse(JSON.parse(readFileSync('public/assets/manifest.json', 'utf8')));
const prop = (zone: 'park' | 'forest' | 'mountain' | 'beach', model: string) => data.zones[zone].props.find((p) => p.model === model)!;

describe('1.10: placing props by hand', () => {
  it('a prop without yaw or scale keeps the old golden-angle spread and its model size', () => {
    expect(propPose({}, 7)).toEqual({ yaw: propYaw(7), scale: 1 });
  });

  it('a prop with yaw and scale uses them', () => {
    expect(propPose({ yaw: 0, scale: 1.5 }, 7)).toEqual({ yaw: 0, scale: 1.5 });
  });

  it('the zone schema accepts yaw and scale, and still refuses any other key', () => {
    const base = { model: 'model.crate', icon: 'icon.crate', sound: 'audio.collect.ogg', position: [0, 0, 0] };
    expect(ZoneProp.safeParse({ ...base, yaw: 1, scale: 1.2 }).success).toBe(true);
    expect(ZoneProp.safeParse({ ...base, scale: 0 }).success).toBe(false);
    expect(ZoneProp.safeParse({ ...base, tint: 'red' }).success).toBe(false);
    const park = JSON.parse(readFileSync('src/data/zones/park.json', 'utf8'));
    expect(Zone.safeParse(park).success).toBe(true);
  });
});

describe('1.10: the park island', () => {
  const wheel = prop('park', 'model.park-wheel-ruin');
  const carousel = prop('park', 'model.park-carousel-ruin');
  const balloon = prop('park', 'model.park-balloon-ruin');
  const spinner = prop('park', 'model.park-spinner-ruin');
  const dist = (a: { position: number[] }, b: { position: number[] }) => Math.hypot(a.position[0]! - b.position[0]!, a.position[2]! - b.position[2]!);

  it('the carousel, the balloon and the spinner are bigger than their models', () => {
    for (const p of [carousel, balloon, spinner]) expect(p.scale ?? 1, p.model).toBeGreaterThanOrEqual(1.3);
  });

  it('the wheel stands flat towards the visitors (the rim is not turned across the others)', () => {
    expect(wheel.yaw).toBe(0);
  });

  it('nothing is glued to the wheel: at least 2 m between its rims and the other rides', () => {
    // The wheel spans its rim radius either side of its centre (it faces the visitors, so along x), the others are discs.
    const reach = WHEEL.radius + 0.5;
    for (const [p, radius] of [[carousel, 0.97], [spinner, 0.97], [balloon, 0.63]] as const) {
      const clear = Math.hypot(Math.max(0, Math.abs(p.position[0] - wheel.position[0]) - reach), p.position[2] - wheel.position[2]) - radius * (p.scale ?? 1);
      expect(clear, p.model).toBeGreaterThan(2);
    }
  });

  it('the rides are well apart from one another', () => {
    for (const [a, b] of [[carousel, spinner], [carousel, balloon], [spinner, balloon]] as const) expect(dist(a, b), `${a.model} / ${b.model}`).toBeGreaterThan(6);
  });

  it('there is no second wheel under the first one (the old point of interest)', () => {
    expect(data.zones.park.pointsOfInterest).toEqual([]);
    expect(data.zones.park.props.filter((p) => p.model.includes('wheel'))).toHaveLength(1);
  });

  it('the balloon climbs into the sky from a standing place in its basket', () => {
    const lift = data.story.rides.balloon!;
    expect(lift.motion).toBe('lift');
    expect(lift.height).toBeGreaterThanOrEqual(12);
    expect(lift.seat).toBeGreaterThan(0);
  });

  it('the wheel ride is slow enough for a child (under 3 m/s at the rim)', () => {
    const ride = data.story.rides.wheel!;
    const peak = (1.5 * ride.turns * 2 * Math.PI * WHEEL.radius) / ride.seconds;
    expect(peak).toBeLessThan(3);
  });
});

describe('1.10: the Ferris wheel', () => {
  it('car 0 hangs at the bottom of an unturned wheel, the others follow evenly', () => {
    expect(carPivot(WHEEL, 0, 0).x).toBeCloseTo(0, 6);
    expect(carPivot(WHEEL, 0, 0).y).toBeCloseTo(WHEEL.hub - WHEEL.radius, 6);
    const half = carPivot(WHEEL, 0, WHEEL.cars / 2);
    expect(half.x).toBeCloseTo(0, 6);
    expect(half.y).toBeCloseTo(WHEEL.hub + WHEEL.radius, 6);
  });

  it('every car stays on the rim whatever the turn', () => {
    for (const angle of [0, 0.4, 1.9, 4.2, 6]) {
      for (let k = 0; k < WHEEL.cars; k++) {
        const p = carPivot(WHEEL, angle, k);
        expect(Math.hypot(p.x, p.y - WHEEL.hub)).toBeCloseTo(WHEEL.radius, 6);
      }
    }
  });

  it('the lowest car clears the ground, so the rider boards without going underground', () => {
    for (let a = 0; a < 6.3; a += 0.1) {
      const k = lowestCar(WHEEL, a);
      expect(carSeat(WHEEL, a, k).y).toBeGreaterThan(0.1);
    }
    expect(lowestCar(WHEEL, 0)).toBe(0);
  });

  it('a car turns with the wheel: the nearest to the bottom changes as it turns', () => {
    const step = (Math.PI * 2) / WHEEL.cars;
    expect(lowestCar(WHEEL, step)).toBe(WHEEL.cars - 1);
    expect(lowestCar(WHEEL, -step)).toBe(1);
  });

  it('the broken wheel keeps only a few of its cars', () => {
    expect(RUIN_CARS.length).toBeGreaterThan(0);
    expect(RUIN_CARS.length).toBeLessThan(WHEEL.cars);
  });

  it('the bulbs are off by day and fully lit at night', () => {
    expect(bulbGlow(1)).toBe(0);
    expect(bulbGlow(0.2)).toBe(1);
    expect(bulbGlow(0.425)).toBeCloseTo(0.5, 6);
  });

  it('is not part of the model files any more: its rims turn, so it is built in code', () => {
    const ruin = data.parkRestoration.find((r) => r.id === 'wheel')!;
    expect(ruin.ruin.model).toBe('model.park-wheel-ruin');
    expect(prop('park', ruin.ruin.model)).toBeDefined();
  });
});

describe('1.10: the balloon rope', () => {
  it('stretches from the stake to the basket', () => {
    const pose = ropePose({ x: 0, y: 0, z: 0 }, { x: 0, y: 10, z: 0 });
    expect(pose.length).toBeCloseTo(10, 6);
    expect(pose.mid).toEqual({ x: 0, y: 5, z: 0 });
    expect(pose.dir).toEqual({ x: 0, y: 1, z: 0 });
  });

  it('follows the basket when the wind side-steps it', () => {
    const pose = ropePose({ x: 2, y: 0.4, z: 0.7 }, { x: 0, y: 8.4, z: 0 });
    expect(pose.length).toBeCloseTo(Math.hypot(2, 8, 0.7), 6);
    expect(Math.hypot(pose.dir.x, pose.dir.y, pose.dir.z)).toBeCloseTo(1, 6);
  });

  it('does not break when the basket is on the stake', () => {
    const pose = ropePose({ x: 1, y: 1, z: 1 }, { x: 1, y: 1, z: 1 });
    expect(pose.length).toBe(0);
    expect(pose.dir).toEqual({ x: 0, y: 1, z: 0 });
  });
});

describe('1.10: wooden crates on the forest and the mountain', () => {
  const issues = checkReferences(data, manifest);

  for (const zone of ['forest', 'mountain'] as const) {
    it(`${zone}: a crate lies near where the player arrives, and it is a collectable item`, () => {
      const crate = prop(zone, 'model.crate');
      expect(crate).toBeDefined();
      expect(Math.hypot(crate.position[0], crate.position[2] + 2.5)).toBeLessThan(8);
      const item = data.items.find((i) => i.model === 'model.crate')!;
      expect(item.id).toBe('crate');
      expect(item.kind).toBeUndefined();
    });

    it(`${zone}: the island loads the crate with the zone (model, icon and the atlas it needs)`, () => {
      for (const id of ['model.crate', 'icon.crate', 'texture.beach-atlas']) expect(manifest.zones[zone], id).toContain(id);
    });

    it(`${zone}: no reference warning`, () => {
      expect(issues.filter((i) => i.file.includes(zone))).toEqual([]);
    });
  }

  it('the new crates come after the existing props, so saved pickups keep their index', () => {
    expect(data.zones.forest.props.at(-1)!.model).toBe('model.crate');
    expect(data.zones.mountain.props.at(-1)!.model).toBe('model.crate');
    expect(data.zones.forest.props).toHaveLength(25);
    expect(data.zones.mountain.props).toHaveLength(12);
  });
});

describe('1.10: the travel panel pictures', () => {
  for (const zone of data.gameplay.travel.order) {
    it(`${zone} has a small photo`, () => {
      const file = `public/${islandPhoto(zone).replace('./', '')}`;
      expect(existsSync(file), file).toBe(true);
      const bytes = statSync(file).size;
      expect(bytes).toBeGreaterThan(2_000);
      expect(bytes).toBeLessThan(40_000);
      // A JPEG starts with FF D8.
      expect([...readFileSync(file).subarray(0, 2)]).toEqual([0xff, 0xd8]);
    });
  }
});

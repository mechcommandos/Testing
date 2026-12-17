/**
 * Game moments that have no pipeline sound of their own. The code names the moment; sound.json > feel
 * says which cue it plays and which vibration goes with it.
 */
export const FEEL_MOMENTS = [
  'jump',
  'land',
  'hardLand',
  'glideStart',
  'glideEnd',
  'enterWater',
  'exitWater',
  'diveStart',
  'climbStart',
  'mantle',
  'button',
  'hapticsOn',
  'levelUp',
  'netMiss',
  'fishEscaped',
  'parkComplete',
  'arrive',
  'purchase',
  'gateRight',
  'gateWrong',
  'noticeGift',
  'noticeGood',
  'noticeInfo',
  'noticeBad',
  'hintDone',
] as const;

export type FeelMoment = (typeof FEEL_MOMENTS)[number];

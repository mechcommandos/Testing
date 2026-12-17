/**
 * The kinds of message the game shows to the child. The code names the kind; notices.json says
 * which picture goes with it, whether the narrator reads it, and the sound it makes when nothing
 * else was heard. The words on screen are for the grown-up: a small child goes by the picture and the voice.
 */
export const NOTICE_KINDS = [
  'got',
  'gift',
  'caught',
  'new',
  'record',
  'made',
  'done',
  'repaired',
  'watered',
  'quest',
  'friend',
  'visitor',
  'season',
  'party',
  'ride',
  'how',
  'later',
  'empty',
  'full',
  'missing',
  'miss',
  'parent',
  'rest',
] as const;

export type NoticeKind = (typeof NOTICE_KINDS)[number];

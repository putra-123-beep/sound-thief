// Every tuning number and colour in one place. The stage is a fixed 1280x480
// frame (the screenshot size); the DOM scales to the window, so no rule below
// depends on the screen size.

/** Rounds in one heist, hearts (wrong answers) and the clock for the whole game. */
export const ROUNDS = 10;
export const HEARTS = 3;
export const TIME_LIMIT = 90; // seconds for all rounds together
export const LOCKPICKS = 3;

/** Scoring: a normal steal, a silent heist (twin word hidden), a fast steal. */
export const POINTS = { base: 100, silent: 150, fastBonus: 25, fastWithinSeconds: 6 };
/** Streak length that doubles every steal from then on. */
export const STREAK_DOUBLE_AT = 3;
/** Rounds (0-based) where the sound word itself is hidden: clue only. */
export const SILENT_ROUNDS = [3, 7];
/** How long the steal / miss banner shows before the next round, in seconds. */
export const REVEAL_SECONDS = 1.8;

/** Rank titles by words stolen out of ROUNDS. */
export const RANKS = [
  { min: 10, title: '👑 MASTER THIEF' },
  { min: 8, title: '🥷 SHADOW PRO' },
  { min: 6, title: '🐈 CAT BURGLAR' },
  { min: 4, title: '🤏 PICKPOCKET' },
  { min: 1, title: '🫣 PETTY SNATCHER' },
  { min: 0, title: '🚨 CAUGHT RED-HANDED' },
];

export const PALETTE = {
  backdrop: '#14101d',
  panel: '#1f1830',
  gold: '#f2c94c',
  text: '#f4efe4',
  muted: '#9a90b0',
  violet: '#9b7ede',
  good: '#58d68d',
  bad: '#e5534b',
};

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sound-thief.best';

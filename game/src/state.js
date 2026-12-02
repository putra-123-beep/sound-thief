// The heist itself: screens, rounds, scoring, hearts, lockpicks and the clock.
// Pure logic, no DOM: the renderer paints this state, the tests drive it.
import {
  HEARTS, LOCKPICKS, POINTS, RANKS, REVEAL_SECONDS, ROUNDS,
  SILENT_ROUNDS, STREAK_DOUBLE_AT, TIME_LIMIT,
} from './config.js';
import { buildDeck, normalise } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** A fresh game: deck shuffled from the seeded random, clock full, vault empty. */
export function createGame(random) {
  const game = {
    screen: SCREEN_TITLE,
    deck: buildDeck(random, ROUNDS),
    roundIndex: 0,
    score: 0,
    hearts: HEARTS,
    streak: 0,
    bestStreak: 0,
    lockpicks: LOCKPICKS,
    timeLeft: TIME_LIMIT,
    roundElapsed: 0,
    revealed: [],
    phase: 'answer', // 'answer' | 'reveal'
    revealLeft: 0,
    feedback: null, // { ok, points, text } shown while phase is 'reveal'
    results: [], // { pair, guess, ok, points } per finished round
    overReason: '',
  };
  return game;
}

/** The pair on the table now, or null once the deck is done. */
export function currentPair(game) {
  return game.deck[game.roundIndex] ?? null;
}

/** A round where the sound word itself is hidden: clue only, worth more. */
export function isSilentRound(game) {
  return SILENT_ROUNDS.includes(game.roundIndex);
}

/** Start a round: first letter of the twin is already revealed. */
export function startRound(game) {
  const pair = currentPair(game);
  game.revealed = pair ? pair.answer.split('').map((_, i) => i === 0) : [];
  game.phase = 'answer';
  game.feedback = null;
  game.roundElapsed = 0;
  game.revealLeft = 0;
}

/** Begin the heist from the title screen. */
export function startGame(game) {
  game.screen = SCREEN_PLAY;
  game.roundIndex = 0;
  game.score = 0;
  game.hearts = HEARTS;
  game.streak = 0;
  game.bestStreak = 0;
  game.lockpicks = LOCKPICKS;
  game.timeLeft = TIME_LIMIT;
  game.results = [];
  game.overReason = '';
  startRound(game);
}

/** The blanks line: revealed letters shown, the rest as underscores. */
export function blanksText(game) {
  const pair = currentPair(game);
  if (!pair) return '';
  return pair.answer.split('').map((letter, i) => (game.revealed[i] ? letter : '_')).join(' ');
}

/** How many letters a lockpick would still uncover in this round. */
export function hiddenCount(game) {
  return game.revealed.filter((shown) => !shown).length;
}

/** Spend a lockpick to reveal the next hidden letter. Returns false when none left. */
export function useLockpick(game) {
  if (game.screen !== SCREEN_PLAY || game.phase !== 'answer') return false;
  if (game.lockpicks <= 0 || hiddenCount(game) === 0) return false;
  game.lockpicks -= 1;
  const next = game.revealed.findIndex((shown) => !shown);
  game.revealed[next] = true;
  return true;
}

/** Points for a steal: base (silent rounds pay more), fast bonus, streak doubling. */
export function pointsFor(game, streakAfter) {
  let points = isSilentRound(game) ? POINTS.silent : POINTS.base;
  if (game.roundElapsed <= POINTS.fastWithinSeconds) points += POINTS.fastBonus;
  if (streakAfter >= STREAK_DOUBLE_AT) points *= 2;
  return points;
}

export function rankFor(stolen) {
  for (const rank of RANKS) if (stolen >= rank.min) return rank.title;
  return RANKS[RANKS.length - 1].title;
}

export function stolenCount(game) {
  return game.results.filter((r) => r.ok).length;
}

/** End the heist with a reason: 'done' (deck finished), 'hearts' or 'time'. */
export function finishGame(game, reason) {
  game.screen = SCREEN_OVER;
  game.overReason = reason;
  game.phase = 'answer';
  game.feedback = null;
}

/** Move on after a reveal: next round, or the end when the deck is done. */
export function advance(game) {
  game.roundIndex += 1;
  if (game.roundIndex >= ROUNDS) finishGame(game, 'done');
  else startRound(game);
}

/**
 * Steal the twin: returns 'ok' (correct), 'miss' (wrong) or 'ignored' (not
 * answering now / empty guess). A miss costs a heart; the last heart ends
 * the heist after the reveal.
 */
export function submitAnswer(game, rawGuess) {
  if (game.screen !== SCREEN_PLAY || game.phase !== 'answer') return 'ignored';
  const guess = normalise(rawGuess);
  const pair = currentPair(game);
  if (!pair || guess.length === 0) return 'ignored';
  if (guess === pair.answer) {
    const streakAfter = game.streak + 1;
    const points = pointsFor(game, streakAfter);
    game.streak = streakAfter;
    game.bestStreak = Math.max(game.bestStreak, streakAfter);
    game.score += points;
    game.results.push({ pair, guess, ok: true, points });
    game.feedback = {
      ok: true,
      points,
      text: `STOLEN! ${pair.answer}  +${points}${streakAfter >= STREAK_DOUBLE_AT ? '  🔥 ECHO STREAK ×2' : ''}`,
    };
    game.phase = 'reveal';
    game.revealLeft = REVEAL_SECONDS;
    return 'ok';
  }
  game.streak = 0;
  game.hearts -= 1;
  game.results.push({ pair, guess, ok: false, points: 0 });
  game.feedback = {
    ok: false,
    points: 0,
    text: game.hearts > 0
      ? `CAUGHT! The twin was ${pair.answer} — a heart lost`
      : `CAUGHT! The twin was ${pair.answer}`,
  };
  game.phase = 'reveal';
  game.revealLeft = REVEAL_SECONDS;
  return 'miss';
}

/**
 * Advance the clock. Only the play screen with an open round burns time;
 * a reveal pauses the round clock while its banner shows. Returns true when
 * the tick ended the game (time up or last heart spent).
 */
export function tick(game, dt) {
  if (game.screen !== SCREEN_PLAY) return false;
  if (game.phase === 'reveal') {
    game.revealLeft -= dt;
    if (game.revealLeft <= 0) {
      if (game.hearts <= 0) { finishGame(game, 'hearts'); return true; }
      advance(game);
    }
    return false;
  }
  game.timeLeft -= dt;
  game.roundElapsed += dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    finishGame(game, 'time');
    return true;
  }
  return false;
}

// The screenshot scenes behind ?shot=start|play|steal|end. Each one plays the
// real rules forward from a fresh game with the seeded deck, so the frame is
// what a short game really looks like and the same seed always gives the same
// frame. The autopilot answers from the deck itself (it knows the twins).
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, startGame, submitAnswer, tick, useLockpick } from './state.js';

/** Answer the open round correctly, then let the reveal banner finish. */
function stealRound(game) {
  const pair = game.deck[game.roundIndex];
  submitAnswer(game, pair.answer);
  tick(game, 2); // reveal banner runs out, next round starts
}

/** Answer the open round wrong on purpose (for the end scene's missed words). */
function missRound(game) {
  submitAnswer(game, 'ZZZZZ');
  tick(game, 2);
}

/**
 * Stage `game` into the named scene and return the screen to draw over it.
 * start: title screen, fresh deck. play: round 3 in progress, streak 2,
 *   score on the board, a partial answer typed. steal: the reveal banner
 *   after a correct steal on round 2 with the streak doubling. end: a full
 *   game played out, 8 stolen, rank on screen.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    startGame(game);
    stealRound(game); // round 1: +125 (fast)
    stealRound(game); // round 2: +125
    game.timeLeft = 82.4; // staged clock: 7.6 s of play so far
    game.phase = 'answer';
    return { screen: SCREEN_PLAY, typed: game.deck[2].answer.slice(0, 3) };
  }
  if (name === 'steal') {
    startGame(game);
    stealRound(game);
    stealRound(game);
    const pair = game.deck[game.roundIndex];
    submitAnswer(game, pair.answer); // round 3: streak 3, points doubled
    game.timeLeft = 78.1;
    return { screen: SCREEN_PLAY, typed: '' };
  }
  if (name === 'end') {
    startGame(game);
    stealRound(game);
    stealRound(game);
    stealRound(game); // round 4 is silent: the pilot still knows the twin
    stealRound(game);
    missRound(game);
    stealRound(game);
    stealRound(game);
    missRound(game);
    stealRound(game);
    stealRound(game);
    game.timeLeft = 34.2; // staged clock: a full heist took 55.8 s
    return { screen: SCREEN_OVER, typed: '' };
  }
  // Any other name (start included): the title screen over a fresh deck.
  return { screen: SCREEN_TITLE, typed: '' };
}

/** A lockpick used once, for the play scene's screenshot if wanted. */
export function demoLockpick(game) {
  useLockpick(game);
}

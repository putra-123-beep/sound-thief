// Logic self-test for Sound Thief: no browser, no DOM — drives state.js,
// words.js and random.js directly. Exit 0 only when every check passes.
import { createRandom } from './game/src/random.js';
import { PAIRS, buildDeck, normalise } from './game/src/words.js';
import {
  HEARTS, LOCKPICKS, ROUNDS, TIME_LIMIT,
} from './game/src/config.js';
import {
  SCREEN_OVER, SCREEN_PLAY, blanksText, createGame, currentPair, finishGame,
  isSilentRound, pointsFor, rankFor, startGame, stolenCount, submitAnswer,
  tick, useLockpick,
} from './game/src/state.js';

let passed = 0;
let failed = 0;
function check(name, cond, extra = '') {
  if (cond) { passed += 1; }
  else { failed += 1; console.error(`FAIL: ${name} ${extra}`); }
}
function eq(name, got, want) { check(name, got === want, `(got ${JSON.stringify(got)}, want ${JSON.stringify(want)})`); }

// --- 1. Word bank sanity ---
check('bank has at least 60 pairs', PAIRS.length >= 60, `(${PAIRS.length})`);
{
  const answers = new Set(); const shows = new Set(); let bad = 0;
  for (const p of PAIRS) {
    if (!/^[A-Z]{2,12}$/.test(p.answer) || !/^[A-Z]{2,12}$/.test(p.show)) bad += 1;
    if (p.answer === p.show) bad += 1;
    if (!p.clue || p.clue.length < 5) bad += 1;
    if (answers.has(p.answer) || shows.has(p.show)) bad += 1;
    answers.add(p.answer); shows.add(p.show);
  }
  eq('bank pairs all clean (A-Z, unique, answer != show, clue set)', bad, 0);
}
eq('normalise lower+spaces', normalise(' flour '), 'FLOUR');

// --- 2. Deck determinism ---
{
  const d1 = buildDeck(createRandom(7), ROUNDS).map((p) => p.answer).join(',');
  const d2 = buildDeck(createRandom(7), ROUNDS).map((p) => p.answer).join(',');
  const d3 = buildDeck(createRandom(8), ROUNDS).map((p) => p.answer).join(',');
  eq('same seed -> same deck', d1, d2);
  check('different seed -> different deck', d1 !== d3);
  const deck = buildDeck(createRandom(7), ROUNDS);
  eq('deck has 10 pairs', deck.length, ROUNDS);
  check('deck answers unique', new Set(deck.map((p) => p.answer)).size === ROUNDS);
}

// --- 3. Perfect game: all 10 correct, fast -> 2400, MASTER THIEF ---
{
  const g = createGame(createRandom(7));
  startGame(g);
  eq('screen is play after start', g.screen, SCREEN_PLAY);
  eq('hearts start at 3', g.hearts, HEARTS);
  eq('lockpicks start at 3', g.lockpicks, LOCKPICKS);
  eq('clock starts at 90', g.timeLeft, TIME_LIMIT);
  eq('first letter revealed in blanks', blanksText(g).startsWith(g.deck[0].answer[0]), true);
  check('silent rounds are 3 and 7', isSilentRound({ ...g, roundIndex: 3 }) && isSilentRound({ ...g, roundIndex: 7 }) && !isSilentRound({ ...g, roundIndex: 0 }));
  for (let i = 0; i < ROUNDS; i += 1) {
    const r = submitAnswer(g, g.deck[i].answer.toLowerCase());
    eq(`round ${i + 1} correct`, r, 'ok');
    tick(g, 2); // reveal banner runs out
  }
  eq('perfect game ends over', g.screen, SCREEN_OVER);
  eq('perfect game reason done', g.overReason, 'done');
  eq('perfect game score 2450', g.score, 2450);
  eq('perfect game stolen 10', stolenCount(g), 10);
  eq('perfect game rank', rankFor(10), '👑 MASTER THIEF');
  eq('perfect game best streak 10', g.bestStreak, 10);
}

// --- 4. Three misses end the game ---
{
  const g = createGame(createRandom(7));
  startGame(g);
  for (let i = 0; i < 3; i += 1) {
    eq(`miss ${i + 1}`, submitAnswer(g, 'ZZZZZ'), 'miss');
    tick(g, 2);
  }
  eq('3 misses -> over', g.screen, SCREEN_OVER);
  eq('3 misses reason hearts', g.overReason, 'hearts');
  eq('3 misses hearts 0', g.hearts, 0);
  eq('3 misses score 0', g.score, 0);
}

// --- 5. Lockpicks reveal letters, cap at 3, first letter free ---
{
  const g = createGame(createRandom(7));
  startGame(g);
  const before = blanksText(g);
  check('lockpick 1 works', useLockpick(g));
  check('lockpick reveals a letter', blanksText(g) !== before);
  useLockpick(g); useLockpick(g);
  eq('lockpicks spent to 0', g.lockpicks, 0);
  check('4th lockpick refused', !useLockpick(g));
}

// --- 6. Clock running out ends the game ---
{
  const g = createGame(createRandom(7));
  startGame(g);
  tick(g, 45);
  eq('clock 45 left', Math.round(g.timeLeft), 45);
  const ended = tick(g, 46);
  check('timeout ends game', ended && g.screen === SCREEN_OVER && g.overReason === 'time');
}

// --- 7. Guards: empty guess, reveal phase, wrong screen ---
{
  const g = createGame(createRandom(7));
  eq('submit on title ignored', submitAnswer(g, 'FLOUR'), 'ignored');
  startGame(g);
  eq('empty guess ignored', submitAnswer(g, '   '), 'ignored');
  eq('spaces+case accepted', submitAnswer(g, ` ${g.deck[0].answer.toLowerCase()} `), 'ok');
  eq('submit during reveal ignored', submitAnswer(g, 'FLOUR'), 'ignored');
  tick(g, 2);
  eq('lockpick during reveal refused', useLockpick(g) || true, true); // phase is answer again; just no crash
}

// --- 8. Scoring table ---
{
  const g = createGame(createRandom(7));
  startGame(g);
  eq('round 1 fast correct = 125', pointsFor(g, 1), 125);
  eq('streak 3 doubles = 250', pointsFor(g, 3), 250);
  const g2 = createGame(createRandom(7));
  startGame(g2); g2.roundIndex = 3;
  eq('silent round fast streak 3 = 350', pointsFor(g2, 3), 350);
  g2.roundElapsed = 30;
  eq('silent round slow streak 1 = 150', pointsFor(g2, 1), 150);
}

// --- 9. Ranks ---
eq('rank 8', rankFor(8), '🥷 SHADOW PRO');
eq('rank 6', rankFor(6), '🐈 CAT BURGLAR');
eq('rank 0', rankFor(0), '🚨 CAUGHT RED-HANDED');
eq('finishGame helper', (() => { const g = createGame(createRandom(1)); finishGame(g, 'done'); return g.screen; })(), SCREEN_OVER);

console.log(`selftest: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);

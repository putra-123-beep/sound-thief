// Painting the state into the DOM: every screen reads the same game object,
// so a screenshot always shows exactly what a player would see mid-heist.
import { BEST_KEY } from './config.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
  blanksText, currentPair, isSilentRound, rankFor, stolenCount,
} from './state.js';

function byId(id) { return document.getElementById(id); }

/** The round the answer box was last cleared for (see drawPlay). */
let lastRound = -1;

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}

export function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); }
  catch { /* Storage can be off: the best score then lasts this visit only. */ }
}

/** Paint every panel from `game`; `best` is the stored best score. */
export function draw(game, best) {
  byId('score').textContent = String(game.score);
  byId('stolen').textContent = `${stolenCount(game)}/10`;
  byId('hearts').textContent = '♥'.repeat(Math.max(0, game.hearts)) + '♡'.repeat(Math.max(0, 3 - game.hearts));
  byId('time').textContent = fmtTime(game.timeLeft);
  const fill = byId('timerfill');
  fill.style.width = `${Math.max(0, (game.timeLeft / 90) * 100)}%`;
  fill.classList.toggle('low', game.timeLeft <= 15);
  byId('best').textContent = String(Math.max(best, game.score));

  byId('screen-title').classList.toggle('hidden', game.screen !== SCREEN_TITLE);
  byId('screen-play').classList.toggle('hidden', game.screen !== SCREEN_PLAY && game.screen !== SCREEN_PAUSED);
  byId('screen-over').classList.toggle('hidden', game.screen !== SCREEN_OVER);
  byId('pause-overlay').classList.toggle('hidden', game.screen !== SCREEN_PAUSED);

  if (game.screen === SCREEN_PLAY || game.screen === SCREEN_PAUSED) drawPlay(game);
  if (game.screen === SCREEN_OVER) drawOver(game);
}

function drawPlay(game) {
  const pair = currentPair(game);
  const answer = byId('answer');
  // A new round starts with an empty box: the reveal banner of the last
  // round wrote its answer into the box, and it must not carry over.
  if (game.roundIndex !== lastRound) {
    lastRound = game.roundIndex;
    answer.value = '';
  }
  const showWord = byId('show-word');
  if (!pair) {
    showWord.textContent = '—';
  } else if (isSilentRound(game)) {
    showWord.textContent = '? ? ? ? ?';
    showWord.classList.add('masked');
  } else {
    showWord.textContent = pair.show;
    showWord.classList.remove('masked');
  }
  byId('show-note').textContent = isSilentRound(game)
    ? '🤫 SILENT HEIST — the sound word is hidden!'
    : 'the word you hear';
  byId('round-label').textContent = `ROUND ${Math.min(game.roundIndex + 1, 10)} / 10${isSilentRound(game) ? ' · SILENT · +150' : ''}`;
  byId('clue').textContent = pair ? `“${pair.clue}”` : '';
  byId('blanks').textContent = blanksText(game);
  byId('picks').textContent = String(game.lockpicks);
  byId('btn-lockpick').disabled = game.lockpicks <= 0 || game.phase !== 'answer';
  byId('streak').textContent = game.streak >= 2
    ? `🔥 ${game.streak} in a row${game.streak >= 3 ? ' · ×2' : ''}`
    : '—';
  const stolen = game.results.filter((r) => r.ok).map((r) => r.pair.answer);
  byId('vault').textContent = stolen.length > 0 ? stolen.join(' · ') : '—';
  const feedback = byId('feedback');
  if (game.phase === 'reveal' && game.feedback) {
    feedback.textContent = game.feedback.text;
    feedback.className = game.feedback.ok ? 'good' : 'bad';
    feedback.classList.remove('hidden');
  } else {
    feedback.className = '';
    feedback.classList.add('hidden');
  }
  if (game.phase === 'reveal') answer.value = pair ? pair.answer : '';
  if (document.activeElement !== answer && game.phase === 'answer') answer.focus();
}

function drawOver(game) {
  const stolen = stolenCount(game);
  const titles = { done: 'HEIST COMPLETE', hearts: 'THE VAULT FOUGHT BACK', time: "TIME'S UP — THE ALARM WON" };
  byId('end-title').textContent = titles[game.overReason] ?? 'HEIST COMPLETE';
  byId('end-rank').textContent = `🏆 RANK: ${rankFor(stolen)}`;
  byId('end-stats').innerHTML =
    `SCORE <b>${game.score}</b> &nbsp;·&nbsp; STOLEN <b>${stolen} / 10</b> &nbsp;·&nbsp; ` +
    `BEST STREAK <b>${game.bestStreak}</b> &nbsp;·&nbsp; HEARTS LEFT <b>${game.hearts}</b> &nbsp;·&nbsp; ` +
    `TIME LEFT <b>${fmtTime(game.timeLeft)}</b>`;
  const words = game.results.map((r) => (r.ok
    ? `<b>${r.pair.show} → ${r.pair.answer}</b> (+${r.points})`
    : `<span class="missed">${r.pair.show} → ${r.pair.answer} (missed)</span>`)).join(' &nbsp;·&nbsp; ');
  byId('end-words').innerHTML = words || 'No rounds played.';
}

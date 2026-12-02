// Boot and the one loop: input is read on every action, the clock advances in
// real time, and the renderer paints what is there. The game moves between
// four screens: title, play, paused and game over.
//
// ?seed=N fixes the deck. ?shot=start|play|steal|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { createRandom } from './random.js';
import { sfx } from './audio.js';
import { ACTION_CONFIRM, ACTION_LOCKPICK, ACTION_PAUSE, confirmTarget, createInput, pauseTarget } from './input.js';
import { draw, readBest, saveBest } from './render.js';
import { SCREEN_PAUSED, SCREEN_PLAY, createGame, startGame, submitAnswer, tick, useLockpick } from './state.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const status = document.getElementById('status');
const game = createGame(createRandom(seed));

function announce(message) { status.textContent = message; }

function runShot(name) {
  const scene = stageShot(name, game);
  const answer = document.getElementById('answer');
  if (scene.typed) answer.value = scene.typed;
  let painted = 0;
  function paint() {
    draw(game, readBest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let best = readBest();
  let last = performance.now();

  const input = createInput((action) => {
    if (action & ACTION_CONFIRM) {
      const target = confirmTarget(game.screen);
      if (target === 'start') {
        sfx.click();
        startGame(game);
        announce('Playing. Round 1. Steal the twin word.');
        input.focusAnswer();
      } else if (target === 'steal') {
        const result = submitAnswer(game, input.takeAnswer());
        if (result === 'ok') { sfx.steal(); announce(game.feedback.text); }
        else if (result === 'miss') { sfx.miss(); announce(game.feedback.text); }
        input.focusAnswer(); // typing stays in the box after the steal button
      }
    } else if (action & ACTION_LOCKPICK) {
      if (useLockpick(game)) { sfx.lockpick(); announce('Lockpick used. A letter is revealed.'); }
      input.focusAnswer(); // the lockpick button must not steal the typing focus
    } else if (action & ACTION_PAUSE) {
      const next = pauseTarget(game.screen);
      if (next !== game.screen) {
        game.screen = next;
        sfx.click();
        announce(next === SCREEN_PAUSED ? 'Paused.' : 'Playing.');
      }
    }
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (game.screen === SCREEN_PLAY) {
      const ended = tick(game, dt);
      if (ended) {
        if (game.score > best) { best = game.score; saveBest(best); }
        if (game.overReason === 'done') sfx.win();
        announce(`Game over. Score ${game.score}.`);
      }
    }
    draw(game, best);
  }

  // Leaving the tab pauses a running game rather than burning its clock unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === SCREEN_PLAY) {
      game.screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sound Thief. Press Enter or click Start to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

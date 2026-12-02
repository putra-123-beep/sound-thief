// Keyboard and mouse: typing goes to the answer box, Enter steals, L spends
// a lockpick, P pauses. Buttons do the same things, so mouse-only play works.
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './state.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_LOCKPICK = 4;

/** Wire the page's buttons and keys; `onAction` gets a bitmask each press. */
export function createInput(onAction) {
  let queued = 0;
  const answer = document.getElementById('answer');

  function press(action) { queued |= action; onAction(action); }

  document.getElementById('btn-start').addEventListener('click', () => press(ACTION_CONFIRM));
  document.getElementById('btn-steal').addEventListener('click', () => press(ACTION_CONFIRM));
  document.getElementById('btn-again').addEventListener('click', () => press(ACTION_CONFIRM));
  document.getElementById('btn-resume').addEventListener('click', () => press(ACTION_PAUSE));
  document.getElementById('btn-lockpick').addEventListener('click', () => press(ACTION_LOCKPICK));
  document.getElementById('pause-overlay').addEventListener('click', () => press(ACTION_PAUSE));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      // Enter in the answer box steals; anywhere else it confirms.
      press(ACTION_CONFIRM);
    } else if (event.key === 'l' || event.key === 'L') {
      press(ACTION_LOCKPICK);
    } else if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') {
      press(ACTION_PAUSE);
    }
  });

  return {
    /** The answer box's current text, cleared after each steal. */
    takeAnswer() {
      const value = answer.value;
      answer.value = '';
      return value;
    },
    focusAnswer() { answer.focus(); },
    /** Actions queued since the last read (unused by main, kept for tests). */
    takeQueued() { const q = queued; queued = 0; return q; },
  };
}

/** Which screen a confirm press means: title/over start (again), play steals. */
export function confirmTarget(screen) {
  if (screen === SCREEN_TITLE || screen === SCREEN_OVER) return 'start';
  if (screen === SCREEN_PLAY) return 'steal';
  return 'none';
}

/** Pause toggles between play and paused, and nowhere else. */
export function pauseTarget(screen) {
  if (screen === SCREEN_PLAY) return SCREEN_PAUSED;
  if (screen === SCREEN_PAUSED) return SCREEN_PLAY;
  return screen;
}

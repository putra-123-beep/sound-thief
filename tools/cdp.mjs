// CDP driver for Sound Thief (Node 22 stdlib only): launches the dev server
// and headless Chrome, then either takes the staged screenshots or plays a
// full game for real through the keyboard and mouse. No dependencies.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const REPO = new URL('..', import.meta.url).pathname;
const PORT = 8123;
const DEBUG_PORT = 9333;
const WIDTH = 1280;
const HEIGHT = 480;

const mode = process.argv[2] ?? 'shots';
const seed = 7;

function log(...a) { console.log(...a); }

async function waitFor(url, timeoutMs = 15000) {
  const start = Date.now();
  for (;;) {
    try { const r = await fetch(url); if (r.ok) return; } catch { /* not up yet */ }
    if (Date.now() - start > timeoutMs) throw new Error(`timeout waiting for ${url}`);
    await sleep(200);
  }
}

class Tab {
  constructor(wsUrl) { this.ws = new WebSocket(wsUrl); this.id = 0; this.pending = new Map(); this.events = []; }
  async open() {
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
    this.ws.onmessage = (m) => {
      const msg = JSON.parse(m.data);
      if (msg.id && this.pending.has(msg.id)) { const { res, rej } = this.pending.get(msg.id); this.pending.delete(msg.id); msg.error ? rej(new Error(msg.error.message)) : res(msg.result); }
      else if (msg.method) this.events.push(msg);
    };
  }
  call(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => { if (this.pending.has(id)) { this.pending.delete(id); rej(new Error(`CDP timeout ${method}`)); } }, 15000);
    });
  }
  async eval(expr) {
    const r = await this.call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`page exception: ${JSON.stringify(r.exceptionDetails).slice(0, 500)}`);
    return r.result.value;
  }
  async waitFor(expr, timeoutMs = 10000) {
    const start = Date.now();
    for (;;) {
      try { if (await this.eval(expr)) return; } catch { /* page not ready */ }
      if (Date.now() - start > timeoutMs) throw new Error(`timeout waiting for ${expr}`);
      await sleep(100);
    }
  }
  async key(type, key, code, keyCode) {
    await this.call('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
  }
  async typeText(text) { await this.call('Input.insertText', { text }); }
  async pressEnter() {
    await this.key('rawKeyDown', 'Enter', 'Enter', 13);
    await this.key('keyUp', 'Enter', 'Enter', 13);
  }
  async pressKey(letter) {
    const code = `Key${letter.toUpperCase()}`;
    await this.key('rawKeyDown', letter, code, letter.toUpperCase().charCodeAt(0));
    await this.key('keyUp', letter, code, letter.toUpperCase().charCodeAt(0));
  }
  async screenshot(path) {
    const shot = await this.call('Page.captureScreenshot', { format: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: 1 } });
    const buf = Buffer.from(shot.data, 'base64');
    writeFileSync(path, buf);
    return buf;
  }
}

async function newTab(url) {
  const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  const target = await res.json();
  const tab = new Tab(target.webSocketDebuggerUrl);
  await tab.open();
  await tab.call('Runtime.enable');
  await tab.call('Page.enable');
  await tab.call('Page.bringToFront');
  await tab.call('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  await tab.call('Network.enable');
  return tab;
}

function fail(msg) { console.error(`PLAYTEST FAIL: ${msg}`); process.exitCode = 1; throw new Error(msg); }

async function main() {
  const server = spawn(process.execPath, ['serve.ts', '--port', String(PORT)], { cwd: REPO, stdio: 'ignore' });
  const chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${DEBUG_PORT}`, `--window-size=${WIDTH},${HEIGHT}`, '--force-device-scale-factor=1', '--user-data-dir=/tmp/sound-thief-cdp', 'about:blank'], { stdio: 'ignore' });
  const cleanup = () => { try { chrome.kill(); } catch {} try { server.kill(); } catch {} };
  process.on('exit', cleanup);
  try {
    await waitFor(`http://127.0.0.1:${PORT}/`);
    await waitFor(`http://127.0.0.1:${DEBUG_PORT}/json/version`);

    if (mode === 'shots') {
      const shots = JSON.parse((await import('node:fs')).readFileSync(`${REPO}shots.json`, 'utf8'));
      for (const s of shots) {
        const tab = await newTab(`http://127.0.0.1:${PORT}/${s.query}`);
        await tab.waitFor('window.__shotReady === true');
        const buf = await tab.screenshot(`${REPO}screenshots/${s.name}`);
        const sha = createHash('sha256').update(buf).digest('hex').slice(0, 12);
        log(`shot ${s.name}: ${buf.length} bytes sha256:${sha}`);
        if (buf.length > 262144) fail(`${s.name} over 256 KiB (${buf.length})`);
        tab.ws.close();
      }
      // Determinism: re-capture the cover and compare bytes.
      const tab = await newTab(`http://127.0.0.1:${PORT}/?shot=start&seed=${seed}`);
      await tab.waitFor('window.__shotReady === true');
      const buf = await tab.screenshot('/tmp/sound-thief-cover-again.jpg');
      const first = (await import('node:fs')).readFileSync(`${REPO}screenshots/1-start.jpg`);
      const same = createHash('sha256').update(buf).digest('hex') === createHash('sha256').update(first).digest('hex');
      log(`cover re-capture byte-identical: ${same}`);
      if (!same) fail('cover screenshot not deterministic');
      tab.ws.close();
      log('SHOTS OK');
      return;
    }

    if (mode === 'playtest') {
      // Deck is known: same seed the game uses, so the test can answer truly.
      const { createRandom } = await import(`${REPO}game/src/random.js`);
      const { buildDeck } = await import(`${REPO}game/src/words.js`);
      const deck = buildDeck(createRandom(seed), 10);
      const tab = await newTab(`http://127.0.0.1:${PORT}/?seed=${seed}`);
      await sleep(800);
      const errors = tab.events.filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'));
      const badNet = tab.events.filter((e) => e.method === 'Network.loadingFailed' || (e.method === 'Network.responseReceived' && e.params.response.status >= 400));
      const titleVisible = await tab.eval(`!document.getElementById('screen-title').classList.contains('hidden')`);
      if (!titleVisible) fail('title screen not visible on load');
      const howto = await tab.eval(`document.getElementById('howto').textContent.includes('HOW TO PLAY')`);
      if (!howto) fail('how-to panel missing on title');
      log('title screen + how-to visible');

      // Start with the keyboard (Enter) and answer round 1 correctly by typing.
      await tab.pressEnter();
      await sleep(300);
      const inPlay = await tab.eval(`!document.getElementById('screen-play').classList.contains('hidden')`);
      if (!inPlay) fail('play screen did not appear after Enter');
      const shown = await tab.eval(`document.getElementById('show-word').textContent`);
      if (shown !== deck[0].show) fail(`round 1 shows ${shown}, deck says ${deck[0].show}`);
      await tab.typeText(deck[0].answer);
      await tab.pressEnter();
      await sleep(300);
      const score1 = await tab.eval(`document.getElementById('score').textContent`);
      if (score1 !== '125') fail(`score after fast correct round 1 is ${score1}, want 125`);
      const vault = await tab.eval(`document.getElementById('vault').textContent`);
      if (!vault.includes(deck[0].answer)) fail('vault does not list the stolen word');
      log(`round 1 stolen: ${deck[0].show} -> ${deck[0].answer}, score ${score1}`);

      // Lockpick on round 2, then answer wrong on purpose.
      // Wait for the ROUND to advance, not for the banner to hide: right after
      // a submit the banner is still hidden until the next paint, so a
      // feedback wait races ahead and types into the reveal.
      const waitRound = (n) => tab.waitFor(`document.getElementById('round-label').textContent.startsWith('ROUND ${n} /') || !document.getElementById('screen-over').classList.contains('hidden')`, 15000);
      await waitRound(2); // reveal banner done, round 2 open
      await tab.eval(`document.getElementById('btn-lockpick').click()`);
      await sleep(200);
      const picks = await tab.eval(`document.getElementById('picks').textContent`);
      if (picks !== '2') fail(`lockpicks after one use: ${picks}, want 2`);
      const blanks = await tab.eval(`document.getElementById('blanks').textContent`);
      const revealed = blanks.replace(/[^A-Z]/g, '').length;
      if (revealed < 2) fail(`lockpick did not reveal a letter: ${blanks}`);
      await tab.typeText('ZZZZZ');
      await tab.pressEnter();
      await sleep(300);
      const hearts = await tab.eval(`document.getElementById('hearts').textContent`);
      if (!hearts.startsWith('♥♥♡')) fail(`hearts after a miss: ${hearts}`);
      const fb = await tab.eval(`document.getElementById('feedback').textContent`);
      if (!fb.includes(deck[1].answer)) fail(`miss banner does not reveal the twin: ${fb}`);
      log(`round 2 miss: hearts ${hearts}, banner reveals ${deck[1].answer}`);

      // Pause and resume with P.
      await waitRound(3);
      await tab.pressKey('p');
      await sleep(200);
      const paused = await tab.eval(`!document.getElementById('pause-overlay').classList.contains('hidden')`);
      if (!paused) fail('pause overlay did not appear on P');
      await tab.pressKey('p');
      await sleep(200);
      const resumed = await tab.eval(`document.getElementById('pause-overlay').classList.contains('hidden')`);
      if (!resumed) fail('pause overlay did not hide on second P');
      log('pause/resume OK');

      // Play the rest correctly to the end screen.
      for (let i = 2; i < 10; i += 1) {
        await tab.typeText(deck[i].answer);
        await tab.pressEnter();
        if (i < 9) await waitRound(i + 2);
        else await tab.waitFor(`!document.getElementById('screen-over').classList.contains('hidden')`, 15000);
        log(`  after round ${i + 1}: score=${await tab.eval(`document.getElementById('score').textContent`)} round=${await tab.eval(`document.getElementById('round-label').textContent`)} hearts=${await tab.eval(`document.getElementById('hearts').textContent`)} input=${JSON.stringify(await tab.eval(`document.getElementById('answer').value`))}`);
      }
      await sleep(600);
      const overVisible = await tab.eval(`!document.getElementById('screen-over').classList.contains('hidden')`);
      if (!overVisible) fail('end screen did not appear after 10 rounds');
      const endTitle = await tab.eval(`document.getElementById('end-title').textContent`);
      const endRank = await tab.eval(`document.getElementById('end-rank').textContent`);
      const endStats = await tab.eval(`document.getElementById('end-stats').textContent`);
      log(`end screen: "${endTitle}" / "${endRank}" / ${endStats.trim().replace(/\s+/g, ' ')}`);
      if (!endRank.includes('SHADOW PRO')) fail(`rank is not SHADOW PRO for 9/10 stolen: ${endRank}`);
      if (!endStats.includes('2025')) fail(`final score is not 2025: ${endStats}`);

      // Play Again restarts a fresh game.
      await tab.eval(`document.getElementById('btn-again').click()`);
      await sleep(300);
      const againPlay = await tab.eval(`!document.getElementById('screen-play').classList.contains('hidden')`);
      const score0 = await tab.eval(`document.getElementById('score').textContent`);
      if (!againPlay || score0 !== '0') fail('Play Again did not restart fresh');
      log('Play Again restarts fresh');

      const errors2 = tab.events.filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'));
      const badNet2 = tab.events.filter((e) => e.method === 'Network.loadingFailed' || (e.method === 'Network.responseReceived' && e.params.response.status >= 400));
      if (errors.length + errors2.length > 0) fail(`console errors: ${JSON.stringify(errors.concat(errors2)).slice(0, 600)}`);
      if (badNet.length + badNet2.length > 0) fail(`failed requests: ${JSON.stringify(badNet.concat(badNet2)).slice(0, 600)}`);
      log('PLAYTEST OK — 0 console errors, 0 failed requests');
      tab.ws.close();
      return;
    }
    fail(`unknown mode ${mode}`);
  } finally {
    cleanup();
  }
}

main().catch((err) => { console.error(err.message); process.exit(1); });

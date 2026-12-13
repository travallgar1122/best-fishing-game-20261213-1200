// Takes screenshots/ from the real game in headless Chromium (the ?shot=
// autopilot stages each moment) and then play-tests live play end to end:
// start, cast, wait, hook, fight, land, shop, end screen. Any console
// error or stuck state fails the run.
//
//   node tools/screenshots.mjs [chromium-binary]

import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const chromeBin = process.argv[2]
  ?? `${process.env.HOME}/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome`;
const PORT = 8097;
const DEBUG_PORT = 9231;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error(`timed out waiting for ${url}`);
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.consoleErrors = [];
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        this.consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.consoleErrors.push(msg.params.exceptionDetails?.exception?.description ?? 'exception');
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description ?? 'evaluate failed');
    }
    return result.result.value;
  }
}

async function main() {
  const server = spawn('node', [join(root, 'serve.ts'), String(PORT)], { stdio: 'pipe' });
  const chrome = spawn(chromeBin, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${DEBUG_PORT}`,
    '--window-size=1280,800',
    'about:blank',
  ], { stdio: 'pipe' });

  try {
    await waitFor(`http://127.0.0.1:${PORT}/`);
    const list = await (await waitFor(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
    const page = list.find((t) => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });
    const cdp = new Cdp(ws);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280, height: 800, deviceScaleFactor: 1, mobile: false,
    });

    const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
    mkdirSync(join(root, 'screenshots'), { recursive: true });
    for (const shot of shots) {
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/${shot.query}` });
      await sleep(1600);
      const mode = await cdp.evaluate('window.__goldenHourAngler.state.mode');
      const { data } = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg', quality: 84, captureBeyondViewport: false,
      });
      const bytes = Buffer.from(data, 'base64');
      writeFileSync(join(root, 'screenshots', shot.name), bytes);
      console.log(`shot ${shot.name}: mode=${mode} ${bytes.length} bytes`);
    }

    // --- live play-test -------------------------------------------------
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?seed=7` });
    await sleep(900);
    const key = async (k, type = 'keyDown') => {
      await cdp.send('Input.dispatchKeyEvent', {
        type, key: k, code: k === ' ' ? 'Space' : `Key${k.toUpperCase()}`,
        windowsVirtualKeyCode: k === ' ' ? 32 : k.toUpperCase().charCodeAt(0),
      });
    };
    const state = () => cdp.evaluate(`(() => {
      const s = window.__goldenHourAngler.state;
      return {
        mode: s.mode, score: s.score, coins: s.coins, catches: s.catches.length,
        shopOpen: s.shopOpen, gear: { ...s.gear },
        biting: !!(s.bite && s.bite.biting),
        tension: s.fight ? s.fight.tensionFrac : null,
        distance: s.fight ? s.fight.distance : null,
      };
    })()`);

    let s = await state();
    console.log('playtest start:', JSON.stringify(s));
    await key(' '); await key(' ', 'keyUp'); // start the day
    await sleep(300);
    s = await state();
    if (s.mode !== 'idle') throw new Error(`expected idle after start, got ${s.mode}`);

    // Cast: hold ~0.55s of charge, release.
    await key(' ');
    await sleep(560);
    await key(' ', 'keyUp');
    await sleep(400);
    s = await state();
    console.log('after cast release:', JSON.stringify(s));

    // Wait for the bite, twitching once, then strike.
    let hooked = false;
    for (let i = 0; i < 90 && !hooked; i++) {
      s = await state();
      if (s.mode === 'waiting' && s.biting) {
        await key(' '); await key(' ', 'keyUp');
        hooked = true;
      } else if (s.mode === 'idle' && i > 4) {
        break;
      }
      await sleep(120);
    }
    s = await state();
    console.log('after bite window:', JSON.stringify(s), 'hooked=', hooked);
    if (!hooked || s.mode !== 'fight') throw new Error('hook failed');

    // Fight: reel while tension is safe, ease off in the red.
    let landed = false;
    for (let i = 0; i < 420; i++) {
      s = await state();
      if (s.mode === 'caught') { landed = true; break; }
      if (s.mode === 'idle') break;
      const reel = s.tension !== null && s.tension < 0.78;
      await cdp.evaluate(`window.__goldenHourAngler.state.holding = ${reel}`);
      await sleep(110);
    }
    s = await state();
    console.log('after fight:', JSON.stringify(s), 'landed=', landed);
    if (!landed) throw new Error('fish was not landed');

    // Dismiss the catch card, open the shop, buy the rod.
    await key(' '); await key(' ', 'keyUp');
    await sleep(250);
    await cdp.evaluate('window.__goldenHourAngler.state.coins = 500');
    await key('s'); await key('s', 'keyUp');
    await sleep(250);
    s = await state();
    if (!s.shopOpen) throw new Error('shop did not open');
    await key('1'); await key('1', 'keyUp');
    await sleep(250);
    s = await state();
    console.log('after shop buy:', JSON.stringify(s));
    if (s.gear.rod !== 1) throw new Error('rod upgrade not applied');
    await key('s'); await key('s', 'keyUp');

    // Force the day to end and check the tally screen state.
    await cdp.evaluate('window.__goldenHourAngler.state.timeLeft = 0.05');
    await sleep(600);
    s = await state();
    console.log('day end:', JSON.stringify(s));
    if (s.mode !== 'end') throw new Error(`expected end mode, got ${s.mode}`);

    if (cdp.consoleErrors.length > 0) {
      throw new Error(`console errors: ${cdp.consoleErrors.join(' | ')}`);
    }
    console.log('PLAYTEST OK — cast, bite, hook, fight, landed, shop, end. No console errors.');
    ws.close();
  } finally {
    chrome.kill();
    server.kill();
  }
}

main().catch((err) => {
  console.error('FAILED:', err.message);
  process.exitCode = 1;
});

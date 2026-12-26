// Run one complete date in an isolated browser; leave game time at normal speed.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const url = process.argv[2] || 'http://localhost:5173/';
const software = process.env.SOFTWARE_GL === '1';
const throttle = Number(process.env.CPU_RATE || (software ? 1 : 6));
const browser = await chromium.launch({
  channel: 'chrome',
  executablePath: process.env.CHROME_BIN || undefined,
  args: software
    ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : ['--use-gl=angle', '--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'],
});

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await page.selectOption('#quality', 'low');
  await page.click('#start');
  const renderer = await page.locator('canvas').evaluate(canvas => {
    const gl = canvas.getContext('webgl2');
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  });
  console.log(JSON.stringify({ url, browser: browser.version(), renderer, throttle, viewport: '1280x720', quality: 'low' }));
  const rows = await page.evaluate(() => new Promise((resolve, reject) => {
    const stageName = document.querySelector('#stageName');
    const result = document.querySelector('#result');
    const special = document.querySelector('[data-act=special0]');
    const status = document.querySelector('#status');
    const rows = new Map();
    const used = new Set();
    const timeout = setTimeout(() => reject(new Error('Timed out before result')), 8 * 60_000);
    let last = performance.now();
    function sample(now) {
      if (!result.hidden) {
        clearTimeout(timeout);
        resolve(Object.fromEntries(rows));
        return;
      }
      const stage = stageName.textContent;
      if (!rows.has(stage)) rows.set(stage, []);
      if (now > last) rows.get(stage).push(now - last);
      last = now;
      if (!used.has(stage) && !status.className && !special.disabled) {
        special.click();
        if (special.disabled) used.add(stage);
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  }));
  assert.equal(Object.keys(rows).length, 8);
  assert.equal(await page.locator('#resultTitle').textContent(), 'デート終了！');
  assert.deepEqual(errors, []);
  console.table(Object.entries(rows).map(([stage, times]) => {
    const duration = times.reduce((sum, dt) => sum + dt, 0);
    times.sort((a, b) => a - b);
    return {
      stage, frames: times.length, seconds: +(duration / 1000).toFixed(2),
      meanFPS: +(1000 * times.length / duration).toFixed(1),
      p95FrameMs: +times[Math.floor(.95 * times.length)].toFixed(1),
    };
  }));
} finally {
  await browser.close();
}

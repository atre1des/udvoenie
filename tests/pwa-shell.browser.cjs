const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const origin = process.env.PWA_URL || 'http://127.0.0.1:4326';
const evidence = process.env.PWA_SCREENSHOTS;
const draft = 'Синтетический черновик. Расходы на книги и поездку.';
const accountPayload = 'ACCOUNT_PRIVATE_SENTINEL';
const shellPaths = ['/', '/app.js', '/icon-192.png', '/icon.png', '/manifest.webmanifest', '/style.css'];

const assertFit = async page => assert(await page.evaluate(() =>
  document.documentElement.scrollWidth <= window.innerWidth));

async function openDestination(page, name, route) {
  const link = page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name, exact: true });
  await link.click();
  await page.waitForURL('**/#' + route);
  await page.getByRole('heading', { level: 1, name, exact: true }).waitFor();
  assert.equal(await link.getAttribute('aria-current'), 'page');
  assert.equal(await page.locator('nav [aria-current=page]').count(), 1);
}

async function exercise(browser) {
  const context = await browser.newContext({
    viewport: { width: 320, height: 640 },
    isMobile: true,
    hasTouch: true,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  await page.goto(origin);
  await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.getRegistration())?.active));
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

  await page.keyboard.press('Tab');
  assert.equal(await page.locator(':focus').innerText(), 'К содержимому');
  assert.equal(await page.locator(':focus').evaluate(node => getComputedStyle(node).outlineStyle), 'solid');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator(':focus').getAttribute('id'), 'app');
  await page.getByRole('link', { name: 'Настройки' }).focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/#settings');
  assert.equal(await page.locator(':focus').innerText(), 'Настройки');
  await page.getByLabel('Тема', { exact: true }).selectOption('dark');
  await page.getByLabel('Ваша валюта').selectOption('KZT');
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  assert.equal(await page.getByLabel('Ваша валюта').inputValue(), 'KZT');
  await page.getByLabel('Тема', { exact: true }).selectOption('light');

  await openDestination(page, 'Дневник', 'journal');
  assert.match(await page.locator('#journal-intro').innerText(), /Здесь появятся/);
  await openDestination(page, 'Сегодня', 'today');
  await page.getByRole('button', { name: 'Не знаю, что делать' }).click();
  assert.equal(await page.locator('#hints li').count(), 3);
  await page.evaluate(() => {
    const realSet = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'udvoenie:v1' && window.simulatePersistenceFailure) throw new Error('synthetic storage failure');
      return realSet.call(this, key, value);
    };
    window.simulatePersistenceFailure = true;
  });
  await page.getByLabel('Ваши траты').fill(draft + '!');
  await page.getByText('Черновик пока не сохранён.').waitFor();
  await page.locator('#notice[data-kind=error]').waitFor();
  assert.equal(await page.getByLabel('Ваши траты').inputValue(), draft + '!');
  await page.evaluate(() => { window.simulatePersistenceFailure = false; });
  await page.getByLabel('Ваши траты').fill(draft);
  await page.reload();
  assert.equal(await page.getByLabel('Ваши траты').inputValue(), draft);
  assert.equal(await page.getByRole('button', { name: 'Перейти к рефлексии' }).evaluate(
    node => getComputedStyle(node).transitionDuration), '0s');
  await page.setViewportSize({ width: 320, height: 350 });
  await page.getByLabel('Ваши траты').focus();
  await assertFit(page);
  await page.getByRole('button', { name: 'Перейти к рефлексии' }).click();
  await page.locator('#answer-0').fill('Синтетический ответ');
  await page.reload();
  assert.equal(await page.locator('#answer-0').inputValue(), 'Синтетический ответ');
  await page.locator('#advance').click();
  assert.match(await page.locator('#day-label').innerText(), /День 2/);
  await openDestination(page, 'Дневник', 'journal');
  await page.locator('#entries summary').click();
  assert((await page.locator('#entries').innerText()).includes(draft));
  await openDestination(page, 'Калькулятор', 'calculator');
  await page.getByLabel('День', { exact: true }).fill('30');
  await page.getByRole('button', { name: 'Рассчитать' }).click();
  assert.match(await page.locator('#calc-result').innerText(), /536\s870\s912\s000/);
  await page.getByLabel('Стартовая сумма').fill('0.01');
  await page.getByLabel('День', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Рассчитать' }).click();
  assert.match(await page.locator('#calc-result').innerText(), /0,02/);
  await page.goBack();
  await page.getByRole('heading', { name: 'Дневник', exact: true }).waitFor();
  await page.setViewportSize({ width: 320, height: 640 });

  await page.route('**/api/session', async route => {
    assert.equal(route.request().headers().authorization, 'Bearer synthetic-test');
    await route.fulfill({ json: { value: accountPayload }, headers: { 'Cache-Control': 'private, no-store' } });
  });
  assert.equal(await page.evaluate(async () => (await (await fetch('/api/session', {
    headers: { Authorization: 'Bearer synthetic-test' },
  })).json()).value), accountPayload);
  assert.equal(await page.evaluate(async () => (await fetch('/api/future-endpoint', { headers: { Accept: 'application/json' } })).status), 404);
  const snapshot = await page.evaluate(async () => {
    const names = await caches.keys();
    const entries = [];
    for (const name of names) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        entries.push({ url: new URL(request.url).pathname, content: await (await cache.match(request)).text() });
      }
    }
    return { names, entries };
  });
  assert.deepEqual(snapshot.names, ['udvoenie-shell-v3']);
  assert.deepEqual(snapshot.entries.map(entry => entry.url).sort(), shellPaths);
  for (const entry of snapshot.entries) {
    assert(!entry.content.includes(draft) && !entry.content.includes(accountPayload));
  }
  console.log('Cache Storage:', snapshot.names[0], snapshot.entries.map(entry => entry.url).sort().join(', '));

  await context.setOffline(true);
  await page.reload();
  await page.locator('#offline').waitFor();
  assert.equal(await page.evaluate(() => fetch('/api/future-endpoint').then(() => false, () => true)), true);
  await openDestination(page, 'Сегодня', 'today');
  assert.match(await page.locator('#day-label').innerText(), /День 2/);
  await context.setOffline(false);
  await page.locator('#offline').waitFor({ state: 'hidden' });
  await openDestination(page, 'Настройки', 'settings');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Скачать данные' }).click();
  assert.equal((await downloadEvent).suggestedFilename(), 'udvoenie.json');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Удалить данные' }).click();
  await page.getByText('Записи и черновики удалены.').waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('udvoenie:v1')), null);
  await context.close();
}

async function compatibility(browser) {
  const page = await browser.newPage({ viewport: { width: 320, height: 800 } });
  await page.addInitScript(() => {
    if (localStorage.getItem('udvoenie:v1')) return;
    localStorage.setItem('udvoenie:v1', JSON.stringify({
      base: 'USD', local: 'KZT', draft: 'Старый черновик', answers: [], reflecting: false,
      entries: Array.from({ length: 29 }, (_, i) => ({
        day: i + 1, amount: 1000 * 2 ** i, base: 'USD', spending: 'Старая запись', reflection: [],
      })),
    }));
  });
  await page.goto(origin);
  assert.match(await page.locator('#amount').getAttribute('title'), /536\s870\s912\s000/);
  assert.equal(await page.getByLabel('Ваши траты').inputValue(), 'Старый черновик');
  await assertFit(page);
  await openDestination(page, 'Дневник', 'journal');
  assert.equal(await page.locator('#entries details').count(), 29);
  await openDestination(page, 'Сегодня', 'today');
  await page.getByRole('button', { name: 'Перейти к рефлексии' }).click();
  await page.getByRole('button', { name: 'Завершить игру' }).click();
  await page.getByRole('heading', { name: 'Вы прошли все 30 дней' }).waitFor();
  await openDestination(page, 'Дневник', 'journal');
  assert.equal(await page.locator('#entries details').count(), 30);
  assert.equal(await page.locator('#checkpoints details').count(), 3);
  await page.close();
}

async function assertContrast(page) {
  const ratios = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    const luminance = name => {
      const hex = style.getPropertyValue('--' + name).trim().slice(1);
      return hex.match(/../g).map(channel => {
        const s = parseInt(channel, 16) / 255;
        return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
      }).reduce((sum, channel, index) => sum + channel * [.2126, .7152, .0722][index], 0);
    };
    return [
      ['ink', 'surface', 4.5], ['muted', 'surface', 4.5], ['muted', 'bg', 4.5],
      ['ink', 'soft', 4.5], ['accent-ink', 'accent', 4.5], ['danger', 'status-error', 4.5],
      ['hero-muted', 'hero', 4.5], ['hero-ink', 'hero', 4.5],
      ['focus', 'bg', 3], ['focus', 'surface', 3], ['control-line', 'bg', 3],
    ].map(([foreground, background, minimum]) => {
      const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
      return { foreground, background, minimum, ratio: (values[0] + .05) / (values[1] + .05) };
    });
  });
  for (const ratio of ratios) {
    assert(ratio.ratio >= ratio.minimum, JSON.stringify(ratio));
  }
}

async function visualChecks(browser) {
  if (evidence) await mkdir(evidence, { recursive: true });
  for (const [size, viewport] of [
    ['narrow', { width: 390, height: 844 }], ['wide', { width: 1440, height: 1000 }],
  ]) {
    for (const theme of ['light', 'dark']) {
      const page = await browser.newPage({ viewport, colorScheme: theme, deviceScaleFactor: 1 });
      await page.goto(origin);
      await page.getByRole('heading', { name: 'Сегодня', exact: true }).waitFor();
      await assertFit(page);
      await assertContrast(page);
      const tree = await page.locator("body").ariaSnapshot();
      assert.match(tree, /navigation "Разделы"/);
      assert.match(tree, /heading "Сегодня"/);
      assert.match(tree, /textbox "Ваши траты"/);
      for (const control of await page.locator('nav a, main button, main input, main select').all()) {
        assert((await control.boundingBox()).height >= 44);
      }
      if (evidence) await page.screenshot({ path: path.join(evidence, size + '-' + theme + '.png'), fullPage: true });
      await page.locator('nav a').first().evaluate(node => { node.textContent = 'Сегодняшнее упражнение и размышления'; });
      await assertFit(page);
      await page.close();
    }
  }
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PWA_CHROMIUM,
    args: process.env.PWA_CHROMIUM ? ['--no-sandbox'] : [],
  });
  try {
    console.log('Chromium', browser.version(), origin);
    await exercise(browser);
    await compatibility(browser);
    await visualChecks(browser);
    console.log('Navigation, keyboard, persistence, offline, privacy, and layout checks passed.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

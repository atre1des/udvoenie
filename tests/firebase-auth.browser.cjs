const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const origin = process.env.UDVOENIE_BROWSER_ORIGIN || 'http://127.0.0.1:4328';
const emulator = 'http://127.0.0.1:9099';
const project = 'demo-udvoenie';
const suffix = Date.now();
const firstEmail = 'udvoenie-a-' + suffix + '@example.test';
const secondEmail = 'udvoenie-b-' + suffix + '@example.test';
const originalPassword = 'synthetic-start-123';
const resetPassword = 'synthetic-change-456';

async function codeFor(email, requestType) {
  const response = await fetch(emulator + '/emulator/v1/projects/' + project + '/oobCodes');
  assert.equal(response.status, 200);
  const { oobCodes } = await response.json();
  const match = oobCodes.findLast(code => code.email === email && code.requestType === requestType);
  assert(match, 'Missing emulator email action ' + requestType);
  return match.oobCode;
}

async function applyCode(path, payload) {
  const response = await fetch(emulator + '/identitytoolkit.googleapis.com/v1/accounts:' + path + '?key=fake-emulator-key', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  assert.equal(response.status, 200, await response.text());
}

async function run() {
  const configResponse = await fetch(origin + '/auth/config');
  const config = await configResponse.json();
  assert.equal(config.projectId, project);
  assert.equal(config.emulator, emulator);
  const social = process.env.UDVOENIE_EMULATOR_SOCIAL === '1';
  const browser = await chromium.launch({
    executablePath: process.env.PWA_CHROMIUM,
    args: process.env.PWA_CHROMIUM ? ['--no-sandbox'] : [],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      // The SDK loads Google's popup helper even against the loopback emulator.
      ignoreHTTPSErrors: social && new URL(origin).hostname === '127.0.0.1',
    });
    page.setDefaultTimeout(8000);
    let token;
    page.on('request', request => {
      if (new URL(request.url()).origin === origin && request.headers().authorization) {
        token = request.headers().authorization;
      }
    });
    await page.goto(origin + '/account.html');
    const button = name => page.getByRole('button', { name, exact: true });
    const fill = async (email, password) => {
      await page.getByLabel('Тестовый email').fill(email);
      await page.getByLabel('Пароль', { exact: true }).fill(password);
    };
    const session = credential => fetch(origin + '/session', { headers: { Authorization: credential } });
    const register = async email => {
      await button('Создать аккаунт').click();
      await fill(email, originalPassword);
      await button('Зарегистрироваться').click();
      await page.getByText('Письмо для подтверждения отправлено.').waitFor();
      const oobCode = await codeFor(email, 'VERIFY_EMAIL');
      await applyCode('update', { oobCode });
      await button('Проверить подтверждение').click();
      await page.getByRole('heading', { name: 'Согласие на обработку данных' }).waitFor();
      assert.equal((await session(token)).status, 401);
      const checkbox = page.getByRole('checkbox');
      assert.equal(await checkbox.isChecked(), false);
      await button('Сохранить согласие').click();
      await page.getByRole('heading', { name: 'Согласие на обработку данных' }).waitFor();
      assert.equal((await session(token)).status, 401);
      await checkbox.check();
      await button('Сохранить согласие').click();
      await page.getByRole('heading', { name: 'Вы вошли' }).waitFor();
      assert.equal(await page.locator('#account-email').innerText(), email);
      const response = await session(token);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      return (await response.json()).accountId;
    };

    const a = await register(firstEmail);
    const tokenA = token;
    await page.reload();
    await page.getByRole('heading', { name: 'Вы вошли' }).waitFor();
    await button('Выйти из аккаунта').click();
    await page.getByRole('heading', { name: 'Вход', exact: true }).waitFor();
    assert.equal(await page.locator('#account-email').textContent(), '');
    const claims = JSON.parse(Buffer.from(tokenA.split('.')[1], 'base64url'));
    assert(claims.exp > Date.now() / 1000);
    assert.equal((await session(tokenA)).status, 401);
    assert.equal((await session('Bearer broken')).status, 401);

    const b = await register(secondEmail);
    assert.notEqual(a, b);
    await button('Выйти из аккаунта').click();
    await page.getByRole('heading', { name: 'Вход', exact: true }).waitFor();
    await page.getByLabel('Тестовый email').fill(firstEmail);
    await button('Сбросить пароль').click();
    await page.getByText('Если аккаунт существует, на этот адрес придёт письмо.').waitFor();
    const oobCode = await codeFor(firstEmail, 'PASSWORD_RESET');
    await applyCode('resetPassword', { oobCode, newPassword: resetPassword });
    await fill(firstEmail, originalPassword);
    await button('Войти').click();
    await page.getByRole('status').filter({ hasText: /Проверьте email и пароль|Действие не выполнено/ }).waitFor();
    await fill(firstEmail, resetPassword);
    await button('Войти').click();
    await page.getByRole('heading', { name: 'Вы вошли' }).waitFor();
    assert.equal((await (await session(token)).json()).accountId, a);
    if (social) {
      for (const [provider, label] of [['Google', 'Google'], ['Apple', 'Apple']]) {
        await button('Выйти из аккаунта').click();
        await page.getByRole('heading', { name: 'Вход', exact: true }).waitFor();
        const opened = page.waitForEvent('popup');
        await button('Войти через ' + label).click();
        const popup = await opened;
        await popup.getByRole('button', { name: 'Add new account' }).click();
        await popup.getByRole('textbox').first().fill('social-' + provider.toLowerCase() + '-' + suffix + '@example.test');
        await popup.getByRole('button', { name: 'Sign in with ' + provider + '.com', exact: true }).click();
        await page.getByRole('heading', { name: 'Согласие на обработку данных' }).waitFor();
        await page.getByRole('checkbox').check();
        await button('Сохранить согласие').click();
        await page.getByRole('heading', { name: 'Вы вошли' }).waitFor();
        const account = (await (await session(token)).json()).accountId;
        assert(account && account !== a && account !== b);
        console.log(provider + ' emulated popup and PostgreSQL enrollment passed.');
      }
    }
    await page.goto(origin + '/');
    await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.getRegistration())?.active));
    await page.reload();
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const cachePaths = await page.evaluate(async () => {
      const names = await caches.keys();
      return (await Promise.all(names.map(async name => (await (await caches.open(name)).keys())
        .map(request => new URL(request.url).pathname)))).flat().sort();
    });
    assert.deepEqual(cachePaths, ['/', '/app.js', '/icon-192.png', '/icon.png', '/manifest.webmanifest', '/style.css']);
    await page.context().setOffline(true);
    await assert.rejects(page.goto(origin + '/account.html'));
    console.log('Firebase emulator browser: verification, explicit consent, logout, early rejection, switching, recovery and stable PostgreSQL account mapping passed.');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });

import { initializeApp } from 'firebase/app';
import {
  browserSessionPersistence, connectAuthEmulator, createUserWithEmailAndPassword, getAuth,
  GoogleAuthProvider, OAuthProvider, onAuthStateChanged, sendEmailVerification, sendPasswordResetEmail,
  setPersistence, signInWithEmailAndPassword, signInWithPopup, signOut,
} from 'firebase/auth';

const element = id => document.getElementById(id);
const screens = ['credentials', 'verification', 'consent-step', 'account-profile'];
const email = element('email');
const password = element('password');
const status = element('account-status');
let mode = 'sign-in';
let pending = false;

function show(screen) {
  for (const id of screens) element(id).hidden = id !== screen;
  element('logout').hidden = screen === 'credentials' || !screen;
  if (screen !== 'account-profile') element('account-email').textContent = '';
}

function message(text, error = false) {
  status.textContent = text;
  status.dataset.kind = error ? 'error' : 'info';
}

function changeMode() {
  const registering = mode === 'register';
  element('mode-title').textContent = registering ? 'Регистрация' : 'Вход';
  element('credentials-submit').textContent = registering ? 'Зарегистрироваться' : 'Войти';
  element('switch-mode').textContent = registering ? 'Уже есть аккаунт' : 'Создать аккаунт';
  password.autocomplete = registering ? 'new-password' : 'current-password';
}

function task(action) {
  return async event => {
    event.preventDefault();
    if (pending) return;
    pending = true;
    const buttons = [...document.querySelectorAll('button')];
    buttons.forEach(button => { button.disabled = true; });
    try {
      await action();
    } catch (error) {
      if (error?.code === 'auth/weak-password') message('Выберите пароль из шести или более символов.', true);
      else if (error?.code === 'auth/invalid-credential') message('Проверьте email и пароль.', true);
      else if (error?.code === 'auth/popup-closed-by-user') message('Окно входа закрыто.', true);
      else message('Действие не выполнено. Проверьте подключение и попробуйте ещё раз.', true);
    } finally {
      pending = false;
      buttons.forEach(button => { button.disabled = false; });
    }
  };
}

async function start() {
  const response = await fetch('/auth/config', { cache: 'no-store' });
  if (!response.ok) throw new Error('Account configuration unavailable');
  const config = await response.json();
  const auth = getAuth(initializeApp({ apiKey: config.apiKey, authDomain: config.authDomain, projectId: config.projectId }));
  auth.languageCode = 'ru';
  if (config.emulator) connectAuthEmulator(auth, config.emulator);
  await setPersistence(auth, browserSessionPersistence);

  element('apple').hidden = !config.appleEnabled;
  element('policy-version').textContent = 'Версия условий · ' + config.policyVersion;

  const call = async (user, path, method = 'GET', data) => fetch(path, {
    method,
    cache: 'no-store',
    headers: {
      Authorization: 'Bearer ' + await user.getIdToken(),
      ...(data ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });

  let generation = 0;
  const sync = async user => {
    const current = ++generation;
    show(null);
    if (!user) {
      element('accepted').checked = false;
      message('');
      show('credentials');
      return;
    }
    if (!user.emailVerified) {
      message('');
      show('verification');
      return;
    }
    message('Проверяем вход…');
    const session = await call(user, '/session');
    if (current !== generation || auth.currentUser !== user) return;
    if (session.ok) {
      element('account-email').textContent = user.email ?? '';
      message('');
      show('account-profile');
    } else if (session.status === 401) {
      element('accepted').checked = false;
      message('');
      show('consent-step');
    } else {
      message('Не удалось проверить аккаунт. Перезагрузите страницу.', true);
      element('logout').hidden = false;
    }
  };

  element('switch-mode').onclick = task(async () => {
    mode = mode === 'register' ? 'sign-in' : 'register';
    changeMode();
  });
  element('credentials-form').onsubmit = task(async () => {
    const address = email.value.trim();
    const secret = password.value;
    password.value = '';
    if (mode === 'register') {
      const { user } = await createUserWithEmailAndPassword(auth, address, secret);
      await sendEmailVerification(user);
      if (auth.currentUser === user && !user.emailVerified) message('Письмо для подтверждения отправлено.');
    } else {
      await signInWithEmailAndPassword(auth, address, secret);
    }
  });
  element('reset').onclick = task(async () => {
    if (!email.reportValidity() || !email.value.trim()) {
      email.focus();
      message('Введите email для сброса пароля.', true);
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.value.trim());
    } catch (error) {
      if (error?.code !== 'auth/user-not-found') throw error;
    }
    message('Если аккаунт существует, на этот адрес придёт письмо.');
  });
  element('resend').onclick = task(async () => {
    await sendEmailVerification(auth.currentUser);
    message('Письмо для подтверждения отправлено.');
  });
  element('verified').onclick = task(async () => {
    const user = auth.currentUser;
    await user.reload();
    await user.getIdToken(true);
    await sync(user);
    if (!user.emailVerified) message('Подтверждение пока не найдено.');
  });
  element('google').onclick = task(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
  });
  element('apple').onclick = task(async () => {
    await signInWithPopup(auth, new OAuthProvider('apple.com').addScope('email'));
  });
  element('consent-form').onsubmit = task(async () => {
    const user = auth.currentUser;
    const response = await call(user, '/registration', 'POST', {
      policyVersion: config.policyVersion, accepted: element('accepted').checked,
    });
    if (!response.ok) {
      message('Согласие не сохранено. Проверьте доступ тестового аккаунта или войдите снова.', true);
      return;
    }
    await sync(user);
  });
  element('logout').onclick = task(async () => {
    const user = auth.currentUser;
    const response = await call(user, '/logout', 'POST');
    if (!response.ok && response.status !== 401) throw new Error('Logout unavailable');
    email.value = '';
    password.value = '';
    element('accepted').checked = false;
    mode = 'sign-in';
    changeMode();
    await signOut(auth);
  });
  onAuthStateChanged(auth, user => {
    sync(user).catch(() => {
      if (auth.currentUser !== user) return;
      message('Не удалось проверить аккаунт. Перезагрузите страницу.', true);
      element('logout').hidden = !user;
    });
  });
}

start().catch(() => message('Вход недоступен в этой среде.', true));

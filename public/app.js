const locale = 'ru-RU';
const copy = {
  "loading": "Загрузка…",
  "progress": "Ваш прогресс",
  "writeTitle": "На что вы потратите деньги?",
  "writeDescription": "Представьте, что вам нужно потратить всю сумму сегодня. Опишите, на что, сколько и почему.",
  "spending": "Ваши траты",
  "draftSaved": "Черновик сохраняется в этом браузере.",
  "reflectAction": "Перейти к рефлексии",
  "help": "Не знаю, что делать",
  "hintTitle": "Начните с одного вопроса",
  "hintOne": "Что вы давно откладываете, хотя могли бы позволить себе это сегодня?",
  "hintTwo": "Что бы вы выбрали, если бы никому не нужно было объяснять этот выбор?",
  "hintThree": "Что изменилось бы, если бы часть денег можно было потратить на кого-то ещё?",
  "reflection": "Рефлексия дня",
  "reflectionDescription": "Ответьте на любой вопрос или продолжите, когда будете готовы.",
  "edit": "Изменить траты",
  "journal": "Дневник",
  "journalEmpty": "Здесь появятся траты и ответы за завершённые дни.",
  "export": "Скачать данные",
  "erase": "Удалить данные",
  "calculator": "Калькулятор",
  "calculatorDescription": "Посмотрите, как растёт сумма. Расчёт не меняет прогресс в игре.",
  "seed": "Стартовая сумма",
  "day": "День",
  "currency": "Валюта",
  "calculate": "Рассчитать",
  "brand": "Удвоение",
  "today": "Сегодня",
  "settings": "Настройки",
  "skip": "К содержимому",
  "navigation": "Разделы",
  "offline": "Нет сети. Дневник и упражнение доступны в этом браузере.",
  "disclaimer": "Игра для самопознания. Не заменяет консультацию психолога.",
  "appearance": "Оформление",
  "theme": "Тема",
  "system": "Как на устройстве",
  "light": "Светлая",
  "dark": "Тёмная",
  "currencies": "Валюты",
  "base": "Стартовая валюта",
  "local": "Ваша валюта",
  "rateNote": "Для пересчёта используются примерные курсы из прототипа.",
  "localData": "Данные на устройстве",
  "dataDescription": "Записи хранятся в этом профиле браузера. Любой, у кого есть доступ к этому профилю, может их прочитать.",
  "spendingExample": "Например, 600 $ на поездку с семьёй и 400 $ на обучение…",
  "themeError": "Браузер не смог сохранить тему.",
  "themeSaved": "Тема сохранена.",
  "currencySaved": "Валюта сохранена.",
  "exportStarted": "Загрузка файла началась.",
  "draftUnsaved": "Черновик пока не сохранён.",
  "loadError": "Не удалось загрузить данные этого браузера.",
  "saveError": "Браузер не смог сохранить изменения. Проверьте настройки хранилища.",
  "questionCommon": "Какой выбор дался вам легче всего и почему?",
  "questionWish": "Какое ваше желание стоит за одной из этих трат?",
  "questionSource": "Откуда могли бы прийти эти деньги и чего вы ожидали бы взамен?",
  "questionResponsibility": "За какие последствия своих трат вы готовы отвечать?",
  "questionLegacy": "Что из выбранного останется важным через десять лет?",
  "questionBoundaries": "Где вы бы провели границу между своими желаниями и ожиданиями других?",
  "questionLoss": "Что вы хотели бы сохранить, даже если сумма исчезнет?",
  "progressSuffix": " из 30 дней завершено",
  "progressName": "Завершённые дни",
  "completed": "30 дней завершено",
  "dayPrefix": "День ",
  "daySuffix": " из 30",
  "virtualAmount": "Виртуальная сумма на день",
  "rateSuffix": " · примерный курс",
  "openJournal": "Открыть дневник",
  "finishedTitle": "Вы прошли все 30 дней",
  "finishedDescription": "Вернитесь к своим решениям, чтобы увидеть, как менялись ваши приоритеты.",
  "shortDraft": "Опишите траты хотя бы несколькими словами.",
  "finish": "Завершить игру",
  "nextDay": "Следующий день · ",
  "milestonePrefix": "Итоги первых ",
  "milestoneSuffix": " дней",
  "milestonePrompt": "Какие темы повторяются в ваших решениях? Что изменилось, когда суммы выросли? Какой выбор вы хотели бы пересмотреть?",
  "print": "Печать / PDF",
  "journalCount": "Завершено дней: ",
  "journalCountSuffix": " из 30.",
  "erasePrompt": "Удалить все записи и черновики из этого браузера?",
  "eraseSuccess": "Записи и черновики удалены.",
  "eraseError": "Не удалось удалить данные. Проверьте настройки браузера."
};
const number = new Intl.NumberFormat(locale);
const decimalSeparator = number.formatToParts(0.1).find(part => part.type === 'decimal').value;
const fractionDigits = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
const themeKey = 'udvoenie:theme';
const rates = {
  USD: 1, EUR: 0.92, KZT: 500, RUB: 90, UAH: 41, GBP: 0.78,
  TRY: 34, PLN: 4, GEL: 2.7, UZS: 12700, AED: 3.67,
  BYN: 3.3, KGS: 87, AMD: 390, AZN: 1.7,
};
const totalDays = 30;
const storageKey = 'udvoenie:v1';
const milestones = [7, 14, 30];
const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const currencyFormat = new Map();
const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 2 });

function guessedCurrency() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const zones = {
    Almaty: 'KZT', Qyzylorda: 'KZT', Qostanay: 'KZT', Aqtau: 'KZT', Aqtobe: 'KZT', Oral: 'KZT',
    Moscow: 'RUB', Kiev: 'UAH', Kyiv: 'UAH', Tbilisi: 'GEL', Tashkent: 'UZS',
    Minsk: 'BYN', London: 'GBP', Istanbul: 'TRY', Warsaw: 'PLN', Dubai: 'AED',
    Bishkek: 'KGS', Yerevan: 'AMD', Baku: 'AZN',
  };
  if (zones[zone?.split('/').at(-1)]) return zones[zone.split('/').at(-1)];
  const region = new Intl.Locale(navigator.language).region;
  const regions = {
    KZ: 'KZT', RU: 'RUB', UA: 'UAH', GB: 'GBP', TR: 'TRY', PL: 'PLN', GE: 'GEL',
    UZ: 'UZS', AE: 'AED', BY: 'BYN', KG: 'KGS', AM: 'AMD', AZ: 'AZN',
  };
  if (regions[region]) return regions[region];
  return zone?.startsWith('Europe/') ? 'EUR' : 'USD';
}

function initialState() {
  return { base: 'USD', local: guessedCurrency(), entries: [], draft: '', answers: [], reflecting: false };
}

function load() {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : initialState();
  } catch {
    announce(copy.loadError, true);
    return initialState();
  }
}

let state = load();

function writeState(next) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
    state = next;
    notice.hidden = true;
    return true;
  } catch {
    announce(copy.saveError, true);
    return false;
  }
}

const dayAmount = (day, seed = 1000) => seed * 2 ** (day - 1);
const convert = (value, from, to) => value / rates[from] * rates[to];

function formatter(currency) {
  if (!currencyFormat.has(currency)) {
    currencyFormat.set(currency, new Intl.NumberFormat(locale, {
      style: 'currency', currency, maximumFractionDigits: 2, minimumFractionDigits: 0,
    }));
  }
  return currencyFormat.get(currency);
}

function money(amount, currency) {
  return formatter(currency).format(amount);
}

function amountLabel(value, currency) {
  if (value < 1e6) return money(value, currency);
  const symbol = formatter(currency);
  return compact.format(value) + ' ' + symbol.formatToParts(value).find(part => part.type === 'currency').value;
}

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content != null) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function fillSelect(node, options, selected) {
  node.replaceChildren(...options.map(code => new Option(code, code, false, code === selected)));
}

function showTemplate(target, id) {
  target.replaceChildren(document.getElementById(id).content.cloneNode(true));
  localize(target);
}

function localize(root) {
  for (const node of root.querySelectorAll('[data-i18n], [data-label], [data-placeholder]')) {
    if (node.dataset.i18n) node.textContent = copy[node.dataset.i18n];
    if (node.dataset.label) node.setAttribute('aria-label', copy[node.dataset.label]);
    if (node.dataset.placeholder) node.placeholder = copy[node.dataset.placeholder];
  }
}

function announce(message, error = false) {
  notice.dataset.kind = error ? 'error' : 'success';
  notice.hidden = false;
  notice.textContent = message;
}

function renderCurrencies(target, onChange) {
  showTemplate(target, 'currency-fields');
  const choices = { base: ['USD', 'EUR'], local: Object.keys(rates) };
  for (const key of Object.keys(choices)) {
    const input = target.querySelector('#' + key);
    fillSelect(input, choices[key], state[key]);
    input.disabled = key === 'base' && state.entries.length > 0;
    input.onchange = () => {
      if (writeState({ ...state, [key]: input.value })) onChange();
      else input.value = state[key];
    };
  }
}

function questionsFor(day) {
  const common = copy.questionCommon;
  if (day <= 7) return [common, copy.questionWish];
  if (day <= 14) return [common, copy.questionSource];
  if (day <= 22) return [copy.questionResponsibility, copy.questionLegacy];
  return [copy.questionBoundaries, copy.questionLoss];
}

function renderGame() {
  showTemplate(app, 'game');
  const completed = state.entries.length;
  const day = Math.min(totalDays, completed + 1);
  renderCurrencies(app.querySelector('.currency-fields'), () => {
    renderAmounts();
    const advance = app.querySelector('#advance');
    if (advance) advance.textContent = advanceLabel(day);
    announce(copy.currencySaved);
  });

  app.querySelector('#progress-label').textContent = number.format(completed) + copy.progressSuffix;
  const progress = app.querySelector('#progress');
  progress.value = completed;
  progress.setAttribute('aria-label', copy.progressName);
  const days = app.querySelector('#days');
  for (let n = 1; n <= totalDays; n++) {
    const tile = element('span', number.format(n), n <= completed ? 'done' : '');
    if (n === day && completed < totalDays) tile.setAttribute('aria-current', 'step');
    days.append(tile);
  }
  const exercise = app.querySelector('#exercise');
  app.querySelector('#day-label').textContent = completed === totalDays ? copy.completed : copy.dayPrefix + number.format(day) + copy.daySuffix;
  const amount = app.querySelector('#amount');
  const converted = app.querySelector('#converted');

  function renderAmounts() {
    const value = dayAmount(day);
    amount.textContent = amountLabel(value, state.base);
    amount.title = money(value, state.base);
    converted.textContent = state.base === state.local
      ? copy.virtualAmount
      : '≈ ' + amountLabel(convert(value, state.base, state.local), state.local) + copy.rateSuffix;
  }

  renderAmounts();
  if (completed === totalDays) {
    const journal = element('button', copy.openJournal, 'primary');
    journal.onclick = () => { location.hash = 'journal'; };
    exercise.append(element('h2', copy.finishedTitle), element('p', copy.finishedDescription), journal);
  } else if (state.reflecting) {
    renderReflection(exercise, day);
  } else {
    renderWriting(exercise);
  }
}

function renderWriting(target) {
  showTemplate(target, 'write');
  const field = target.querySelector('#spending');
  field.value = state.draft;
  field.oninput = () => {
    field.setCustomValidity('');
    const saved = writeState({ ...state, draft: field.value });
    target.querySelector('#draft-status').textContent = saved ? copy.draftSaved : copy.draftUnsaved;
  };
  const help = target.querySelector('#help');
  const hints = target.querySelector('#hints');
  help.setAttribute('aria-controls', 'hints');
  help.setAttribute('aria-expanded', 'false');
  help.onclick = () => {
    hints.hidden = !hints.hidden;
    help.setAttribute('aria-expanded', String(!hints.hidden));
  };
  target.querySelector('form').onsubmit = event => {
    event.preventDefault();
    if (field.value.trim().length < 5) {
      field.setCustomValidity(copy.shortDraft);
      field.reportValidity();
      return;
    }
    if (writeState({ ...state, draft: field.value.trim(), reflecting: true })) {
      renderGame();
      focusHeading();
    }
  };
}

function advanceLabel(day) {
  return day === totalDays ? copy.finish : copy.nextDay + amountLabel(dayAmount(day + 1), state.base);
}

function renderReflection(target, day) {
  showTemplate(target, 'reflect');
  target.querySelector('#saved-spending').textContent = state.draft;
  const cards = target.querySelector('#questions');
  const prompts = questionsFor(day);
  const fields = prompts.map((prompt, index) => {
    const label = element('label', prompt);
    const field = element('textarea');
    field.id = 'answer-' + index;
    field.rows = 2;
    field.maxLength = 4000;
    field.value = state.answers[index] ?? '';
    field.oninput = () => writeState({ ...state, answers: fields.map(input => input.value) });
    label.htmlFor = field.id;
    cards.append(label, field);
    return field;
  });
  target.querySelector('#edit').onclick = () => {
    if (writeState({ ...state, answers: fields.map(field => field.value), reflecting: false })) {
      renderGame();
      app.querySelector('#spending').focus();
    }
  };
  const advance = target.querySelector('#advance');
  advance.textContent = advanceLabel(day);
  advance.onclick = () => {
    const entry = {
      day, base: state.base, amount: dayAmount(day), spending: state.draft,
      reflection: prompts.map((question, index) => ({ question, answer: fields[index].value.trim() })),
    };
    if (writeState({ ...state, entries: [...state.entries, entry], draft: '', answers: [], reflecting: false })) {
      renderGame();
      focusHeading();
      window.scrollTo(0, 0);
    }
  };
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = element('a');
  link.href = url;
  link.download = 'udvoenie.json';
  link.click();
  announce(copy.exportStarted);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderJournal() {
  showTemplate(app, 'journal');
  const list = app.querySelector('#entries');
  const checkpoints = app.querySelector('#checkpoints');
  const print = [];
  for (const milestone of milestones.filter(value => value <= state.entries.length)) {
    const details = element('details');
    details.append(element('summary', copy.milestonePrefix + number.format(milestone) + copy.milestoneSuffix));
    details.append(element('p', copy.milestonePrompt));
    const button = element('button', copy.print);
    button.onclick = () => {
      const rows = [...list.children];
      const expanded = rows.map(row => row.open);
      rows.forEach((row, index) => {
        row.hidden = index >= milestone;
        row.open = index < milestone;
      });
      print.forEach(node => { node.hidden = node !== details; });
      window.print();
      rows.forEach((row, index) => {
        row.hidden = false;
        row.open = expanded[index];
      });
      print.forEach(node => { node.hidden = false; });
    };
    details.append(button);
    print.push(details);
    checkpoints.append(details);
  }
  if (state.entries.length) {
    app.querySelector('#journal-intro').textContent = copy.journalCount + number.format(state.entries.length) + copy.journalCountSuffix;
  }
  for (const entry of state.entries) {
    const details = element('details');
    details.append(element('summary', copy.dayPrefix + number.format(entry.day) + ' · ' + money(entry.amount, entry.base)));
    details.append(element('p', entry.spending, 'entry-text'));
    for (const { question, answer } of entry.reflection) {
      if (answer) details.append(element('strong', question), element('p', answer, 'entry-text'));
    }
    list.append(details);
  }
  bindDataActions(renderJournal);
}

function bindDataActions(render) {
  app.querySelector('#export').onclick = exportData;
  app.querySelector('#erase').onclick = () => {
    if (!window.confirm(copy.erasePrompt)) return;
    try {
      localStorage.removeItem(storageKey);
      state = initialState();
      render();
      focusHeading();
      announce(copy.eraseSuccess);
    } catch {
      announce(copy.eraseError, true);
    }
  };
}

function renderCalculator() {
  showTemplate(app, 'calculator');
  const currency = app.querySelector('#calc-currency');
  fillSelect(currency, Object.keys(rates), state.base);
  const output = app.querySelector('#calc-result');
  const calculate = () => {
    const seed = app.querySelector('#seed').valueAsNumber;
    const day = app.querySelector('#calc-day').valueAsNumber;
    const cents = BigInt(Math.round(seed * 100)) * (2n ** BigInt(day - 1));
    const parts = formatter(currency.value).formatToParts(cents / 100n);
    const fraction = cents % 100n;
    if (fraction) {
      const lastDigit = parts.findLast(part => part.type === 'integer');
      lastDigit.value += decimalSeparator + fractionDigits.format(fraction);
    }
    output.textContent = parts.map(part => part.value).join('');
  };
  app.querySelector('#calc-form').onsubmit = event => {
    event.preventDefault();
    calculate();
  };
  calculate();
}

function focusHeading() {
  const target = app.querySelector('#exercise h2') ?? app.querySelector('h1');
  if (target) {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
}

const themes = ['system', 'light', 'dark'];
let theme = 'system';
try {
  const saved = localStorage.getItem(themeKey);
  if (themes.includes(saved)) theme = saved;
} catch {
  // The system theme remains usable when storage is blocked.
}

function applyTheme() {
  document.documentElement.dataset.theme = theme;
  const dark = theme === 'dark' || (theme === 'system' && systemTheme.matches);
  document.querySelector('meta[name="theme-color"]').content = dark ? '#191f1b' : '#f8f4ec';
}

function renderSettings() {
  showTemplate(app, 'settings');
  const select = app.querySelector('#theme');
  select.replaceChildren(...themes.map(value => new Option(copy[value], value, false, value === theme)));
  select.onchange = () => {
    try {
      localStorage.setItem(themeKey, select.value);
      theme = select.value;
      applyTheme();
      announce(copy.themeSaved);
    } catch {
      select.value = theme;
      announce(copy.themeError, true);
    }
  };
  renderCurrencies(app.querySelector('.currency-fields'), () => announce(copy.currencySaved));
  bindDataActions(renderSettings);
}

const routes = new Map([
  ['today', renderGame], ['journal', renderJournal], ['calculator', renderCalculator], ['settings', renderSettings],
]);
let activeRoute;
function route(focus = true) {
  const requested = location.hash.slice(1);
  if (requested === 'app' && activeRoute) return;
  const view = routes.has(requested) ? requested : 'today';
  if (requested && requested !== view && requested !== 'app') history.replaceState(null, '', '#today');
  if (activeRoute === view) return;
  if (activeRoute) notice.hidden = true;
  activeRoute = view;
  routes.get(view)();
  document.title = copy[view] + ' · ' + copy.brand;
  document.querySelectorAll('nav [data-view]').forEach(link => {
    if (link.dataset.view === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (focus) {
    window.scrollTo(0, 0);
    const heading = app.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

localize(document);
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
systemTheme.addEventListener('change', applyTheme);
applyTheme();
function updateConnectivity() {
  document.querySelector('#offline').hidden = navigator.onLine;
}
window.addEventListener('online', updateConnectivity);
window.addEventListener('offline', updateConnectivity);
window.addEventListener('hashchange', () => route());
updateConnectivity();
route(false);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

import { prepareField, paint } from './display.js';
import { DIRECTIONS } from './data.js';
import { newRound, slide, putNumber, noMoves } from './board.js';
import { travel, highlight } from './display.js';
import { readSession, writeSession } from './storage.js';
import { showTable } from './display.js';

prepareField();

let session = { schema: 1, current: newRound(), backup: null, scores: [] };
let screen = 'play';
let locked = false;
const playScreen = document.querySelector('#play-screen');
const scoreScreen = document.querySelector('#score-screen');
const ending = document.querySelector('#ending');
const field = document.querySelector('#field');
const actions = document.querySelector('#actions');
const warning = document.querySelector('#warning');

const loaded = readSession(session);
session = loaded.session;
warning.textContent = loaded.warning;

function remember() {
  warning.textContent = writeSession(session);
}

function update() {
  const round = session.current;
  const stopped = noMoves(round.tiles);
  paint(round.tiles);
  document.querySelector('#total').textContent = round.total;
  playScreen.hidden = screen !== 'play';
  scoreScreen.hidden = screen !== 'scores';
  const wasHidden = ending.hidden;
  ending.hidden = !stopped;
  actions.hidden = stopped;
  field.style.touchAction = stopped ? 'auto' : 'none';
  document.querySelector('#hint').textContent = stopped ? 'Нет соседних равных чисел и свободных клеток.' : 'Перемещай плитки стрелками.';
  if (!stopped) document.querySelector('#hint').textContent = 'Стрелки на компьютере, свайпы на телефоне.';
  document.querySelectorAll('[data-command="new"]').forEach(button => { button.disabled = locked; });
  document.querySelector('[data-command="play"]').disabled = locked;
  document.querySelectorAll('[data-command="scores"]').forEach(button => { button.disabled = locked; });
  document.querySelector('#score-form').hidden = !stopped || round.submitted;
  document.querySelector('#submitted').textContent = round.submitted ? 'Ваш рекорд сохранён.' : 'Запиши результат, чтобы он попал в таблицу.';
  document.querySelector('[data-command="back"]').disabled = locked || stopped || !session.backup;
  if (stopped) {
    document.querySelector('#round-score').textContent = round.total;
    if (wasHidden && screen === 'play') document.querySelector('#ending-title').focus();
  }
}

async function turn(key) {
  if (locked || screen !== 'play' || noMoves(session.current.tiles)) return;
  const change = slide(session.current.tiles, key);
  if (!change.changed) return;
  session.backup = structuredClone(session.current);
  session.current.tiles = change.tiles;
  session.current.total += change.earned;
  putNumber(session.current.tiles);
  remember();
  locked = true;
  document.querySelectorAll('[data-command]').forEach(button => { button.disabled = true; });
  try {
    await travel(change.targets);
  } catch (error) {
    console.warn('Анимация прервана, показываю итог хода:', error);
  }
  locked = false;
  update();
  highlight(change.combined);
}

function begin() {
  if (locked) return;
  session.current = newRound();
  session.backup = null;
  screen = 'play';
  document.querySelector('#score-form').reset();
  document.querySelector('#submit-error').textContent = '';
  remember();
  update();
  document.querySelector('#actions [data-command="new"]').focus();
}

document.addEventListener('keydown', event => {
  if (!(event.key in DIRECTIONS) || event.ctrlKey || event.metaKey || event.altKey ||
    event.target.matches('input, textarea, select') || event.target.isContentEditable || screen !== 'play') return;
  event.preventDefault();
  turn(event.key);
});

document.querySelector('main').addEventListener('click', event => {
  const button = event.target.closest('[data-command]');
  if (!button || button.disabled || locked) return;
  const command = button.dataset.command;
  if (command === 'new') begin();
  if (command === 'scores') {
    screen = 'scores';
    showTable(session.scores);
    update();
    document.querySelector('#scores-heading').focus();
  }
  if (command === 'play') {
    screen = 'play';
    update();
    const target = noMoves(session.current.tiles) ? '#ending-title' : '#actions [data-command="scores"]';
    document.querySelector(target).focus();
  }
  if (command === 'back' && session.backup && !noMoves(session.current.tiles)) {
    session.current = session.backup;
    session.backup = null;
    remember();
    update();
    document.querySelector('#hint').textContent = 'Вернул положение до последнего хода.';
  }
});

let touch = null;
field.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || locked || screen !== 'play' || noMoves(session.current.tiles)) return;
  touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
  field.setPointerCapture(event.pointerId);
});
field.addEventListener('pointerup', event => {
  if (!touch || touch.id !== event.pointerId) return;
  const dx = event.clientX - touch.x;
  const dy = event.clientY - touch.y;
  touch = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
  const key = Math.abs(dx) > Math.abs(dy)
    ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft')
    : (dy > 0 ? 'ArrowDown' : 'ArrowUp');
  turn(key);
});
field.addEventListener('pointercancel', () => { touch = null; });
field.addEventListener('lostpointercapture', () => { touch = null; });

document.querySelector('#score-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!noMoves(session.current.tiles) || session.current.submitted) return;
  const player = document.querySelector('#nickname').value.trim();
  const error = document.querySelector('#submit-error');
  if (!player || player.length > 20) {
    error.textContent = 'Нужно имя: до 20 символов, не одни пробелы.';
    document.querySelector('#nickname').focus();
    return;
  }
  const record = { round: session.current.round, player, points: session.current.total, at: new Date().toISOString() };
  const scores = session.scores.filter(item => item.round !== record.round);
  scores.push(record);
  scores.sort((first, second) => second.points - first.points || first.at.localeCompare(second.at));
  const next = { ...session, current: { ...session.current, submitted: true }, scores: scores.slice(0, 10) };
  const message = writeSession(next);
  if (message) {
    error.textContent = 'Запись не сохранена. Проверь, разрешено ли браузеру хранить данные, и повтори попытку.';
    warning.textContent = message;
    return;
  }
  session = next;
  warning.textContent = '';
  error.textContent = '';
  update();
  document.querySelector('#ending [data-command="new"]').focus();
});

update();

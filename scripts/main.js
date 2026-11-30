import { prepareField, paint } from './display.js';
import { DIRECTIONS } from './data.js';
import { newRound, slide, putNumber, noMoves } from './board.js';
import { travel, highlight } from './display.js';
import { readSession, writeSession } from './storage.js';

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
  if (stopped) {
    document.querySelector('#round-score').textContent = round.total;
    if (wasHidden && screen === 'play') document.querySelector('#ending-title').focus();
  }
}

async function turn(key) {
  if (locked || screen !== 'play' || noMoves(session.current.tiles)) return;
  const change = slide(session.current.tiles, key);
  if (!change.changed) return;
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


update();

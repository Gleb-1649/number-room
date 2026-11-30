import { prepareField, paint } from './display.js';
import { DIRECTIONS } from './data.js';
import { newRound, slide, putNumber, noMoves } from './board.js';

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
  locked = true;
  document.querySelectorAll('[data-command]').forEach(button => { button.disabled = true; });
  locked = false;
  update();
}

function begin() {
  if (locked) return;
  session.current = newRound();
  session.backup = null;
  screen = 'play';
  document.querySelector('#score-form').reset();
  document.querySelector('#submit-error').textContent = '';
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



update();

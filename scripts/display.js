import { WIDTH, PALETTE } from './data.js';

const elements = new Map();
const layer = document.querySelector('#numbers');
const template = document.querySelector('#number-template');

export function prepareField() {
  const slots = document.querySelector('#slots');
  for (let position = 0; position < WIDTH * WIDTH; position++) {
    const square = document.createElement('div');
    square.className = 'slot';
    slots.append(square);
  }
}

export function paint(tiles) {
  for (const [id, element] of elements) {
    if (!tiles.some(tile => tile.id === id)) {
      element.remove();
      elements.delete(id);
    }
  }
  for (const tile of tiles) {
    if (!elements.has(tile.id)) {
      const element = template.content.firstElementChild.cloneNode(true);
      layer.append(element);
      elements.set(tile.id, element);
    }
    const element = elements.get(tile.id);
    element.textContent = tile.number;
    element.dataset.x = tile.x;
    element.dataset.y = tile.y;
    element.classList.toggle('long', tile.number >= 1024);
    element.style.left = `calc(${tile.x} * (100% + var(--space)) / 4)`;
    element.style.top = `calc(${tile.y} * (100% + var(--space)) / 4)`;
    const shade = Math.log2(tile.number) - 1;
    element.style.backgroundColor = PALETTE[shade] || `hsl(${(shade * 53) % 360} 38% 28%)`;
    element.style.color = shade < 4 ? '#38291f' : '#fff';
    element.setAttribute('aria-label', `${tile.number}, ряд ${tile.y + 1}, место ${tile.x + 1}`);
  }
}

export async function travel(targets) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const step = (layer.clientWidth + parseFloat(getComputedStyle(layer).getPropertyValue('--space'))) / WIDTH;
  const animations = [];
  for (const [id, destination] of Object.entries(targets)) {
    const element = elements.get(id);
    if (!element) continue;
    const dx = (destination.x - Number(element.dataset.x)) * step;
    const dy = (destination.y - Number(element.dataset.y)) * step;
    animations.push(element.animate([
      { transform: 'translate(0, 0)' },
      { transform: `translate(${dx}px, ${dy}px)` }
    ], { duration: 170, easing: 'ease-out', fill: 'forwards' }));
  }
  await Promise.all(animations.map(animation => animation.finished));
  animations.forEach(animation => animation.cancel());
}

export function highlight(ids) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  ids.forEach(id => {
    elements.get(id)?.animate([
      { transform: 'scale(1)' }, { transform: 'scale(1.13)' }, { transform: 'scale(1)' }
    ], { duration: 180 });
  });
}

export function showTable(scores) {
  const body = document.querySelector('#score-rows');
  body.replaceChildren();
  scores.forEach(score => {
    const fragment = document.querySelector('#score-template').content.cloneNode(true);
    fragment.querySelector('.person').textContent = score.player;
    fragment.querySelector('.points').textContent = score.points;
    fragment.querySelector('.date').textContent = new Date(score.at).toLocaleDateString('ru-RU');
    body.append(fragment);
  });
  document.querySelector('#empty-scores').hidden = scores.length > 0;
  document.querySelector('#score-table').hidden = scores.length === 0;
}

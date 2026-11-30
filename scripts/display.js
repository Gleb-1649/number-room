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



import { WIDTH, DIRECTIONS } from './data.js';

export function putNumber(tiles, random = Math.random) {
  const spots = [];
  for (let cell = 0; cell < WIDTH * WIDTH; cell++) {
    const x = cell % WIDTH;
    const y = Math.floor(cell / WIDTH);
    if (!tiles.some(tile => tile.x === x && tile.y === y)) spots.push({ x, y });
  }
  if (!spots.length) return;
  const position = spots[Math.floor(random() * spots.length)];
  tiles.push({ ...position, number: random() < 0.85 ? 2 : 4, id: crypto.randomUUID() });
}

export function newRound() {
  const tiles = [];
  putNumber(tiles);
  putNumber(tiles);
  return { tiles, total: 0, round: crypto.randomUUID(), submitted: false };
}

export function slide(tiles, key) {
  const { axis, reverse } = DIRECTIONS[key];
  const fixed = axis === 'x' ? 'y' : 'x';
  const result = [];
  const targets = {};
  const combined = [];
  let earned = 0;
  for (let band = 0; band < WIDTH; band++) {
    const row = tiles.filter(tile => tile[fixed] === band)
      .sort((a, b) => reverse ? b[axis] - a[axis] : a[axis] - b[axis])
      .map(tile => ({ ...tile, members: [tile.id] }));
    // Сначала соединяем соседние пары, затем повторяем проход по короткому ряду.
    let again = true;
    while (again) {
      again = false;
      let index = 0;
      while (index < row.length - 1) {
        if (row[index].number === row[index + 1].number) {
          row[index].number *= 2;
          earned += row[index].number;
          row[index].members.push(...row[index + 1].members);
          row.splice(index + 1, 1);
          again = true;
        }
        index++;
      }
    }
    row.forEach((tile, position) => {
      tile[axis] = reverse ? WIDTH - 1 - position : position;
      tile.members.forEach(id => { targets[id] = { x: tile.x, y: tile.y }; });
      if (tile.members.length > 1) combined.push(tile.id);
      const { members, ...numberTile } = tile;
      result.push(numberTile);
    });
  }
  const changed = result.length !== tiles.length || result.some(tile => {
    const old = tiles.find(item => item.id === tile.id);
    return old.x !== tile.x || old.y !== tile.y || old.number !== tile.number;
  });
  return { tiles: result, earned, changed, targets, combined };
}

export function noMoves(tiles) {
  if (tiles.length < WIDTH * WIDTH) return false;
  return !tiles.some(tile => tiles.some(other =>
    tile.number === other.number && Math.abs(tile.x - other.x) + Math.abs(tile.y - other.y) === 1
  ));
}

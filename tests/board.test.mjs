import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { slide, putNumber, noMoves } from '../scripts/board.js';

function row(numbers) {
  return numbers.map((number, x) => ({ id: `tile-${x}`, number, x, y: 1 }));
}

test('16,16,2,2 вправо: 32 и 4 с правильными координатами', () => {
  const result = slide(row([16, 16, 2, 2]), 'ArrowRight');
  assert.equal(result.earned, 36);
  assert.deepEqual(result.tiles.map(tile => [tile.number, tile.x]), [[4, 3], [32, 2]]);
});

test('новые числа тоже складываются во время текущего хода', () => {
  const result = slide(row([4, 4, 4, 4]), 'ArrowLeft');
  assert.equal(result.tiles.length, 1);
  assert.equal(result.tiles[0].number, 16);
  assert.equal(result.earned, 32);
  assert.equal(Object.keys(result.targets).length, 4);
});

test('колонка двоек складывается в обе стороны', () => {
  const column = row([2, 2, 2, 2]).map((tile, y) => ({ ...tile, x: 2, y }));
  const top = slide(column, 'ArrowUp');
  const bottom = slide(column, 'ArrowDown');
  assert.equal(top.tiles[0].y, 0);
  assert.equal(bottom.tiles[0].y, 3);
  assert.equal(top.earned, 16);
  assert.equal(bottom.tiles[0].number, 8);
});

test('сдвиг не меняет входные объекты; стоящая у края плитка остаётся', () => {
  const tiles = row([8]);
  const copy = structuredClone(tiles);
  assert.equal(slide(tiles, 'ArrowLeft').changed, false);
  slide(tiles, 'ArrowRight');
  assert.deepEqual(tiles, copy);
});

test('свободное место получает новое число, занятое не трогаем', () => {
  const tiles = row([32]);
  putNumber(tiles, () => 0.99);
  assert.equal(tiles.length, 2);
  assert.equal(tiles[0].number, 32);
  assert.equal(tiles[1].number, 4);
  assert.equal(tiles[1].y, 3);
});

test('полный шахматный узор не допускает ходов', () => {
  const tiles = Array.from({ length: 16 }, (_, position) => {
    const x = position % 4;
    const y = Math.floor(position / 4);
    return { id: String(position), x, y, number: (x + y) % 2 ? 4 : 2 };
  });
  assert.equal(noMoves(tiles), true);
  tiles[0].number = 4;
  assert.equal(noMoves(tiles), false);
  tiles.pop();
  assert.equal(noMoves(tiles), false);
});

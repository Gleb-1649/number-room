import { STORE_NAME } from './data.js';

function checkRound(round) {
  if (!round || !Array.isArray(round.tiles) || round.tiles.length < 1 || round.tiles.length > 16 ||
    typeof round.round !== 'string' || !round.round || typeof round.submitted !== 'boolean' ||
    !Number.isSafeInteger(round.total) || round.total < 0) return false;
  const places = new Set();
  const identifiers = new Set();
  for (const tile of round.tiles) {
    if (!tile || typeof tile.id !== 'string' || !tile.id ||
      !Number.isInteger(tile.x) || tile.x < 0 || tile.x > 3 ||
      !Number.isInteger(tile.y) || tile.y < 0 || tile.y > 3 ||
      !Number.isSafeInteger(tile.number) || tile.number < 2 || !Number.isInteger(Math.log2(tile.number))) return false;
    places.add(tile.y * 4 + tile.x);
    identifiers.add(tile.id);
  }
  return places.size === round.tiles.length && identifiers.size === round.tiles.length;
}

function checkScores(scores) {
  return Array.isArray(scores) && scores.length <= 10 && scores.every(score =>
    score && typeof score.round === 'string' && typeof score.player === 'string' &&
    score.player.trim().length > 0 && score.player.length <= 20 &&
    Number.isSafeInteger(score.points) && score.points >= 0 &&
    typeof score.at === 'string' && Number.isFinite(Date.parse(score.at))
  ) && new Set(scores.map(score => score.round)).size === scores.length;
}

export function writeSession(session) {
  try {
    localStorage.setItem(STORE_NAME, JSON.stringify(session));
    return '';
  } catch (error) {
    console.warn('Хранилище недоступно:', error);
    return 'Не получилось записать данные в браузер. После обновления страницы последние изменения могут пропасть.';
  }
}

export function readSession(fallback) {
  try {
    const text = localStorage.getItem(STORE_NAME);
    if (text === null) return { session: fallback, warning: writeSession(fallback) };
    const session = JSON.parse(text);
    if (!session || session.schema !== 1 || !checkRound(session.current) ||
      !(session.backup === null || checkRound(session.backup) && session.backup.round === session.current.round) ||
      !checkScores(session.scores)) throw new Error('Сохранение имеет неверную структуру');
    session.scores.sort((first, second) => second.points - first.points || first.at.localeCompare(second.at));
    return { session, warning: '' };
  } catch (error) {
    console.warn('Сохранение не прочитано:', error);
    return { session: fallback, warning: 'Сохранённая партия недоступна или повреждена. Открыта новая; данные обновятся после следующего действия.' };
  }
}

import { shuffle } from './util.js';

const LIVES = 3;

const sizeFor = (lvl) => (lvl < 4 ? 3 : lvl < 8 ? 4 : lvl < 13 ? 5 : 6);
const cellsFor = (lvl) => Math.min(2 + lvl, Math.floor(sizeFor(lvl) ** 2 * 0.6));

export function start(root, opts, finish) {
  let level = 1, lives = LIVES, done = false;
  let hitsTotal = 0, missesTotal = 0, bestLevel = 0;
  const timeouts = [];
  const t0 = performance.now();
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timeouts.push(id); };

  root.innerHTML = `
    <div class="hud"><span>Уровень <b id="mm-l">1</b></span><span>❤ <b id="mm-lives">${LIVES}</b></span></div>
    <div class="center muted" id="mm-msg"></div>
    <div class="mm-grid" id="mm-grid"></div>`;
  const $ = (id) => root.querySelector(id);

  const finishGame = () => {
    if (done) return;
    done = true;
    const total = hitsTotal + missesTotal;
    finish({
      score: bestLevel,
      accuracy: total ? hitsTotal / total : 0,
      durationMs: performance.now() - t0,
      details: { max_level: bestLevel, hits: hitsTotal, misses: missesTotal },
    });
  };

  function round() {
    if (done) return;
    const size = sizeFor(level), n = cellsFor(level);
    const grid = $('#mm-grid');
    grid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    grid.innerHTML = '';
    $('#mm-l').textContent = level;
    $('#mm-lives').textContent = lives;
    $('#mm-msg').textContent = 'Запоминайте…';

    const cells = [];
    for (let i = 0; i < size * size; i++) {
      const b = document.createElement('button');
      b.className = 'mm-cell';
      b.disabled = true;
      grid.appendChild(b);
      cells.push(b);
    }
    const target = new Set(shuffle([...cells.keys()]).slice(0, n));
    const found = new Set();
    let mistakes = 0, accepting = false;

    later(() => target.forEach((i) => cells[i].classList.add('lit')), 500);
    later(() => {
      target.forEach((i) => cells[i].classList.remove('lit'));
      $('#mm-msg').textContent = `Отметьте ${n} клеток`;
      cells.forEach((c) => (c.disabled = false));
      accepting = true;
    }, 500 + 1000 + n * 150);

    const endRound = (success) => {
      accepting = false;
      cells.forEach((c) => (c.disabled = true));
      target.forEach((i) => { if (!found.has(i)) cells[i].classList.add('lit'); });
      if (success) {
        bestLevel = Math.max(bestLevel, level);
        level++;
        $('#mm-msg').textContent = 'Верно!';
        later(round, 900);
      } else {
        lives--;
        $('#mm-lives').textContent = lives;
        $('#mm-msg').textContent = 'Ошибка';
        if (lives <= 0) later(finishGame, 1100);
        else later(round, 1300); // тот же уровень, новый узор
      }
    };

    cells.forEach((c, i) =>
      c.addEventListener('click', () => {
        if (!accepting || c.classList.contains('ok') || c.classList.contains('bad')) return;
        if (target.has(i)) {
          found.add(i); hitsTotal++;
          c.classList.add('ok');
          if (found.size === n) endRound(true);
        } else {
          missesTotal++; mistakes++;
          c.classList.add('bad');
          endRound(false);
        }
      })
    );
  }
  round();

  return () => { done = true; timeouts.forEach(clearTimeout); };
}

import { pick } from './util.js';

const DURATION = 45;
const COLORS = [
  { name: 'Красный', css: '#ff5c5c' },
  { name: 'Синий', css: '#5c8cff' },
  { name: 'Зелёный', css: '#3ecf8e' },
  { name: 'Жёлтый', css: '#ffd25c' },
];

export function start(root, opts, finish) {
  let correct = 0, wrong = 0, left = DURATION, done = false;
  const rtCongruent = [], rtIncongruent = [];
  let cur = null, shownAt = 0;
  const t0 = performance.now();

  root.innerHTML = `
    <div class="hud"><span>⏱ <b id="st-t">${DURATION}</b> с</span><span>✔ <b id="st-c">0</b> · ✖ <b id="st-w">0</b></span></div>
    <div class="stroop-word" id="st-word"></div>
    <div class="stroop-btns">
      ${COLORS.map((c, i) => `<button class="btn ghost" data-i="${i}">${i + 1}. ${c.name}</button>`).join('')}
    </div>
    <div class="feedback" id="st-fb"></div>`;
  const $ = (id) => root.querySelector(id);

  const next = () => {
    const word = pick(COLORS);
    const incongruent = Math.random() < 0.7;
    const ink = incongruent ? pick(COLORS.filter((c) => c !== word)) : word;
    cur = { word, ink, incongruent };
    const el = $('#st-word');
    el.textContent = word.name;
    el.style.color = ink.css;
    shownAt = performance.now();
  };
  next();

  const answer = (i) => {
    if (done) return;
    const ok = COLORS[i] === cur.ink;
    const rt = performance.now() - shownAt;
    const fb = $('#st-fb');
    if (ok) {
      correct++;
      (cur.incongruent ? rtIncongruent : rtCongruent).push(rt);
      fb.textContent = '';
    } else {
      wrong++;
      fb.textContent = 'Ошибка';
      fb.className = 'feedback bad';
    }
    $('#st-c').textContent = correct;
    $('#st-w').textContent = wrong;
    next();
  };

  const avg = (a) => (a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : null);

  const finishGame = () => {
    if (done) return;
    done = true;
    clearInterval(timer);
    document.removeEventListener('keydown', onKey);
    const total = correct + wrong;
    const rtC = avg(rtCongruent), rtI = avg(rtIncongruent);
    finish({
      score: Math.max(0, correct - wrong),
      accuracy: total ? correct / total : 0,
      durationMs: performance.now() - t0,
      details: {
        correct, wrong, total,
        rt_congruent_ms: rtC,
        rt_incongruent_ms: rtI,
        stroop_effect_ms: rtC != null && rtI != null ? rtI - rtC : null,
      },
    });
  };

  const timer = setInterval(() => {
    left--;
    $('#st-t').textContent = left;
    if (left <= 0) finishGame();
  }, 1000);

  root.querySelectorAll('button[data-i]').forEach((b) =>
    b.addEventListener('click', () => answer(Number(b.dataset.i)))
  );
  const onKey = (e) => {
    const i = Number(e.key) - 1;
    if (i >= 0 && i < COLORS.length) answer(i);
  };
  document.addEventListener('keydown', onKey);

  return () => { done = true; clearInterval(timer); document.removeEventListener('keydown', onKey); };
}

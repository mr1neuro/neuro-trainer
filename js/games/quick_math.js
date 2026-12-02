import { rnd, pick } from './util.js';

const DURATION = 60;

function makeProblem(level) {
  const ops = level < 2 ? ['+', '-'] : level < 4 ? ['+', '-', '×'] : ['+', '-', '×', '÷'];
  const op = pick(ops);
  const max = 10 + level * 10;
  let a, b, ans;
  if (op === '+') { a = rnd(2, max); b = rnd(2, max); ans = a + b; }
  else if (op === '-') { a = rnd(5, max); b = rnd(1, a); ans = a - b; }
  else if (op === '×') { const m = Math.min(5 + level * 2, 15); a = rnd(2, m); b = rnd(2, m); ans = a * b; }
  else { b = rnd(2, Math.min(4 + level * 2, 12)); ans = rnd(2, Math.min(5 + level * 2, 15)); a = b * ans; }
  return { text: `${a} ${op} ${b}`, ans };
}

export function start(root, opts, finish) {
  let correct = 0, wrong = 0, level = 0, left = DURATION;
  let problem = makeProblem(0);
  let shownAt = performance.now();
  const times = [];
  const t0 = performance.now();
  let done = false;

  root.innerHTML = `
    <div class="hud"><span>⏱ <b id="qm-t">${DURATION}</b> с</span><span>✔ <b id="qm-c">0</b> · ✖ <b id="qm-w">0</b></span></div>
    <div class="big" id="qm-q"></div>
    <input id="qm-in" class="input big-input" type="text" inputmode="numeric" autocomplete="off" placeholder="Ответ + Enter">
    <div class="feedback" id="qm-fb"></div>`;

  const $ = (id) => root.querySelector(id);
  const input = $('#qm-in');
  const show = () => { $('#qm-q').textContent = problem.text + ' = ?'; input.value = ''; shownAt = performance.now(); };
  show();
  input.focus();

  const finishGame = () => {
    if (done) return;
    done = true;
    clearInterval(timer);
    const total = correct + wrong;
    finish({
      score: correct,
      accuracy: total ? correct / total : 0,
      durationMs: performance.now() - t0,
      details: {
        correct, wrong, total,
        avg_time_ms: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null,
        max_level: level,
      },
    });
  };

  const timer = setInterval(() => {
    left--;
    $('#qm-t').textContent = left;
    if (left <= 0) finishGame();
  }, 1000);

  const onKey = (e) => {
    if (e.key !== 'Enter' || done) return;
    const v = input.value.trim();
    if (v === '') return;
    const ok = Number(v) === problem.ans;
    const fb = $('#qm-fb');
    if (ok) {
      correct++;
      times.push(performance.now() - shownAt);
      level = Math.floor(correct / 4);
      fb.textContent = 'Верно';
      fb.className = 'feedback ok';
    } else {
      wrong++;
      fb.textContent = `Неверно: ${problem.ans}`;
      fb.className = 'feedback bad';
    }
    $('#qm-c').textContent = correct;
    $('#qm-w').textContent = wrong;
    problem = makeProblem(level);
    show();
  };
  input.addEventListener('keydown', onKey);

  return () => { done = true; clearInterval(timer); };
}

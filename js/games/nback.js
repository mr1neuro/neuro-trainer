import { pick } from './util.js';

const TRIALS = 30;
const STEP_MS = 2500;
const SHOW_MS = 1000;
const LETTERS = ['К', 'Л', 'М', 'Н', 'Р', 'С', 'Т', 'Ф'];

function makeSequence(n) {
  const seq = [];
  for (let i = 0; i < TRIALS; i++) {
    if (i >= n && Math.random() < 0.3) seq.push(seq[i - n]);
    else {
      let l;
      do { l = pick(LETTERS); } while (i >= n && l === seq[i - n]);
      seq.push(l);
    }
  }
  return seq;
}

export function start(root, opts, finish) {
  const n = Number(opts.n) || 2;
  const seq = makeSequence(n);
  let i = -1, responded = false, done = false;
  let hits = 0, misses = 0, falseAlarms = 0, correctRejections = 0;
  const timeouts = [];
  const t0 = performance.now();

  root.innerHTML = `
    <div class="hud"><span>${n}-back</span><span>Буква <b id="nb-i">0</b> / ${TRIALS}</span></div>
    <div class="nb-stage" id="nb-stage"><span class="nb-hint">Приготовьтесь</span></div>
    <div class="center"><button class="btn big-btn" id="nb-btn">Совпадает (пробел)</button></div>
    <div class="feedback" id="nb-fb"></div>`;
  const $ = (id) => root.querySelector(id);

  const flash = (cls) => {
    const st = $('#nb-stage');
    st.classList.remove('ok', 'bad');
    if (cls) st.classList.add(cls);
  };

  const isTarget = (k) => k >= n && seq[k] === seq[k - n];

  const evaluate = () => {
    if (i < 0) return;
    const target = isTarget(i);
    if (target && responded) hits++;
    else if (target && !responded) misses++;
    else if (!target && responded) falseAlarms++;
    else correctRejections++;
  };

  const finishGame = () => {
    if (done) return;
    done = true;
    document.removeEventListener('keydown', onKey);
    const targets = hits + misses;
    const nonTargets = falseAlarms + correctRejections;
    const hitRate = targets ? hits / targets : 0;
    const faRate = nonTargets ? falseAlarms / nonTargets : 0;
    const total = hits + misses + falseAlarms + correctRejections;
    finish({
      score: Math.round(Math.max(0, hitRate - faRate) * 100),
      accuracy: total ? (hits + correctRejections) / total : 0,
      durationMs: performance.now() - t0,
      details: {
        n, trials: TRIALS, hits, misses, false_alarms: falseAlarms, correct_rejections: correctRejections,
        hit_rate: Number(hitRate.toFixed(3)), false_alarm_rate: Number(faRate.toFixed(3)),
      },
    });
  };

  const step = () => {
    if (done) return;
    evaluate();
    i++;
    if (i >= TRIALS) return finishGame();
    responded = false;
    flash(null);
    $('#nb-fb').textContent = '';
    $('#nb-i').textContent = i + 1;
    $('#nb-stage').innerHTML = `<span>${seq[i]}</span>`;
    timeouts.push(setTimeout(() => { if (!done) $('#nb-stage').innerHTML = ''; }, SHOW_MS));
    timeouts.push(setTimeout(step, STEP_MS));
  };

  const press = () => {
    if (done || i < 0 || responded) return;
    responded = true;
    const fb = $('#nb-fb');
    // Мгновенная обратная связь нужна для обучения; итоговый зачёт идёт в evaluate()
    if (isTarget(i)) { flash('ok'); fb.textContent = 'Совпадение'; fb.className = 'feedback ok'; }
    else { flash('bad'); fb.textContent = 'Нет совпадения'; fb.className = 'feedback bad'; }
  };

  const onKey = (e) => {
    if (e.code === 'Space') { e.preventDefault(); press(); }
  };
  document.addEventListener('keydown', onKey);
  $('#nb-btn').addEventListener('click', press);

  timeouts.push(setTimeout(step, 1500));

  return () => { done = true; timeouts.forEach(clearTimeout); document.removeEventListener('keydown', onKey); };
}

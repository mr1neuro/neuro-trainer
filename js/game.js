import { getUser, saveSession, configured } from './db.js';
import { renderNav, configBanner, esc } from './ui.js';
import { GAME_BY_ID } from './games/registry.js';
import { pct } from './games/util.js';

const view = document.getElementById('view');
const id = new URLSearchParams(location.search).get('g');
const meta = GAME_BY_ID[id];

const user = await getUser();
renderNav(user);
configBanner();

if (!user) {
  location.replace('index.html');
} else if (!meta) {
  view.innerHTML = '<div class="card">Игра не найдена. <a href="index.html">К списку игр</a></div>';
} else {
  document.title = `${meta.title} — Нейро-тренажёр`;
  const mod = await import(`./games/${id}.js`);
  const opts = {};
  (meta.options ?? []).forEach((o) => (opts[o.key] = o.value));
  let stop = null;
  showIntro();

  function showIntro() {
    stop?.();
    const optionsHtml = (meta.options ?? [])
      .map(
        (o) => `<label class="opt">${o.label}:
          <select class="input narrow" data-opt="${o.key}">
            ${o.choices.map((c) => `<option ${c === opts[o.key] ? 'selected' : ''}>${c}</option>`).join('')}
          </select></label>`
      )
      .join('');
    view.innerHTML = `
      <div class="card">
        <h1>${meta.icon} ${meta.title}</h1>
        <p class="muted">Тренирует: ${esc(meta.trains)}</p>
        <ul class="rules">${meta.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
        ${optionsHtml}
        <button class="btn big-btn" id="go">Начать</button>
      </div>`;
    view.querySelectorAll('[data-opt]').forEach((s) =>
      s.addEventListener('change', () => (opts[s.dataset.opt] = Number(s.value)))
    );
    document.getElementById('go').addEventListener('click', run);
  }

  function run() {
    view.innerHTML = '<div class="card" id="stage"></div>';
    const stage = document.getElementById('stage');
    stop = mod.start(stage, opts, onFinish);
  }

  async function onFinish(result) {
    stop = null;
    view.innerHTML = `
      <div class="card center">
        <h1>Готово</h1>
        <div class="big">${result.score}</div>
        <div class="muted">${esc(meta.scoreLabel)} · точность ${pct(result.accuracy)}</div>
        <p class="muted small-text">${esc(meta.scoreHint)}</p>
        <div id="save-status" class="muted">Сохраняю результат…</div>
        <div class="row" style="justify-content:center;margin-top:16px">
          <button class="btn" id="again">Ещё раз</button>
          <a class="btn ghost" href="profile.html">Мой прогресс</a>
        </div>
      </div>`;
    document.getElementById('again').addEventListener('click', showIntro);
    const st = document.getElementById('save-status');
    if (!configured) { st.textContent = 'Результат не сохранён: не настроен Supabase.'; return; }
    const r = await saveSession(id, result);
    if (r.ok) { st.textContent = '✔ Результат сохранён'; st.className = 'ok-text'; }
    else {
      st.textContent = 'Не удалось сохранить: ' + (r.error.message || 'ошибка сети');
      st.className = 'bad-text';
    }
  }
}

import { loadSessions } from './db.js';
import { requireUser, configBanner, esc } from './ui.js';
import { GAMES } from './games/registry.js';
import { mean, pct } from './games/util.js';

configBanner();
const user = await requireUser();
const view = document.getElementById('view');

if (user) {
  let sessions = [];
  let failed = false;
  try {
    sessions = await loadSessions();
  } catch (e) {
    failed = true;
    view.innerHTML = `<div class="notice bad">Не удалось загрузить данные: ${esc(e.message)}</div>`;
  }

  if (!failed) {
    view.innerHTML = `
      <div class="row" style="justify-content:space-between;margin-bottom:12px">
        <span class="muted">${esc(user.email)} · всего сессий: <b>${sessions.length}</b></span>
        <label class="muted">Показывать на графиках:
          <select id="range" class="input narrow">
            <option value="20">последние 20</option>
            <option value="50">последние 50</option>
            <option value="0">все</option>
          </select>
        </label>
      </div>
      ${GAMES.map((g) => `
        <section class="card">
          <h2>${g.icon} ${g.title}</h2>
          <div id="stats-${g.id}"></div>
          <div class="chart-wrap"><canvas id="chart-${g.id}"></canvas></div>
          <div class="muted small-text" id="empty-${g.id}"></div>
        </section>`).join('')}`;

    const css = getComputedStyle(document.documentElement);
    const accent = css.getPropertyValue('--accent').trim();
    const ok = css.getPropertyValue('--ok').trim();
    const muted = css.getPropertyValue('--muted').trim();
    const line = css.getPropertyValue('--line').trim();
    const charts = {};

    // Общая статистика считается по всем сессиям, а график — по выбранному окну
    const draw = (limit) => {
      for (const g of GAMES) {
        const all = sessions.filter((s) => s.game === g.id);
        const statsEl = document.getElementById(`stats-${g.id}`);
        const emptyEl = document.getElementById(`empty-${g.id}`);
        const canvas = document.getElementById(`chart-${g.id}`);
        charts[g.id]?.destroy();

        if (!all.length) {
          canvas.parentElement.style.display = 'none';
          emptyEl.innerHTML = `Пока нет сессий. <a href="game.html?g=${g.id}">Сыграть</a>`;
          continue;
        }

        const scoresAll = all.map((s) => Number(s.score));
        statsEl.innerHTML = `
          <div class="mini-stats">
            <div><b>${all.length}</b><span class="muted">сессий</span></div>
            <div><b>${Math.max(...scoresAll)}</b><span class="muted">лучший результат</span></div>
            <div><b>${mean(scoresAll.slice(-5)).toFixed(1)}</b><span class="muted">среднее (последние 5)</span></div>
            <div><b>${pct(mean(all.map((s) => Number(s.accuracy ?? 0))))}</b><span class="muted">средняя точность</span></div>
          </div>`;

        const offset = limit && all.length > limit ? all.length - limit : 0;
        const list = all.slice(offset);
        emptyEl.textContent = offset ? `Показаны последние ${list.length} из ${all.length} сессий.` : '';

        // Подпись — только номер сессии; дата показывается во всплывающей подсказке
        const labels = list.map((_, i) => `#${offset + i + 1}`);
        const dates = list.map((s) => new Date(s.created_at).toLocaleString('ru'));

        charts[g.id] = new Chart(canvas, {
          type: 'line',
          data: {
            labels,
            datasets: [
              { label: `Результат (${g.scoreLabel})`, data: list.map((s) => Number(s.score)), borderColor: accent, backgroundColor: accent, tension: 0.3, yAxisID: 'y', clip: false },
              { label: 'Точность, %', data: list.map((s) => (s.accuracy == null ? null : Math.round(Number(s.accuracy) * 100))), borderColor: ok, backgroundColor: ok, borderDash: [5, 4], tension: 0.3, yAxisID: 'y1', clip: false },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 12, right: 6 } },
            interaction: { mode: 'index', intersect: false },
            plugins: {
              legend: { labels: { color: muted } },
              tooltip: { callbacks: { title: (items) => `${items[0].label} · ${dates[items[0].dataIndex]}` } },
            },
            scales: {
              x: { ticks: { color: muted, maxRotation: 0, autoSkip: true, maxTicksLimit: 10 }, grid: { color: line } },
              y: { beginAtZero: true, ticks: { color: muted }, grid: { color: line }, title: { display: true, text: g.scoreLabel, color: muted } },
              y1: { position: 'right', min: 0, max: 100, ticks: { color: muted }, grid: { drawOnChartArea: false } },
            },
          },
        });
      }
    };

    draw(20);
    document.getElementById('range').addEventListener('change', (e) => draw(Number(e.target.value)));
  }
}

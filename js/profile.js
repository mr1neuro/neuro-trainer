import { loadSessions } from './db.js';
import { requireUser, configBanner, esc } from './ui.js';
import { GAMES } from './games/registry.js';
import { mean, pct } from './games/util.js';

configBanner();
const user = await requireUser();
const view = document.getElementById('view');

if (user) {
  let sessions = [];
  try {
    sessions = await loadSessions();
  } catch (e) {
    view.innerHTML = `<div class="notice bad">Не удалось загрузить данные: ${esc(e.message)}</div>`;
  }

  if (sessions.length || view.querySelector('.notice') === null) {
    view.innerHTML = `
      <p class="muted">${esc(user.email)} · всего сессий: <b>${sessions.length}</b></p>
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

    for (const g of GAMES) {
      const list = sessions.filter((s) => s.game === g.id);
      const statsEl = document.getElementById(`stats-${g.id}`);
      const emptyEl = document.getElementById(`empty-${g.id}`);
      const canvas = document.getElementById(`chart-${g.id}`);

      if (!list.length) {
        canvas.parentElement.style.display = 'none';
        emptyEl.innerHTML = `Пока нет сессий. <a href="game.html?g=${g.id}">Сыграть</a>`;
        continue;
      }

      const scores = list.map((s) => Number(s.score));
      const accs = list.map((s) => (s.accuracy == null ? null : Math.round(Number(s.accuracy) * 100)));
      const best = Math.max(...scores);
      const last5 = scores.slice(-5);
      statsEl.innerHTML = `
        <div class="mini-stats">
          <div><b>${list.length}</b><span class="muted">сессий</span></div>
          <div><b>${best}</b><span class="muted">лучший результат</span></div>
          <div><b>${mean(last5).toFixed(1)}</b><span class="muted">среднее (последние 5)</span></div>
          <div><b>${pct(mean(list.map((s) => Number(s.accuracy ?? 0))))}</b><span class="muted">средняя точность</span></div>
        </div>`;

      const labels = list.map((s, i) => `#${i + 1} · ${new Date(s.created_at).toLocaleDateString('ru')}`);
      new Chart(canvas, {
        type: 'line',
        data: {
          labels,
          datasets: [
            { label: `Результат (${g.scoreLabel})`, data: scores, borderColor: accent, backgroundColor: accent, tension: 0.3, yAxisID: 'y' },
            { label: 'Точность, %', data: accs, borderColor: ok, backgroundColor: ok, borderDash: [5, 4], tension: 0.3, yAxisID: 'y1' },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: { legend: { labels: { color: muted } } },
          scales: {
            x: { ticks: { color: muted, maxRotation: 0, autoSkip: true }, grid: { color: line } },
            y: { beginAtZero: true, ticks: { color: muted }, grid: { color: line }, title: { display: true, text: g.scoreLabel, color: muted } },
            y1: { position: 'right', min: 0, max: 100, ticks: { color: muted }, grid: { drawOnChartArea: false } },
          },
        },
      });
    }
  }
}

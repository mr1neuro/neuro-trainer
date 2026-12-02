import { getUser, signIn, signUp, publicStats, configured } from './db.js';
import { renderNav, configBanner, esc } from './ui.js';
import { GAMES } from './games/registry.js';

const view = document.getElementById('view');
const user = await getUser();
renderNav(user);
configBanner();

const statsHtml = async () => {
  const rows = await publicStats().catch(() => []);
  const all = rows.find((r) => r.game === 'all');
  if (!all) return '';
  return `<p class="muted center">Всего сыграно сессий: <b>${all.sessions}</b> · игроков: <b>${all.players}</b></p>`;
};

if (user) {
  view.innerHTML = `
    <h1>Выберите игру</h1>
    <p class="muted">Привет, ${esc(user.email)}. Результаты каждой сессии сохраняются в профиле.</p>
    <div class="grid">
      ${GAMES.map(
        (g) => `<a class="card game-card" href="game.html?g=${g.id}">
          <span class="icon">${g.icon}</span><b>${g.title}</b>
          <span class="muted">${esc(g.short)}</span>
        </a>`
      ).join('')}
    </div>
    <a class="btn" href="profile.html">📈 Мой прогресс</a>
    <div style="margin-top:20px">${await statsHtml()}</div>`;
} else {
  view.innerHTML = `
    <h1>🧠 Нейро-тренажёр</h1>
    <p class="muted">Четыре короткие игры для тренировки памяти, внимания, скорости счёта и логики.
      Войдите, чтобы результаты сохранялись, а прогресс отображался на графиках.</p>
    <div class="card" style="max-width:420px">
      <div class="tabs">
        <button class="btn ghost active" id="tab-in">Вход</button>
        <button class="btn ghost" id="tab-up">Регистрация</button>
      </div>
      <form id="form">
        <div class="field"><label>Email</label><input class="input" type="email" id="email" required autocomplete="email"></div>
        <div class="field"><label>Пароль (минимум 6 символов)</label><input class="input" type="password" id="pass" required minlength="6" autocomplete="current-password"></div>
        <button class="btn" style="width:100%" id="submit">Войти</button>
        <div id="msg" class="feedback"></div>
      </form>
    </div>
    <div style="margin-top:20px">${await statsHtml()}</div>`;

  let mode = 'in';
  const setMode = (m) => {
    mode = m;
    document.getElementById('tab-in').classList.toggle('active', m === 'in');
    document.getElementById('tab-up').classList.toggle('active', m === 'up');
    document.getElementById('submit').textContent = m === 'in' ? 'Войти' : 'Создать аккаунт';
  };
  document.getElementById('tab-in').onclick = () => setMode('in');
  document.getElementById('tab-up').onclick = () => setMode('up');

  document.getElementById('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('msg');
    if (!configured) { msg.textContent = 'Сначала заполните js/config.js'; msg.className = 'feedback bad'; return; }
    msg.textContent = '…'; msg.className = 'feedback';
    const email = document.getElementById('email').value.trim();
    const pass = document.getElementById('pass').value;
    const { data, error } = mode === 'in' ? await signIn(email, pass) : await signUp(email, pass);
    if (error) {
      msg.textContent = error.message;
      msg.className = 'feedback bad';
    } else if (!data.session) {
      // Подтверждение email не отключено в настройках Supabase
      msg.textContent = 'Проверьте почту и подтвердите email (или отключите Confirm email в Supabase).';
    } else {
      location.reload();
    }
  });
}

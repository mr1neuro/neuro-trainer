import { getUser, signOut, configured } from './db.js';

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function renderNav(user) {
  const nav = document.getElementById('nav');
  nav.innerHTML = `
    <a class="brand" href="index.html">🧠 Нейро-тренажёр</a>
    <div class="nav-right">
      <a href="index.html">Игры</a>
      ${user ? '<a href="profile.html">Профиль</a><button id="logout" class="btn small ghost">Выйти</button>' : ''}
    </div>`;
  document.getElementById('logout')?.addEventListener('click', async () => {
    await signOut();
    location.href = 'index.html';
  });
}

export function configBanner() {
  if (configured) return;
  const el = document.getElementById('banner');
  if (el) {
    el.innerHTML =
      '<div class="notice bad">Не заполнен <code>js/config.js</code>: вставьте Project URL и anon key из Supabase.</div>';
  }
}

export async function requireUser() {
  const user = await getUser();
  renderNav(user);
  if (!user) {
    location.replace('index.html');
    return null;
  }
  return user;
}
